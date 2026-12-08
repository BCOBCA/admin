# User-wallet finance operations

Finance Overview now opens User Wallet operations for customer wallet withdrawals and approved wallet refunds. Withdrawal listing/filtering uses /admin/wallet/withdrawals (20 per page); status and audited bank-detail endpoints retain Admin/SuperAdmin authorization. Bank data is masked until explicitly requested. PAID requires an actual bank transaction reference; rejected requests return held funds to the user wallet. Legacy Affiliate requests remain separate.

Refund rows use the destination supplied by /admin/refunds. Approved USER_WALLET refunds complete through the existing status endpoint with an empty external reference; the server posts an internal wallet credit. Do not transfer bank money for these refunds. Historical ORIGINAL refunds continue through the existing external reconciliation workflow.

Backend must first apply AddUserWalletLedger, AddUserWalletWithdrawalSource and AddUserWalletRefundDestination. No shared database migration or deployment occurred in this session.

Verified admin npm test, TypeScript, targeted ESLint, desktop/mobile browser previews of payout review, masked/revealed bank details and refund destination. Preview money and bank information were local fixtures only.
