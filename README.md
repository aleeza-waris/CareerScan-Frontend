# CareerScan AI Frontend

CareerScan AI is a browser-based workspace for managing CVs and job applications, comparing a CV with a target role, and preparing related application documents.

## Technology

- Next.js 16 App Router and React 19
- TypeScript
- Tailwind CSS 4
- Ant Design 6 with the App Router style registry
- TanStack Query for server state
- React Hook Form and Zod for forms and validation
- Axios for backend requests

## Prerequisites

- Node.js 20.19 or later
- npm
- The CareerScan AI backend running locally or deployed to a reachable URL

## Installation and configuration

From this directory:

```powershell
npm install
Copy-Item .env.example .env.local
```

Set the frontend environment variables in `.env.local`:

| Variable | Purpose | Default |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | Backend origin used for API requests and Google sign-in. Set the origin only, without an `/api` path. | `http://localhost:5000` |

`NEXT_PUBLIC_*` values are included in the browser bundle at build time. Set the production backend URL before building a deployment. Do not put secrets in frontend environment variables.

The checked-in `.env.example` contains the local backend URL as a non-secret development default. Keep real credentials in local, ignored environment files or the deployment platform's secret configuration.

## Commands

```powershell
npm run dev
```

Starts the development server at `http://localhost:3000`.

```powershell
npm run build
npm run start
```

Builds the production application and starts the Next.js production server. The configured scripts are `dev`, `build`, `start`, and `lint` (`eslint`). There is no frontend test script in `package.json`.

## Application structure

- `src/app/` — App Router pages, layouts, and route-specific UI (landing, authentication, dashboard, CVs, jobs, analyses, cover letters, and profile settings).
- `src/components/common/` — shared controls, alerts, dialogs, loading and empty states.
- `src/components/layout/` — landing/authentication navigation and the authenticated dashboard shell.
- `src/components/documents/` — shared document editor.
- `src/lib/` — API clients, auth/session utilities, shared types, and query client configuration.
- `src/lib/validations/` — Zod validation schemas.
- `src/app/globals.css` — global styles and brand tokens.

API calls are defined in the `src/lib/*Api.ts` service modules and use the shared Axios client. React Query is used for fetching, caching, and invalidating server data. React Hook Form owns form state and uses Zod resolvers where applicable.

## API and authentication workflow

The API origin is read from `NEXT_PUBLIC_API_URL`; the Axios client appends paths such as `/api/auth/me`. The backend must be configured to accept requests from the deployed frontend origin.

Email/password authentication and the Google OAuth callback exchange establish a backend session. The frontend stores the opaque session token in browser `sessionStorage` and sends it as a bearer token for protected API requests. The backend validates sessions against MongoDB. Google OAuth begins at the backend's `/api/auth/google` endpoint and returns to the frontend callback route.

The authenticated workspace loads the user's profile, CVs, and jobs. Users can upload or create CVs, manage job applications, run analyses, and create or update tailored CVs and cover letters. The landing page remains public.

For backend setup, environment requirements, and API route details, see [`../backend/README.md`](../backend/README.md).
