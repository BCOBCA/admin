# Reward policy usability

Problem: the policy page mixes editing, two policy types, duplicated summaries, empty panels and history. Standalone flex-basis fields also create excessive vertical space.

Scope: retain existing API, policy lifecycle, validation and immutable versions. Use existing Admin colors and components.

Implementation:
1. Select monthly or annual policy; show only that policy's active rewards and scheduled changes. Put history and eligibility explanation behind explicit controls. Start with annual setup when no annual policy exists.
2. Replace the inline editor plus settings stack with an exclusive three-step editor: basic information, rewards, review/publication. Keep draft saving and cancellation available; preserve server error handling.
3. Condense reward columns, remove repeated row labels, constrain input flex direction locally and give draft actions clear names.

Validation: existing policy/configuration tests, Admin typecheck/lint/export; real-browser checks for active/empty state, editor steps, draft resume, mobile overflow and console errors. No production policy changes during verification.
