import { createHash } from "node:crypto";

/**
 * Deterministic, publicly auditable draw.
 * Seed material = circleId + round + a Stellar ledger hash that did not exist
 * when contributions closed. Anyone can recompute the winner from public data:
 * fetch the ledger hash from Horizon, hash the same string, take modulo.
 */
export function drawWinner({ circleId, round, ledgerHash, members }) {
  if (!Array.isArray(members) || members.length === 0) throw new Error("members required");
  const seed = `${circleId}:${round}:${ledgerHash}`;
  const digest = createHash("sha256").update(seed).digest("hex");
  const index = Number(BigInt("0x" + digest) % BigInt(members.length));
  return { seed, digest, index, winner: members[index] };
}

export function validateCircle({ name, members, contributionXlm }) {
  if (!name || typeof name !== "string") throw new Error("name required");
  if (!Array.isArray(members) || members.length < 2) throw new Error("need at least 2 members");
  if (new Set(members).size !== members.length) throw new Error("duplicate member");
  const amount = Number(contributionXlm);
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("contribution must be > 0");
  return { name, members, contributionXlm: amount.toFixed(7) };
}

/** Which members have paid at least the contribution, from Horizon payment records. */
export function contributionStatus(payments, { escrow, members, contributionXlm, memo }) {
  const paid = new Map(members.map((m) => [m, 0]));
  for (const p of payments) {
    if (p.type !== "payment" || p.to !== escrow || p.asset_type !== "native") continue;
    if (memo && p.memo !== memo) continue;
    if (paid.has(p.from)) paid.set(p.from, paid.get(p.from) + Number(p.amount));
  }
  const need = Number(contributionXlm);
  return members.map((member) => ({
    member,
    paidXlm: paid.get(member).toFixed(7),
    complete: paid.get(member) >= need - 1e-9,
  }));
}
