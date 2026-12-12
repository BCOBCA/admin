# Compact admin wallet/settings — 12 December 2026

- Request: make Ví sàn and Cài đặt hệ thống smaller and tidier; preserve all functionality.
- Wallet: shared card/content spacing reduced, balance typography 25→22px, chart 198→158px with matching axis positions, sidebar panels 320→296px, table minimum row height 49→44px. Empty chart shrinks with the populated chart. Forms keep existing input/touch sizing.
- Settings: content maximum 1120px, padding 12/16px, 12px section gaps, 14px panel padding, 264px explanation column, smaller rate/title/text and input width. Fee validation, revision conflict handling, example, review-before-save and API payloads are unchanged. Percentage input retains a 44px minimum height.
- Verified: TypeScript, focused ESLint, four wallet and four settings tests. Browser checks use the existing isolated local wallet fixture and real API; no production database changes.
