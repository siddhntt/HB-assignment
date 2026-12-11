# HB+ Fit Workforce Portal — Domain-Restricted Google OAuth (React Native + Web)

A cross-platform **React Native** and **React Native for Web** application built with **Expo SDK 58**, **Expo Router**, **TypeScript**, and **Supabase Auth + PostgreSQL**. Users sign in via **Google OAuth 2.0**, and access is strictly restricted to verified `@hbplus.fit` email addresses.

---

## Key Features

- **Cross-Platform Single Codebase**: Runs seamlessly on **Web**, **Android**, and **iOS** using React Native primitives and Expo Router.
- **Google OAuth 2.0 (PKCE)**: Implements secure PKCE OAuth across web browsers and native `WebBrowser` / `AuthSession` flows.
- **Strict Domain Restriction (`@hbplus.fit`)**:
  - Valid `@hbplus.fit` emails (e.g., `example@hbplus.fit`) are authenticated and routed to the protected Dashboard.
  - Non-`@hbplus.fit` emails (e.g., `example@gmail.com`) are immediately signed out, purged from local storage, and shown:
    > `"Access restricted. Please login using your official domain email."`
- **Role-Based Access Control (Bonus)**:
  - Supports `admin` and `user` roles persisted in Supabase PostgreSQL (`public.profiles`).
  - Dedicated `/admin` route guarded by `<ProtectedRoute requiredRole="admin">` so standard members cannot access administrative views.
- **Protected Routes & Token Security**:
  - Direct URL navigation to `/dashboard` or `/admin` while unauthenticated redirects immediately to `/login`.
  - Native tokens use chunked **Expo SecureStore** (encrypted Keychain / EncryptedSharedPreferences); web uses scoped browser storage with automatic cleanup on logout or rejection.
- **Responsive Modern UI**: Adaptive two-column desktop layout and stacked mobile layout with loading indicators and dismissible error banners.

---

## Folder Structure

```text
├── app.json                         # Expo configuration (scheme, web bundler, native identifiers)
├── netlify.toml                     # Netlify SPA build & security headers configuration
├── .env.example                     # Environment variable template
├── supabase/
│   └── schema.sql                   # PostgreSQL profiles table, RLS policies, and domain-check trigger
├── __tests__/
│   └── domainValidation.test.mjs    # Unit tests for domain restriction & RBAC logic
└── src/
    ├── app/                         # Expo Router screens
    │   ├── _layout.tsx              # Root layout, AuthProvider, and deep-link listener
    │   ├── index.tsx                # Session-aware root redirect (/login vs /dashboard)
    │   ├── login.tsx                # Login screen with Google Sign-In & optional sandbox tester
    │   ├── auth/callback.tsx        # OAuth callback handler (PKCE code & token exchange)
    │   ├── dashboard.tsx            # Protected user dashboard + logout
    │   └── admin.tsx                # Role-protected Admin Console (admin role required)
    ├── components/
    │   ├── BrandLogo.tsx
    │   ├── GoogleSignInButton.tsx
    │   ├── ProtectedRoute.tsx       # Route guard enforcing auth + optional requiredRole
    │   ├── RoleBadge.tsx
    │   └── StatusBanner.tsx
    ├── config/
    │   └── env.ts                   # Typed environment config
    ├── context/
    │   └── AuthContext.tsx          # Central authentication state, OAuth flow, and logout
    ├── lib/
    │   ├── storage.ts               # Cross-platform secure token storage adapter
    │   └── supabase.ts              # Supabase client (PKCE + auto-refresh)
    ├── services/
    │   └── userService.ts           # Profile sync & RBAC role resolution with Supabase DB
    ├── theme/
    │   └── tokens.ts                # Design tokens (colors, spacing, typography, radii)
    └── utils/
        └── domainValidation.ts      # Pure email domain validation & role helper functions
```

---

## Setup Instructions

### 1. Prerequisites

- **Node.js** >= 20
- **npm** >= 10
- **Expo Go** app (for physical mobile testing) or Android Studio / Xcode simulator
- A **Supabase** project + **Google Cloud OAuth 2.0 Client** (for live Google sign-in)

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Update `.env` with your Supabase credentials:

```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
EXPO_PUBLIC_ALLOWED_DOMAIN=hbplus.fit
EXPO_PUBLIC_ADMIN_EMAILS=admin@hbplus.fit
EXPO_PUBLIC_ENABLE_DEMO_AUTH=false
```

> **Note:** When Supabase credentials are not yet configured (or when `EXPO_PUBLIC_ENABLE_DEMO_AUTH=true`), the Login page displays a **Domain Validation Sandbox** section so evaluators can immediately test `@hbplus.fit`, `admin@hbplus.fit`, and `@gmail.com` behavior locally. Keep `EXPO_PUBLIC_ENABLE_DEMO_AUTH=false` in production.

### 4. Configure Supabase & Google OAuth 2.0

1. In **Supabase Dashboard -> SQL Editor**, run the contents of [`supabase/schema.sql`](supabase/schema.sql).
   - Creates `public.profiles` with `role` (`'user' | 'admin'`).
   - Enables **Row Level Security (RLS)** restricted to `@hbplus.fit` JWTs.
   - Installs the `on_auth_user_created_hbplus` trigger to reject non-`@hbplus.fit` signups at the database level.
2. In **Google Cloud Console -> APIs & Services -> Credentials**:
   - Create an **OAuth 2.0 Client ID** (Web application).
   - Add your Supabase callback URL (`https://<your-project-ref>.supabase.co/auth/v1/callback`) as an authorized redirect URI.
3. In **Supabase Dashboard -> Authentication -> Providers -> Google**:
   - Enable Google and enter your Google Client ID and Client Secret.
4. In **Supabase Dashboard -> Authentication -> URL Configuration**:
   - Add redirect URLs for both web and mobile:
     - `http://localhost:8081/auth/callback`
     - `https://your-netlify-site.netlify.app/auth/callback`
     - `hbplusportal://auth/callback`

### 5. Run Locally

```bash
# Web browser
npm run web

# Android emulator / device
npm run android

# iOS simulator (macOS) / Expo Go
npm run ios
```

### 6. Run Tests & Typecheck

```bash
npm test
npx tsc --noEmit
```

---

## Authentication Flow

```text
User clicks "Login with Google"
        │
        ▼
[Web] Supabase OAuth (PKCE) redirects to Google
[Mobile] AuthSession / WebBrowser opens Google OAuth
        │
        ▼
Google returns OAuth code/session -> /auth/callback
        │
        ▼
Supabase exchanges code for JWT + User Email
        │
        ├──▶ Database Trigger (on_auth_user_created_hbplus) checks @hbplus.fit
        │
        ▼
Client Domain Validator (`validateCorporateEmail`)
        │
        ├── Valid (`*@hbplus.fit`)
        │     ├── Syncs user profile & RBAC role in `public.profiles`
        │     ├── Stores session securely (SecureStore / Web Storage)
        │     └── Redirects to protected `/dashboard`
        │
        └── Invalid (e.g. `*@gmail.com`)
              ├── Immediately calls `supabase.auth.signOut()`
              ├── Purges stored tokens
              └── Displays: "Access restricted. Please login using your official domain email."
```

---

## How Domain Restriction Works (Defense in Depth)

1. **Exact-Match Domain Validation (`src/utils/domainValidation.ts`)**:
   - Normalizes whitespace and casing, validates a single `@` separator, and compares the exact domain segment (`domain === 'hbplus.fit'`).
   - Prevents lookalike domain bypasses such as `user@fakehbplus.fit` or `user@hbplus.fit.evil.com` that naive `.includes()` or `.endsWith()` checks miss.
2. **Immediate Session Revocation (`src/context/AuthContext.tsx`)**:
   - Even if an external OAuth provider returns a valid token for `@gmail.com`, `AuthContext` validates the email *before* hydrating user state, immediately signs out of Supabase, clears local token storage, and blocks route transitions.
3. **Database-Layer Enforcement (`supabase/schema.sql`)**:
   - A PostgreSQL trigger (`handle_new_hbplus_user`) rejects non-`@hbplus.fit` signups directly inside Postgres, and RLS policies + `CHECK` constraints enforce that only verified `@hbplus.fit` JWTs can read or write `public.profiles`.
4. **Protected Route Guards (`src/components/ProtectedRoute.tsx`)**:
   - Direct navigation to `/dashboard` or `/admin` without an active session immediately redirects to `/login`.
   - Navigating to `/admin` as a non-admin `@hbplus.fit` user renders an `Admin Access Required` authorization guard.

---

## Deployment (Netlify)

This repository includes [`netlify.toml`](netlify.toml) pre-configured for Expo Web SPA exports:

1. Push this repository to GitHub.
2. Connect the repository in **Netlify -> Add new site -> Import an existing project**.
3. Netlify automatically picks up:
   - **Build command**: `npx expo export --platform web`
   - **Publish directory**: `dist`
   - **SPA Redirects**: `/* -> /index.html (200)` so direct URL access to `/dashboard`, `/admin`, and `/auth/callback` works cleanly.
4. Add your `EXPO_PUBLIC_*` environment variables in **Netlify -> Site configuration -> Environment variables**.
5. **Live Deployment URL**: `<Add your deployed Netlify URL here after connecting your site>`
#   H B - a s s i g n m e n t  
 