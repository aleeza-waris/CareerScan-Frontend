# CareerScan AI Frontend

CareerScan AI is a browser-based workspace for managing CVs and job applications, comparing a CV with a target role, and preparing related application documents.

## Technology

The versions below reflect the ranges and pinned versions in `package.json`:

- Next.js `16.4.3` with the App Router and React/React DOM `19.3.0`
- TypeScript `^5`
- Tailwind CSS `^4` with `@tailwindcss/turbopack`
- Ant Design `^6.6.8` with `@ant-design/nextjs-registry` for App Router styles
- TanStack Query `^5.105.0` for server-state queries and mutations
- React Hook Form `^7.91.0`, Zod `^4.6.7`, and `@hookform/resolvers` for forms and validation
- Axios `^1.21.0` for backend requests

## Prerequisites

- Node.js 20.9 or later (the Next.js package requirement) and npm
- The CareerScan AI backend running locally or deployed to a reachable URL

## Install and configure

Run these commands from the `frontend` directory:

```powershell
npm install
```

Create a local environment file from the example:

```powershell
Copy-Item .env.example .env.local
```

Configure the backend origin in `.env.local`:

| Variable | Purpose | Local development default |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | Backend origin used by API calls and Google sign-in. Provide the origin only, without an `/api` path. | `http://localhost:5000` |

The Axios client appends paths such as `/api/auth/me`, and the Google sign-in URL is built from the same origin. `NEXT_PUBLIC_*` values are embedded into the browser bundle at build time; set the production backend URL before running the production build. Do not put secrets in frontend environment variables. `.gitignore` excludes `.env*` while allowing `.env.example`.

## Run and build

Start the development server (available at `http://localhost:3000` by default):

```powershell
npm run dev
```

Create the production build:

```powershell
npm run build
```

Start the built application:

```powershell
npm run start
```

Run ESLint:

```powershell
npm run lint
```

The frontend package does not define a test script.

## Application structure

- `src/app/` — Next.js App Router pages and route-specific UI, including authentication, dashboard, CVs, jobs, analyses, cover letters, and profile settings.
- `src/components/common/` — shared controls, alerts, dialogs, loading indicators, and empty states.
- `src/components/layout/` — public navigation and the authenticated application shell.
- `src/components/documents/` — shared document editor.
- `src/lib/` — shared Axios API client, API service modules, authentication/session utilities, types, and query-client configuration.
- `src/lib/validations/` — Zod validation schemas.
- `src/app/globals.css` — global styles and brand tokens.

API calls are grouped in `src/lib/*Api.ts` modules and use the shared Axios client. TanStack Query manages server-state loading, caching, mutations, and invalidation. React Hook Form manages form state and uses Zod resolvers where configured.

## API and authentication

`NEXT_PUBLIC_API_URL` configures the backend origin. The shared Axios instance sends JSON requests and reads the bearer token from browser `sessionStorage`; protected requests include it in the `Authorization` header. The client does not use `withCredentials`, because API authentication uses bearer tokens rather than cross-origin cookies.

Email/password authentication receives a session token from the backend, which the frontend stores in `sessionStorage`. The backend stores and validates the corresponding session record in MongoDB.

Google sign-in redirects the browser to the backend's `/api/auth/google` endpoint. After Google authentication, the backend redirects to the frontend `/auth/callback` route with a short-lived, single-use exchange code. The callback page sends that code to the backend, stores the returned bearer token, and returns the user to the requested application page.

The backend must be configured with the deployed frontend origin in `FRONTEND_URL`; its CORS policy allows that origin and, outside production, `http://localhost:3000`. Google OAuth's configured callback URL must match the backend callback registered with Google. For backend setup, environment requirements, routes, and deployment configuration, see [CareerScan AI Backend](https://github.com/aleeza-waris/CareerScan-Backend/blob/master/README.md).
