# starknet-commitment-vault

Cairo commit–reveal vault on Starknet.

You lock `poseidon(message, salt)` on-chain, then later reveal the message + salt to prove it was yours. Short strings only (≤31 bytes).

```
contracts/     Cairo + snforge
vendor/web/    Next.js playground (same hash as the contract)
```

### Contract

```bash
cd contracts
scarb test
```

`commit` · `reveal` · `get_commitment` · `hash_commitment`

### Playground

```bash
cd vendor/web
npm install
npm run dev
```

Or from repo root: `npm install --prefix vendor/web && npm run dev`

Demo mode uses localStorage. Deploy `CommitmentVault` to Sepolia when you want it live.

