import * as StellarSdk from "@stellar/stellar-sdk";

export const HORIZON = process.env.STELLAR_HORIZON || "https://horizon-testnet.stellar.org";
export const PASSPHRASE = StellarSdk.Networks.TESTNET;
export const server = new StellarSdk.Horizon.Server(HORIZON);

export async function friendbot(publicKey) {
  const res = await fetch(`https://friendbot.stellar.org?addr=${encodeURIComponent(publicKey)}`);
  if (!res.ok) throw new Error(`friendbot ${res.status}: ${await res.text()}`);
  return res.json();
}

async function submit(tx) {
  try {
    return await server.submitTransaction(tx);
  } catch (e) {
    const codes = e?.response?.data?.extras?.result_codes;
    throw new Error(`submit failed: ${JSON.stringify(codes || e.message)}`);
  }
}

export async function pay({ fromSecret, to, amountXlm, memo }) {
  const from = StellarSdk.Keypair.fromSecret(fromSecret);
  const account = await server.loadAccount(from.publicKey());
  const tx = new StellarSdk.TransactionBuilder(account, {
    fee: StellarSdk.BASE_FEE,
    networkPassphrase: PASSPHRASE,
  })
    .addOperation(StellarSdk.Operation.payment({
      destination: to,
      asset: StellarSdk.Asset.native(),
      amount: String(amountXlm),
    }))
    .addMemo(StellarSdk.Memo.text(memo.slice(0, 28)))
    .setTimeout(120)
    .build();
  tx.sign(from);
  const res = await submit(tx);
  return { hash: res.hash, ledger: res.ledger };
}

/**
 * Turn the escrow account into a 2-of-N multisig: master key weight 1 plus
 * each member signer weight 1, medium threshold 2. A payout therefore needs
 * the escrow key AND at least one member signature — no single party can
 * drain the pot. Also stamps circle metadata via manageData.
 */
export async function setupEscrow({ escrowSecret, memberPublicKeys, circleId }) {
  const escrow = StellarSdk.Keypair.fromSecret(escrowSecret);
  const account = await server.loadAccount(escrow.publicKey());
  const builder = new StellarSdk.TransactionBuilder(account, {
    fee: String(Number(StellarSdk.BASE_FEE) * (memberPublicKeys.length + 2)),
    networkPassphrase: PASSPHRASE,
  });
  for (const pk of memberPublicKeys) {
    builder.addOperation(StellarSdk.Operation.setOptions({
      signer: { ed25519PublicKey: pk, weight: 1 },
    }));
  }
  builder.addOperation(StellarSdk.Operation.setOptions({
    masterWeight: 1, lowThreshold: 1, medThreshold: 2, highThreshold: 2,
  }));
  builder.addOperation(StellarSdk.Operation.manageData({
    name: "orbitarisan:circle", value: circleId.slice(0, 64),
  }));
  const tx = builder.setTimeout(120).build();
  tx.sign(escrow);
  const res = await submit(tx);
  return { hash: res.hash, ledger: res.ledger };
}

/** Payout signed by escrow + one member co-signer (meets med threshold 2). */
export async function payout({ escrowSecret, coSignerSecret, to, amountXlm, memo }) {
  const escrow = StellarSdk.Keypair.fromSecret(escrowSecret);
  const account = await server.loadAccount(escrow.publicKey());
  const tx = new StellarSdk.TransactionBuilder(account, {
    fee: StellarSdk.BASE_FEE,
    networkPassphrase: PASSPHRASE,
  })
    .addOperation(StellarSdk.Operation.payment({
      destination: to,
      asset: StellarSdk.Asset.native(),
      amount: String(amountXlm),
    }))
    .addMemo(StellarSdk.Memo.text(memo.slice(0, 28)))
    .setTimeout(120)
    .build();
  tx.sign(escrow);
  tx.sign(StellarSdk.Keypair.fromSecret(coSignerSecret));
  const res = await submit(tx);
  return { hash: res.hash, ledger: res.ledger };
}

export async function latestLedger() {
  const page = await server.ledgers().order("desc").limit(1).call();
  const l = page.records[0];
  return { sequence: l.sequence, hash: l.hash, closedAt: l.closed_at };
}

export async function paymentsTo(publicKey) {
  const page = await server.payments().forAccount(publicKey).order("desc").limit(100).call();
  // Horizon payment records omit memo; join with transactions for memo check.
  const out = [];
  for (const p of page.records) {
    let memo = null;
    try {
      const tx = await p.transaction();
      memo = tx.memo || null;
    } catch { /* memo stays null */ }
    out.push({ ...p, memo });
  }
  return out;
}

export async function balanceXlm(publicKey) {
  const account = await server.loadAccount(publicKey);
  const native = account.balances.find((b) => b.asset_type === "native");
  return native ? native.balance : "0";
}
