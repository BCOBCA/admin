# Admin login UI

- Open `/login` (local dev: http://localhost:8084/login). Expo route exports `src/screens/LoginScreen.tsx`. Root layout omits AdminShell only on this route; existing admin routes retain navigation.
- Reference-based red/white design, SVG curved background, existing commerce artwork copied into admin assets for independent builds. Below 900px, hide the red background, top brand and promotional column; show only the centered login card on the light page background.
- Username/password validation focuses the missing field; password visibility, accessible checkbox, keyboard submit and recovery guidance are available.
- Authentication is now integrated; see `admin-session.md` for route guards, cookie restoration and token renewal. No passwords/access tokens are persisted.
- Verification: TypeScript, ESLint and Expo web export passed. Browser checked desktop and 320/768/1024/1440px widths without horizontal overflow; validation, password visibility, checkbox and recovery messages checked. Existing stores route retains shell. No console warnings/errors.
