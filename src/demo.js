/**
 * End-to-end testnet demo: 4 members, 5 XLM each, multisig escrow,
 * verifiable draw from a future ledger hash, co-signed payout.
 * Writes demo-report.json with every transaction hash for judges.
 * Testnet only. Keys are generated fresh and never printed.
 */
import { writeFileSync } from "node:fs";
import * as StellarSdk from "@stellar/stellar-sdk";
import { drawWinner, validateCircle, contributionStatus } from "./circle.js";
import { friendbot, pay, setupEscrow, payout, latestLedger, paymentsTo, balanceXlm } from "./stellar.js";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(new Date().toISOString(), ...a);

const circleId = `arisan-${Date.now().toString(36)}`;
const memberKeys = Array.from({ length: 4 }, () => StellarSdk.Keypair.random());
const escrow = StellarSdk.Keypair.random();
const circle = validateCircle({
  name: "OrbitArisan Demo Circle",
  members: memberKeys.map((k) => k.publicKey()),
  contributionXlm: "5",
});
const memo = circleId.slice(0, 28);
const report = { circleId, network: "testnet", escrow: escrow.publicKey(), members: circle.members, contributionXlm: circle.contributionXlm, txs: {} };

log("circle", circleId, "escrow", escrow.publicKey());
for (const k of [...memberKeys, escrow]) {
  await friendbot(k.publicKey());
  log("funded", k.publicKey().slice(0, 8));
}

report.txs.escrowSetup = await setupEscrow({
  escrowSecret: escrow.secret(),
  memberPublicKeys: circle.members,
  circleId,
});
log("escrow multisig 2-of-5 ready", report.txs.escrowSetup.hash);

report.txs.contributions = [];
for (const k of memberKeys) {
  const tx = await pay({ fromSecret: k.secret(), to: escrow.publicKey(), amountXlm: circle.contributionXlm, memo });
  report.txs.contributions.push({ member: k.publicKey(), ...tx });
  log("contribution", k.publicKey().slice(0, 8), tx.hash);
}

const payments = await paymentsTo(escrow.publicKey());
report.contributionStatus = contributionStatus(payments, {
  escrow: escrow.publicKey(), members: circle.members,
  contributionXlm: circle.contributionXlm, memo,
});
log("status", JSON.stringify(report.contributionStatus));
if (!report.contributionStatus.every((s) => s.complete)) throw new Error("not all contributions verified");

// Draw seed: a ledger that closes AFTER contributions are verified.
await sleep(6000);
const ledger = await latestLedger();
const draw = drawWinner({ circleId, round: 1, ledgerHash: ledger.hash, members: circle.members });
report.draw = { ledgerSequence: ledger.sequence, ledgerHash: ledger.hash, ...draw };
log("draw ledger", ledger.sequence, "winner", draw.winner);

const pot = (Number(circle.contributionXlm) * circle.members.length).toFixed(7);
const coSigner = memberKeys.find((k) => k.publicKey() !== draw.winner);
report.txs.payout = await payout({
  escrowSecret: escrow.secret(),
  coSignerSecret: coSigner.secret(),
  to: draw.winner,
  amountXlm: pot,
  memo: `${memo}:r1`,
});
report.potXlm = pot;
report.winnerBalanceXlm = await balanceXlm(draw.winner);
log("payout", pot, "XLM ->", draw.winner, report.txs.payout.hash);

writeFileSync(new URL("../demo-report.json", import.meta.url), JSON.stringify(report, null, 2));
log("wrote demo-report.json");
