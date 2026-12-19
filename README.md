# VoiceLot

[Open the placement desk](https://zuotu295.github.io/voicelot-genlayer/) · [Contract](https://explorer-studio.genlayer.com/address/0xd97cfaA15F35Ce59c697B5b5ABA55eD00ffDf3D0) · [Deployment](https://explorer-studio.genlayer.com/transactions/0x730b36160273b720acb866b76e3be8edd46ca3f4391ad05062c2ca5a6f8808d2)

**Marketplace** · A voice studio can offer the same recording to different producers. A six-week exclusive radio run should block even a shared radio request in week six, while leaving video inventory available. Buyers and sellers see the original placement instruction and the same public calendar.

## Try it

1. Open [lot 1](https://zuotu295.github.io/voicelot-genlayer/#1) without a wallet. Compare the first booking with the blocked request. Hover over a calendar cell for its week and status.
2. Connect a browser wallet, select **List a take**, and name a recording, edition and season start. Example: “Night train • 15s • week 1 starts 2027-01-04”. Share the numbered lot link.
3. In another wallet, choose inclusive weeks 1–6 and request “Exclusive use for radio and podcasts only.” Confirm in your wallet. The seller can now inspect the canonical scope and book or decline. The buyer can withdraw before a decision.
4. Once booked, request “Non-exclusive use only on radio.” for weeks 4–9. The ledger links the conflict to the first booking. Try online video streaming to use independent inventory.

## Why validators matter

A buyer submits one immutable sentence alongside the week range. Independent GenLayer executions convert the original wording into a sorted channel set and one exclusivity flag. A validator accepts the leader only on exact agreement. Unsupported terms and invalid classifications cannot reserve anything. Always check the interpreted scope before accepting. Models can agree on a bad interpretation.

The contract serializes the seller's decisions and rechecks all pending offers atomically. A conflict requires overlap in **weeks and channel**, plus exclusivity on either side. Only BOOKED entries consume capacity. Shared bookings can coexist. DECLINED, WITHDRAWN, CONFLICT and BOOKED are terminal. Only the listing wallet can book or decline. One pending request per buyer per lot.

## Operating limits

This is a public reservation register for a studio and its known counterparties. Payment, ownership verification, contracts and delivery remain external. A lot has 52 relative weeks and 64 total requests including rejected conflicts. The studio must keep each season unique. Re-listing a recording can circumvent availability checks across lots. Multiple accounts can exhaust capacity. Use unique references and never post private scripts or identifying customer data. Publication is permanent.

## Run and verify

Use Node 24, npm and Python 3.11+ from the repository root.

```sh
npm ci
npm test
npm run build
npm run dev
npm run verify
```

The frontend reads the deployed contract directly from Stable Studionet (chain 61999). Use an EIP-1193 wallet with Studionet test credits. No private keys, embedded signers or API tokens are required in the app. Wallet discovery uses EIP-6963 with an injected-provider fallback. Rejecting a signature leaves the form available. The client caps the consensus deposit at 0.2 GEN, stores a submitted hash locally, tracks consensus through finality and reads the latest finalized state. If tracking stalls, resume or inspect the explorer before retrying.

Local unit tests substitute GenVM host services and exercise the contract's own Python rules. The separate online verifier compares deployed source bytes with [the contract](contracts/main.py), checks sender, destination, finality, majority agreement and leader execution for five receipts in [the acceptance record](evidence.json), then reads finalized state. It issues no writes. To lint with genvm-linter 0.11.0, run `GENVM_VERSION=v0.2.16 genvm-lint check contracts/main.py`.

This build targets the recorded test deployment. A network reset requires a new deployment, fresh receipts and updated contract links. The browser and verifier both use the address in the evidence file.

### Browser acceptance

A separate Chromium run used an external EIP-1193 test harness to sign a real [Studionet transaction](https://explorer-studio.genlayer.com/transactions/0xa3a903ded7960ffc74df825562425a2e70b1fb67ddf7aaa577fa7bf3091401eb). The UI observed finality and refreshed its state. The harness and its signing material are excluded from the site. This check did not use a retail wallet extension.
