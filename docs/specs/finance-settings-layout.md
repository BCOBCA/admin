# Finance configuration layout

Redesign Admin finance Configuration only. Preserve API routes, payloads, revisions, validation, seven-day protection and bank snapshots. No database changes or migration execution; pending finance database approval is separate.

Use existing red/white visual system. Main column for policy and platform fee, adjacent bank section; stack below 1180 px. Clear labels, 44 px inputs with unit suffixes, fixed protection indicator, accessible shipping switch, aligned save footers and persistent success feedback. Hide period/export controls on Configuration.

Implement shared settings UI, FinanceSettings layout and CarrierBankPanel styles. Verify TypeScript, ESLint, existing finance tests, web export and isolated Chrome desktop/mobile fixtures including save payloads. No tests duplicating static markup.
