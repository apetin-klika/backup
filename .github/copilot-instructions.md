# Copilot instructions (aware-frontend)

## Big picture

- React 19 + TypeScript + Vite app. Entry: `src/main.tsx` → `src/App.tsx`.
- UI framework: MUI v7 (`@mui/material`) with theming in `src/theme.tsx` and `sx` styling throughout.
- Routing: `src/components/AppRouter.tsx` (React Router). Auth is _modal-driven_ (not a `/login` page) via `ProtectedRoute`.
- State/data: Redux Toolkit store in `src/store/index.ts` + RTK Query base slice `src/store/api/baseApi.ts` with per-entity endpoint files in `src/store/api/*Api.ts`.

## Local dev & build

- Dev server:
  - `npm run dev` (Vite `--mode development`)
  - `npm run dev-local` (Vite `--mode localhost`)
- Production build:
  - `npm run build` (tsc project refs + `vite build`)
  - `npm run build-prod` (build with `--mode prod`)
- Lint: `npm run lint` (ESLint flat config in `eslint.config.js`).

## Environment configuration

- Required Vite env vars are validated at startup by `envVarsLoader()` in `src/utils/env-var-loader.tsx`:
  - `VITE_AWS_REGION`, `VITE_AWS_USER_POOL_ID`, `VITE_AWS_USER_POOL_WEB_CLIENT_ID`, `VITE_API_ENDPOINT`, `VITE_IMAGE_URL`
- Cognito/Amplify config is applied on import from `src/config/cognito.ts` (imported in `src/main.tsx`). Don’t re-configure Amplify elsewhere.

## Auth & route protection (Cognito)

- Use `AuthService` (`src/services/authService.ts`) for auth operations; it wraps `@aws-amplify/auth` and translates common Cognito errors via `ErrorTranslation` (`src/utils/errorTranslation.ts`).
- JWT custom claims are read from the **ID token** to populate `AuthUser` (e.g. `custom:role`, `custom:tenantId`, `custom:customerId`).
- `ProtectedRoute` (`src/components/auth/ProtectedRoute.tsx`) gates the whole app and renders auth modals based on `auth.challengeName` (new password, TOTP MFA, reset password).
- Role gating is per-route via `RoleProtectedRoute` (`src/components/auth/RoleProtectedRoute.tsx`) using `allowedRoles` in `src/components/AppRouter.tsx`.

## API/data fetching conventions (RTK Query)

- API base query (`src/store/api/baseApi.ts`) attaches `Authorization: Bearer <idToken>` from `AuthService.getSession()`.
- 401 handling: dispatches `clearApiCache()` + shows translated error + logs out. Cache clearing is enforced by `authCacheMiddleware` (`src/store/middleware/authCacheMiddleware.ts`).
- Create new endpoints by `baseApi.injectEndpoints({ endpoints: (builder) => ({ ... }) })` in `src/store/api/<entity>Api.ts` and re-export hooks/types from `src/store/api/index.ts`.

## Errors, notifications, i18n

- Notifications use notistack via Redux actions in `src/store/slices/notificationSlice.ts` and hook `src/hooks/useNotification.ts`.
- For API failures, prefer `useApiErrorNotification()` (`src/hooks/useApiErrorNotification.ts`) which delegates to `handleApiError()` (`src/utils/apiErrorHandler.ts`) for error-code-aware i18n.
- Translations live in `src/locales/en.json` and `src/locales/es.json`; i18n setup in `src/i18n.ts` persists selected language in `localStorage`.

## Infra/deploy (AWS CDK)

- CDK app: `infra/app.ts` (deploys `GithubOidcStack` + `FrontendStack` under a `cdk.Stage` named by context `stage`).
- Deploy scripts:
  - `npm run deploy-dev` (CDK context `stage=dev`)
  - `npm run deploy-prod` (CDK context `stage=prod`)
- `FrontendStack` (`infra/FrontendStack.ts`) builds the Vite app during synth/deploy and copies `infra/env/.env.<stage>` to repo root as `.env.<stage>`; keep env var names aligned with `envVarsLoader()`.
