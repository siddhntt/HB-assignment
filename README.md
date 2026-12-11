# HB+ Fit Auth Portal

Cross-platform **React Native** + **React Native for Web** authentication portal implementing **Google OAuth 2.0** with strict corporate domain enforcement (`@hbplus.fit`), role-based access control (`admin` / `user`), and protected routes across Web, Android, and iOS.

---

## Tech Stack

| Layer | Choice |
| --- | --- |
| Framework | React Native 0.88 + Expo SDK 58 + React Native for Web |
| Navigation | Expo Router (`src/app/`) with typed routes |
| Auth & Database | Supabase Auth (Google OAuth 2.0 PKCE) + PostgreSQL (`public.profiles`) |
| Token Storage | `expo-secure-store` (chunked Keychain/Keystore on mobile) & Web Storage |
| Testing & Tooling | TypeScript, ESLint (`eslint-config-expo`), Node test runner |
| Hosting | Netlify (`expo export --platform web` SPA build) |

---

## Features

- **Google OAuth 2.0 Login**: Single codebase supporting browser OAuth redirects on Web and `expo-auth-session` / `expo-web-browser` on Android and iOS.
- **Strict `@hbplus.fit` Domain Restriction**:
  - `example@hbplus.fit` -> Authenticated and redirected to `/dashboard`.
  - `example@gmail.com` -> Immediately signed out, tokens purged, and error displayed:
    > `Access restricted. Please login using your official domain email.`
- **Protected Routes**: Direct URL navigation to `/dashboard` or `/admin` without an active verified session immediately redirects to `/login`.
- **Role-Based Access Control (RBAC)**:
  - Roles (`admin`, `user`) stored in PostgreSQL (`public.profiles`).
  - `/admin` is protected by `<ProtectedRoute requiredRole="admin">`; standard members see an access-denied guard.
- **Loading & Error States**: Session restoration spinner, OAuth button loading state, and dismissible alert banners.

---

## Project Structure

```text
.
|-- app.json                          # Expo configuration (scheme, web output, native IDs)
|-- netlify.toml                      # Netlify build, SPA redirects, and security headers
|-- .env.example                      # Environment variable template
|-- supabase/
|   `-- schema.sql                    # Profiles table, RLS policies, and domain trigger
|-- __tests__/
|   `-- domainValidation.test.mjs     # Unit tests for domain validation and RBAC
`-- src/
    |-- app/                          # Expo Router pages
    |   |-- _layout.tsx               # Root navigator, AuthProvider, deep-link listener
    |   |-- index.tsx                 # Root redirect (/dashboard or /login)
    |   |-- login.tsx                 # Login page (Google Sign-In + optional sandbox)
    |   |-- auth/callback.tsx         # OAuth PKCE code/token callback handler
    |   |-- dashboard.tsx             # Protected user dashboard + logout
    |   `-- admin.tsx                 # Admin-only directory page
    |-- components/                   # Reusable UI & route guard components
    |-- config/env.ts                 # Typed environment configuration
    |-- context/AuthContext.tsx       # Auth state, OAuth flow, domain check, logout
    |-- lib/
    |   |-- storage.ts                # Cross-platform secure token storage
    |   `-- supabase.ts               # Supabase client (PKCE + auto-refresh)
    |-- services/userService.ts       # PostgreSQL profile sync & directory queries
    |-- theme/tokens.ts               # Colors, spacing, typography, radii
    `-- utils/domainValidation.ts     # Exact-domain validation & role helpers
```

---

## Authentication Flow

```mermaid
flowchart TD
    A["User clicks Login with Google"] --> B["Google OAuth 2.0 (PKCE)"]
    B --> C["Redirect to /auth/callback"]
    C --> D["Supabase Auth + DB Trigger check"]
    D --> E{"Client validateCorporateEmail"}
    E -- "Valid @hbplus.fit" --> F["Sync profile & role in public.profiles"]
    F --> G["Store tokens securely"]
    G --> H["Redirect to /dashboard"]
    E -- "Other domain (e.g. @gmail.com)" --> I["Sign out + purge local tokens"]
    I --> J["Show error on /login"]
```

---

## How Domain Restriction Works

Domain enforcement is applied at three independent layers so client tampering cannot bypass it:

1. **Exact-Match Client Validation (`src/utils/domainValidation.ts`)**:
   - Trims whitespace, lowercases the email, verifies a single `@` separator, and checks `domain === "hbplus.fit"`.
   - Blocks lookalike and subdomain bypass attempts (e.g., `user@fakehbplus.fit`, `user@sub.hbplus.fit`, `user@hbplus.fit.evil.com`).
2. **Pre-Hydration Session Rejection (`src/context/AuthContext.tsx`)**:
   - Every OAuth callback and restored session is validated before user state is set.
   - Any non-`@hbplus.fit` account triggers an immediate `supabase.auth.signOut()`, removes stored tokens, and sets `"Access restricted. Please login using your official domain email."`.
3. **Database Enforcement (`supabase/schema.sql`)**:
   - A Postgres trigger (`on_auth_user_created_hbplus`) blocks non-`@hbplus.fit` account creation inside `auth.users`.
   - Table `CHECK` constraints and Row Level Security (RLS) policies ensure only verified `@hbplus.fit` JWTs can read or update `public.profiles`.

---

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

| Variable | Description |
| --- | --- |
| `EXPO_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase public anon key |
| `EXPO_PUBLIC_ALLOWED_DOMAIN` | Allowed corporate domain (default: `hbplus.fit`) |
| `EXPO_PUBLIC_ADMIN_EMAILS` | Comma-separated bootstrap admin emails (default: `admin@hbplus.fit`) |
| `EXPO_PUBLIC_ENABLE_DEMO_AUTH` | Set `true` only for local sandbox testing; keep `false` in production |

### 3. Configure Supabase & Google OAuth 2.0

1. Open **Supabase Dashboard -> SQL Editor** and execute `supabase/schema.sql`.
2. In **Google Cloud Console -> Credentials**, create an **OAuth 2.0 Client ID (Web application)** and add your Supabase callback URI:
   - `https://<your-project-ref>.supabase.co/auth/v1/callback`
3. In **Supabase -> Authentication -> Providers -> Google**, enable Google and paste your Client ID and Client Secret.
4. In **Supabase -> Authentication -> URL Configuration**, add these redirect URLs:
   - `http://localhost:8081/auth/callback`
   - `https://<your-site>.netlify.app/auth/callback`
   - `hbplusportal://auth/callback`

### 4. Run the Application

```bash
npm run web       # Start in Web browser
npm run android   # Start on Android emulator / Expo Go
npm run ios       # Start on iOS simulator / Expo Go
```

### 5. Quality Checks

```bash
npm run lint       # ESLint check
npm run typecheck  # TypeScript check
npm test           # Domain validation & RBAC unit tests
npm run build:web  # Export static web bundle to dist/
```

---

## Deployment (Netlify)

This repository includes `netlify.toml` for single-page app deployment:

1. Push the repository to GitHub and import it in **Netlify**.
2. Netlify uses `npx expo export --platform web` and publishes `dist/` with `/* -> /index.html (200)` routing.
3. Add your `EXPO_PUBLIC_*` environment variables in **Netlify -> Site configuration -> Environment variables**.
4. **Live URL**: `<add-your-netlify-url-here>`
