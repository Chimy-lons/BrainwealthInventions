# BrainwealthInvention — Staff Directory & Admin Portal

A responsive Next.js application for **BrainwealthInvention** where visitors can browse staff profiles, view photos, and click on any staff member's role to read their biography and company responsibilities—without any public sign-in. Only the **Admin** can add, edit, or remove staff via `/admin`.

## Features
- **Public Staff Directory (`/`)**: No sign-in required. Visitors can search by name/role, filter by department, and click any staff member's role to open their Biography & Responsibilities modal.
- **Company Website Footer**: Displays the BrainwealthInvention website link at the bottom of the page.
- **Admin-Only Management (`/admin`)**: Passcode-protected portal with signed HttpOnly session cookies to add, edit, upload photos for, and remove staff members.
- **Responsive Design**: Built with Tailwind CSS for mobile, tablet, and desktop screens.

## Environment Variables (for Vercel)
Set these in your Vercel Project Settings -> Environment Variables:
- `ADMIN_PASSWORD`: Your private admin passcode (defaults to `brainwealth-admin-2026` if not set).
- `ADMIN_SESSION_SECRET`: Optional random secret string for signing admin session cookies.
- `NEXT_PUBLIC_COMPANY_WEBSITE`: Your company website URL shown in the footer (defaults to `https://brainwealthinvention.com`).
- `KV_REST_API_URL` & `KV_REST_API_TOKEN` (or `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN`): Connect Upstash Redis / Vercel KV for permanent cloud persistence on Vercel.

## Local Development
```bash
npm install
npm run dev
```
Open `http://localhost:3000` for the public directory and `http://localhost:3000/admin` for the admin portal.
