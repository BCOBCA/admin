# Admin session refresh reliability

- Client now renews proactively; keeps session on temporary network/5xx/429 errors, honors bounded Retry-After backoff, and allows a still-valid token to serve protected requests. Expired tokens cannot bypass renewal. 401/403, invalid session payloads and repeated protected 401 still clear session. Existing generation/single-flight/idempotency safeguards remain.
- SessionProvider checks every 30 seconds while the web page is visible/online so temporary failure does not permanently stop scheduled renewal. Focus/online/lifecycle hooks and expiry timer remain; interval is cleaned up.
- New tests cover valid-token fallback, offline recovery and Retry-After/expired-token guards. Old test expecting all temporary refresh failures to clear session now covers definitive rejection/malformed responses. Full Admin suite: 159 passed; typecheck, scoped lint and web export passed.
- Deploy companion BE cookie isolation, buyer and Admin changes. Existing browser sessions need one sign-in; CORS must include each browser origin. See backend/docs/handoffs/browser-session-refresh.md for full validation and PostgreSQL integration limitation.
- No commit/deployment. Pending complaint-detail UI changes preserved.
