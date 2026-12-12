# 🪐 OrbitArisan

**Verifiable group savings circles (*arisan*) on Stellar.**

Arisan is how tens of millions of people in Indonesia (and ROSCAs worldwide)
already save: a circle of members contributes a fixed amount every round, one
member takes the whole pot, repeat until everyone has won once. The problem is
trust — the organizer holds the money and runs the draw, and disputes over
"who paid" and "was the draw rigged" kill circles.

OrbitArisan removes the trusted organizer with three Stellar primitives:

1. **Multisig escrow** — the pot sits in an account with medium threshold 2:
   the escrow key plus every member as a weight-1 signer. No single party can
   drain it; a payout needs a member co-signature.
2. **Public contributions** — members pay with the circle memo; anyone can
   verify who paid, how much, and when, straight from Horizon.
3. **Ledger-hash draw** — the winner is
   `sha256(circleId:round:ledgerHash) mod members`, where `ledgerHash` is a
   Stellar ledger that closes *after* contributions are verified. Nobody can
   know or rig the result in advance, and anyone can recompute it afterwards.

## Run it (testnet, ~2 minutes)

```bash
npm install
npm test        # unit tests for draw + contribution accounting
npm run demo    # full end-to-end circle on Stellar testnet
npm start       # web UI + audit API on http://localhost:8787
```

`npm run demo` generates fresh testnet accounts, funds them via Friendbot,
creates the 2-of-5 multisig escrow, collects 4 × 5 XLM contributions,
verifies them from Horizon, draws the winner from a future ledger hash,
co-signs the 20 XLM payout, and writes every transaction hash to
`demo-report.json`. No secrets are printed or stored.

Audit any draw yourself:

```
GET /api/verify?circleId=<id>&round=1&ledgerHash=<hash>&members=G...,G...,G...
```

## Verified testnet run (2026-12-12)

Circle `arisan-mxkkz3um`, escrow `GCAJNYVATDG2F4YVRPXACNGWIY67D4DA5FQHENS4QEGRH72P6ZOKNKR6`:

| Step | Transaction |
|---|---|
| Escrow multisig setup | `d2023e478622e94651bf4fabf095338891cedb5c3bf445aab17dc7704f8c6132` |
| Contributions (4 × 5 XLM) | `1797ebc5…`, `3f1a49c6…`, `6f56bc23…`, `79d71724…` |
| Draw ledger | 6213279, hash `50ea83029f992ce604c9026133c2313c20d4d6c431b55cb4eb33fe4a8f4573b8` |
| Payout 20 XLM (co-signed) | `d4ede047c703f84767728ad804bd5a7d2d11d4fb442bc8a20560227ce1da2fd9` |

Full hashes in `demo-report.json`; check any of them on
[stellar.expert testnet explorer](https://stellar.expert/explorer/testnet).

## Honest limitations / roadmap

- Demo keys are generated locally; production needs Freighter/passkey signing
  per member and claimable-balance refunds for incomplete rounds.
- XLM only today; path payments would let members contribute in local
  stablecoins while the pot settles in one asset.
- A Soroban contract could enforce round timing and no-repeat winners;
  the classic multisig + memo design was chosen so it runs today with no
  contract deployment and fully public audit.

MIT licensed.
