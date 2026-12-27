# CleanBangla — Frontend

Smart Waste Collection & Recycling Platform frontend built with **Next.js 16 (App Router)**, **TypeScript**, **Tailwind CSS v4**, **shadcn/ui**, and **Better Auth**.

## Technology Stack

- **Framework:** Next.js 16 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS v4 + shadcn/ui + Lucide React
- **Authentication:** Better Auth (Email/Password + Google OAuth + MongoDB Adapter + JWT/JWKS plugin)
- **Backend Communication:** `fetch` wrapper (`src/services/api.ts`) using `Authorization: Bearer <token>`

## Key Features

### Public Website
- Responsive Navbar and Footer (including `/about`, `/privacy-policy`, `/terms-and-conditions`, and placeholder social links)
- Home page (`/`): Hero section, dynamic active Waste Categories, Why Choose CleanBangla, 5-step How It Works, Recycling Awareness, Sustainable Living, and FAQ
- Services page (`/services`): Collection & recycling overview, dynamic active Service Areas, and active Waste Categories
- Waste Categories page (`/waste-categories`): Searchable, sortable, paginated active categories
- About page (`/about`): Platform mission, pillars, and role summaries
- Floating **AI Waste Assistant** widget calling the backend `POST /api/v1/ai/chat` endpoint
- Custom `404` (`not-found.tsx`), `error.tsx`, `global-error.tsx`, `/unauthorized`, and `/access-denied` pages

### Role-Based Portals
- **Customer (`/dashboard/*`)**: Analytics summary, notifications, multi-step pickup request form (`/dashboard/request-pickup`), request tracking & status timeline, cancellation, SSLCOMMERZ payment initiation & server-verified result pages (`/dashboard/payment/result`), payment history (`/dashboard/payments`), and profile + avatar management (`/dashboard/profile`).
- **Operator (`/operator/*`)**: Role-isolated analytics & recycling breakdown charts, assigned pickup list (`/operator/requests`), pickup scheduling (`APPROVED -> SCHEDULED`), actual weight & Cloudinary proof recording (`SCHEDULED -> COLLECTED -> AWAITING_PAYMENT`), dedicated category-wise recycling page (`/operator/recycling`) (`PAID -> PENDING -> PROCESSED -> COMPLETED`), and profile + avatar management (`/operator/profile`).
- **Admin (`/admin/*`)**: Platform-wide MongoDB aggregation analytics with date filters and charts (Waste by Category, Area-wise Stats, Monthly Trends, Recycling Center Performance), Operator management, Waste Category CRUD + Cloudinary upload, Service Area CRUD, and Collection Request approval, rejection, and operator assignment/reassignment.

## Installation

```bash
git clone https://github.com/devnajmulislam/clean-bangla.git
cd clean-bangla
npm install
```

## Environment Variables

Copy `.env.example` to `.env.local` and fill in your local values (never commit `.env.local`):

```env
BETTER_AUTH_SECRET=replace-with-a-secure-random-32-char-secret
BETTER_AUTH_URL=http://localhost:3000
MONGODB_URI=mongodb://localhost:27017/clean-bangla
NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
GOOGLE_CLIENT_ID=your-google-oauth-client-id
GOOGLE_CLIENT_SECRET=your-google-oauth-client-secret
DEMO_LOGIN_ENABLED=false
```

| Variable | Description |
| --- | --- |
| `BETTER_AUTH_SECRET` | 32+ character secret used by Better Auth to sign sessions and tokens |
| `BETTER_AUTH_URL` | Base URL of the Next.js frontend (e.g. `http://localhost:3000`) |
| `MONGODB_URI` | MongoDB connection string shared with the Express backend |
| `NEXT_PUBLIC_API_URL` | Base URL of the CleanBangla Express API (`.../api/v1`) |
| `GOOGLE_CLIENT_ID` | Optional Google OAuth client ID for Google sign-in |
| `GOOGLE_CLIENT_SECRET` | Optional Google OAuth client secret for Google sign-in |
| `DEMO_LOGIN_ENABLED` | Optional (`true`/`false`, default `false`) flag for env-driven role demo autofill on `/login` (`DEMO_<ROLE>_EMAIL`/`PASSWORD`) |

> **Security:** Never expose secrets, Gemini API keys, Cloudinary secrets, or SSLCOMMERZ store passwords with `NEXT_PUBLIC_*`, and never configure personal Admin credentials in `DEMO_*` variables.

## Commands

```bash
# Development server
npm run dev

# Lint, Type-check & Unit Tests
npm run lint
npx tsc --noEmit
npm test

# Production build & start
npm run build
npm run start
```

## Backend Connection

Ensure the Express backend (`clean-bangla-backend`) is running and `NEXT_PUBLIC_API_URL` points to its `/api/v1` base URL. Better Auth exposes `/api/auth/jwks` on the frontend, which the backend uses to independently verify JWTs.

## Deployment

1. Deploy to Vercel or any Node.js hosting platform.
2. Configure `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `MONGODB_URI`, and `NEXT_PUBLIC_API_URL` in your hosting environment.
3. Update `FRONTEND_URL`, `AUTH_JWKS_URL`, `AUTH_ISSUER`, and `AUTH_AUDIENCE` in the backend environment to match your deployed frontend domain.
