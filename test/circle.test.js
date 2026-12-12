import { test } from "node:test";
import assert from "node:assert/strict";
import { drawWinner, validateCircle, contributionStatus } from "../src/circle.js";

const members = ["GA", "GB", "GC", "GD"];

test("draw is deterministic and auditable", () => {
  const args = { circleId: "arisan-x", round: 1, ledgerHash: "abc123", members };
  assert.deepEqual(drawWinner(args), drawWinner(args));
  assert.ok(members.includes(drawWinner(args).winner));
});

test("draw changes with ledger hash", () => {
  const winners = new Set();
  for (let i = 0; i < 50; i++) {
    winners.add(drawWinner({ circleId: "c", round: 1, ledgerHash: `h${i}`, members }).winner);
  }
  assert.ok(winners.size > 1);
});

test("validateCircle rejects duplicates and tiny circles", () => {
  assert.throws(() => validateCircle({ name: "x", members: ["GA"], contributionXlm: 5 }));
  assert.throws(() => validateCircle({ name: "x", members: ["GA", "GA"], contributionXlm: 5 }));
  assert.equal(validateCircle({ name: "x", members, contributionXlm: 5 }).contributionXlm, "5.0000000");
});

test("contributionStatus only counts matching memo payments to escrow", () => {
  const payments = [
    { type: "payment", from: "GA", to: "GESC", asset_type: "native", amount: "5.0000000", memo: "c1" },
    { type: "payment", from: "GB", to: "GESC", asset_type: "native", amount: "5.0000000", memo: "other" },
    { type: "payment", from: "GC", to: "GOTHER", asset_type: "native", amount: "5.0000000", memo: "c1" },
  ];
  const s = contributionStatus(payments, { escrow: "GESC", members, contributionXlm: "5", memo: "c1" });
  assert.deepEqual(s.map((x) => x.complete), [true, false, false, false]);
});
