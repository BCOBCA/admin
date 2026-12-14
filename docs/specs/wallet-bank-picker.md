# Wallet receiving bank picker

Replace the free-text bank name in the platform wallet dialog with a searchable selection using the existing withdrawal bank directory. Match bank codes, short names, full names and BIN; support Vietnamese search without accents. Save the chosen short name using the existing bank API. Preserve an existing saved value until the operator selects a replacement. Account number/holder fields remain editable. Disable selection while saving; show an empty-search message.

Show the existing public bank logos in the list, selected field and saved receiving-bank panel, with an icon fallback on image errors. No account information is sent to the logo host. Compact wallet action buttons/tabs from38px to34px, with slightly reduced padding, icons and text.

Files: features/wallet-bank-selection.ts, components/platform-wallet/WalletBankSelect.tsx, WalletDialogs.tsx, tests/wallet-bank-selection.test.mjs. Use existing React Native controls, wallet theme and directory; no dependencies or backend contract changes.

Steps: test bank search/alias selection; implement helper and picker; integrate; check TypeScript, lint and wallet regression. No automatic commit.

Commands from admin:
```
node --experimental-strip-types tests/wallet-bank-selection.test.mjs
node --experimental-strip-types tests/platform-wallet.test.mjs
node node_modules/typescript/bin/tsc --noEmit
node node_modules/eslint/bin/eslint.js app src index.ts
```
