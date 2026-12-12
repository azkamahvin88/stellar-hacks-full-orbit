# DoraHacks submission draft — Stellar Hacks: Full Orbit

**Project name:** OrbitArisan

**Tagline:** Verifiable group savings circles (arisan) on Stellar — multisig
escrow, public contributions, and a draw nobody can rig.

**Description:**
Arisan (ROSCA) is how tens of millions of people already save together, but
the organizer holds the money and runs the draw, so trust disputes kill
circles. OrbitArisan removes the trusted organizer: the pot sits in a Stellar
2-of-N multisig escrow (no single party can drain it), contributions are
public payments with the circle memo that anyone can verify on Horizon, and
the winner is drawn from a future Stellar ledger hash —
sha256(circleId:round:ledgerHash) mod members — so nobody can know or rig the
result, and anyone can recompute it afterwards. Payout requires a member
co-signature. Working end-to-end on testnet today; honest roadmap in README
(Freighter/passkey signing, claimable-balance refunds, stablecoin path
payments, optional Soroban round enforcement).

**Repo:** https://github.com/azkamahvin88/stellar-hacks-full-orbit
**Live/demo:** `npm install && npm run demo` (testnet, ~2 min) or `npm start`
for the web UI + /api/verify audit endpoint.

**Testnet proof (2026-12-12):**
- Escrow setup: d2023e478622e94651bf4fabf095338891cedb5c3bf445aab17dc7704f8c6132
- Contributions: 1797ebc5b73d8785ebfbdde2d7a6c33a3dbe2749ce8a0a46081cc70904a4fd78,
  3f1a49c6d05a4ec6b64a5b1a7f8a05358e2a18e4d85c53a7fe6b349bfe8a5a98,
  6f56bc237c07d77e342097207412bf9a7801e783ad0cca6439e40afc8f42a4a7,
  79d71724e6fa8f824eaa4a3890c01f661d88f3318c6fc0d6e13774b458b50514
- Draw ledger 6213279 hash 50ea83029f992ce604c9026133c2313c20d4d6c431b55cb4eb33fe4a8f4573b8
- Payout: d4ede047c703f84767728ad804bd5a7d2d11d4fb442bc8a20560227ce1da2fd9

**Tech:** Node.js, @stellar/stellar-sdk, Horizon testnet, classic multisig +
manageData + memos. No Soroban contract (by design, see README).
