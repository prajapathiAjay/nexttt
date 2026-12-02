# TaskFlow

A team task manager (projects, a drag-and-drop board, a searchable task list, comments, roles and a dashboard) built to show **how Next.js 16 is used in a real, mid-sized project**.

Every feature lives where a production team would put it, and the code comments explain _why_ it's done that way.

**Stack:** Next.js 16 (App Router, Cache Components) · React 19 · TypeScript · MongoDB + Mongoose · Zod · jose (JWT sessions) · Tailwind CSS 4 · Vitest

---

## Quick start

Requirements: Node.js 20.9+ and MongoDB (local, Docker or Atlas).

```bash
npm install
cp .env.example .env.local     # then set SESSION_SECRET (command is in the file)
npm run seed                   # demo users, projects and tasks
npm run dev                    # http://localhost:3000
```

Log in as **ava@taskflow.dev / password123** (admin). `ben@`, `chloe@` and `dev@taskflow.dev` are regular members with the same password.

| Script                        | What it does                                                                      |
| ----------------------------- | --------------------------------------------------------------------------------- |
| `npm run dev`                 | Development server                                                                |
| `npm run build` / `npm start` | Production build / server (the build needs the database, see [Caching](#caching)) |
| `npm run lint`                | ESLint with the Next.js rules                                                     |
| `npm run typecheck`           | Generates route types, then runs `tsc`                                            |
| `npm test`                    | Unit tests (Vitest)                                                               |
| `npm run seed`                | Reset the database to demo data                                                   |

---

## Where each Next.js feature is used

### Routing

| Feature                                                                             | Where                                                                                                                           |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Route groups (separate layouts, same URL space)                                     | `app/(marketing)`, `app/(auth)`, `app/(app)`                                                                                    |
| Nested layouts                                                                      | `app/(app)/layout.tsx` → `app/(app)/projects/[projectId]/layout.tsx`                                                            |
| Dynamic routes                                                                      | `projects/[projectId]`, `tasks/[taskNumber]`, `changelog/[slug]`                                                                |
| **Parallel + intercepting routes** (task opens in a modal, the URL stays shareable) | `projects/[projectId]/@modal/(.)tasks/[taskNumber]`                                                                             |
| Active links, URL hooks                                                             | `components/app/nav-link.tsx` (`usePathname`), `components/projects/project-tabs.tsx` (`useParams`, `useSelectedLayoutSegment`) |
| Proxy (formerly Middleware)                                                         | `proxy.ts`: an optimistic auth redirect, no database calls                                                                      |
| Redirects and security headers                                                      | `next.config.ts`                                                                                                                |

### Rendering and data

| Feature                                                  | Where                                                                      |
| -------------------------------------------------------- | -------------------------------------------------------------------------- |
| Server Components fetching data directly                 | every `page.tsx` under `app/(app)`                                         |
| Client Components only where needed                      | `components/tasks/board.tsx`, `task-filters.tsx`, forms                    |
| **Data Access Layer** (auth checks, DTOs, `server-only`) | `lib/dal/*`                                                                |
| Streaming with `<Suspense>`                              | dashboard widgets, every page that reads the session                       |
| Partial Prerendering (static shell + streamed parts)     | see the `◐` routes in `npm run build` output                               |
| Static Site Generation                                   | `changelog/[slug]` (`generateStaticParams`)                                |
| URL as state (search, filters, pagination)               | `projects/[projectId]/list/page.tsx` + `components/tasks/task-filters.tsx` |

### Caching

| Feature                                                   | Where                                           |
| --------------------------------------------------------- | ----------------------------------------------- |
| `"use cache"` + `cacheLife` + `cacheTag`                  | `lib/dal/*.ts`; all tags in `lib/cache-tags.ts` |
| `"use cache: private"` (cookie-dependent)                 | `lib/session.ts` → `getSession()`               |
| `updateTag` (read-your-own-writes)                        | `lib/actions/*.ts`                              |
| `revalidateTag(tag, "max")` (stale-while-revalidate)      | `register` action → landing page stats          |
| `revalidateTag(tag, { expire: 0 })` from a Route Handler  | `app/api/projects/[projectId]/tasks/route.ts`   |
| Deliberately uncached, request-time data (`connection()`) | `getRecentActivity()` in `lib/dal/dashboard.ts` |
| Request de-duplication with React `cache()`               | `getCurrentUser()` in `lib/dal/auth.ts`         |

### Mutations and forms

| Feature                                                     | Where                                                 |
| ----------------------------------------------------------- | ----------------------------------------------------- |
| Server Actions with Zod validation                          | `lib/actions/*.ts`, `lib/validation.ts`               |
| `useActionState` (field errors, values kept after an error) | `components/auth/*`, `components/tasks/task-form.tsx` |
| `useFormStatus`                                             | `components/ui/submit-button.tsx`                     |
| `useOptimistic`                                             | board drag-and-drop, comments, admin role select      |
| Progressive enhancement (forms work without JS)             | login, register, logout                               |
| `after()` (work after the response is sent)                 | `markActive()` in `lib/actions/auth.ts`               |
| Bound Server Actions (`action.bind(null, id)`)              | task / project forms, delete buttons                  |

### Errors and auth interrupts

| Feature                                             | Where                                                                               |
| --------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `error.tsx` with `retry()`                          | `app/(app)/error.tsx`                                                               |
| Component-level boundary `catchError()`             | `components/dashboard/widget-error-boundary.tsx`                                    |
| `not-found.tsx` (nested)                            | `app/not-found.tsx`, `projects/not-found.tsx`, `projects/[projectId]/not-found.tsx` |
| `forbidden()` + `forbidden.tsx` (403)               | `requireAdmin()` → `app/forbidden.tsx`                                              |
| `global-error.tsx`                                  | `app/global-error.tsx`                                                              |
| `instrumentation.ts` (`register`, `onRequestError`) | project root                                                                        |

### API, SEO and assets

| Feature                                               | Where                                                          |
| ----------------------------------------------------- | -------------------------------------------------------------- |
| Route Handlers (REST API, CSV download, health check) | `app/api/**/route.ts`                                          |
| Static and dynamic metadata, title template           | `app/layout.tsx`, `generateMetadata` in project and task pages |
| Generated OG image                                    | `app/opengraph-image.tsx`                                      |
| `robots.ts`, `sitemap.ts`, `manifest.ts`, `icon.svg`  | `app/`                                                         |
| `next/image`, `next/font`                             | landing page, root layout                                      |

---

## How a request flows

```
Browser
  │  cookie: taskflow_session (httpOnly JWT)
  ▼
proxy.ts            fast check: is there a valid token? if not, redirect to /login?from=…
  ▼
layout.tsx          static shell (sidebar, header) sent immediately
  ▼
page.tsx            <Suspense> boundaries stream in as data arrives
  ▼
lib/dal/*           requireUser() → membership check → "use cache" read → plain DTO
  ▼
MongoDB (Mongoose)
```

Writes go through **Server Actions** (`lib/actions/*`). Each one re-checks the session and permissions, validates with Zod, writes to the database, then calls `updateTag()` so the next render shows the change.

## Security notes

- **Sessions** are signed JWTs in an `httpOnly`, `SameSite=Lax` cookie (`Secure` in production), never in `localStorage`.
- **Authorization lives in the data layer**, not in the proxy or the UI. Hiding a button is UX; `requireUser()` / `requireAdmin()` / `findAccessibleProject()` are the real checks, and every Server Action and Route Handler calls them.
- **Non-members get 404, not 403**, so project ids can't be probed.
- **DTOs only:** components receive plain objects with the fields they need. Members never receive other users' emails; only the admin page does.
- **CSRF:** Server Actions reject cross-origin calls automatically. The JSON API checks `Origin` itself.
- **Open redirects:** `?from=` is checked by `safeRedirectPath()` (covered by tests).
- **Timing attacks on login:** unknown emails still run a bcrypt comparison.
- **CSV injection:** exported cells that start with `=`, `+`, `-` or `@` are neutralised.
- **Production errors** reach the browser as an opaque `digest` only; details stay in the server logs.

## Caching

Reads are cached with `"use cache"` and tagged (`lib/cache-tags.ts`). Mutations invalidate exactly the tags they affect, for example a task change calls `updateTag("tasks-<projectId>")` and `updateTag("dashboard")`.

Things worth knowing:

- **The build reads the database.** The landing page's public stats are cached with `"use cache"`, so they're prerendered at build time. CI starts a MongoDB service for this (`.github/workflows/ci.yml`).
- **Status codes while streaming.** Most pages send their static shell first. If `notFound()` or `forbidden()` runs later, inside a Suspense boundary, the HTTP status is already 200. Next.js then renders the right not-found/forbidden UI and adds `noindex`. Pages without streamed parts (such as `/nope`) return a real 404.
- Under Cache Components, anything that reads cookies, URL params, search params or the current time must be inside `<Suspense>` or a cache scope. The build and the dev server tell you when it isn't.

## Project structure

```
app/
  (marketing)/          public pages: landing, changelog
  (auth)/               login, register
  (app)/                signed-in app: dashboard, projects, settings, admin
    projects/[projectId]/
      @modal/           parallel route slot for the task modal
      list/ settings/ new/ tasks/[taskNumber]/
  api/                  Route Handlers
components/
  ui/                   generic building blocks (buttons, form fields, modal…)
  app/ auth/ dashboard/ projects/ tasks/    feature components
lib/
  dal/                  Data Access Layer: every database read
  actions/              Server Actions: every write from the UI
  services/             logic shared by actions and the API
  models/               Mongoose schemas
  validation.ts         Zod schemas
  session.ts            cookie session
proxy.ts                optimistic auth redirects
instrumentation.ts      startup and error hooks
scripts/seed.ts         demo data
tests/                  unit tests
```

## Ideas for extending it

- End-to-end tests with Playwright (`@next/playwright` also has an `instant()` helper for testing instant navigation)
- Rate limiting on login and the API (for example Upstash Ratelimit)
- Email verification and password reset
- Real-time updates on the board (Server-Sent Events or WebSockets)
- Error tracking (Sentry) wired into `instrumentation.ts`
