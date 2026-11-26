# Admin authentication and renewal

## Contract and acceptance
- Use existing `/api/auth/login`, `/session`, `/refresh`, `/logout` and their ApiResponse envelopes. Accept only Admin/SuperAdmin profiles. Access tokens stay in memory, web refresh tokens use the existing HttpOnly cookie.
- Restore session before showing protected routes. Anonymous users go to `/login`; authenticated admins leave `/login` for `/`. Block protected content during restore.
- Refresh at access-token expiry and on focus/foreground; protected requests retry once after 401. Concurrent requests share one refresh. Logout only after refresh fails or the renewed token is rejected; ordinary API 403/500 do not log out.
- Explicit logout clears local state immediately and revokes backend session. Late login/refresh results cannot undo logout. Remember controls restoring across browser restarts using a non-secret preference flag; never persist tokens/passwords.

## Plan and verification
1. Write deterministic Node tests covering login/roles, cookie restore, expiry, 401/retry, concurrency, failures and logout races; run red first.
2. Add independent admin API client and React session provider with expiry timer and foreground hooks. Integrate route guard, actual login and logout control.
3. Run tests, typecheck, lint and Expo web export. Verify anonymous redirects and login error/loading behavior in browser. Document API configuration and handoff.

## Boundaries
Keep existing Expo/TypeScript architecture; no dependency additions or backend contract changes. Add the admin localhost origin to backend local/example CORS configuration so the existing cookie APIs are reachable. Backend authorization remains authoritative. Native refresh token is memory-only; restart requires login.
