# AGENTS.md

## Layout
- Two independent npm projects, no root `package.json`/workspace tooling. Run commands inside `api/` or `frontend/`.
- `api/`: Express 5 + Sequelize 6 + Postgres, ESM (`"type": "module"`, top-level await).
- `frontend/`: React 19 + Vite, ESM. No TypeScript, ESLint, or Prettier.

## Commands
- API: `npm run dev` (nodemon on `app.js`), `npm run db:sync`, `npm run db:seed`, `npm run db:undo`.
- Frontend: `npm run dev`, `npm run build`, `npm run preview`.
- There are no tests/lint/typecheck scripts. `npm test` in either project intentionally exits 1; verify manually against running dev servers.

## Environment
- `api/.env` requires `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST` (validated at startup); optional `DB_PORT`.
- `JWT_SECRET` is required and must be >= 32 bytes or auth returns 500. Email needs `EMAIL_ADMIN`/`EMAIL_ADMIN_PASS` (Gmail). `FRONTEND_URL` is used in reset links.
- Server reads `process.env.PORT`, not `APP_PORT` (the `.env` defines `APP_PORT=3002`, which is unused; server defaults to 3000). Keep `frontend/.env` `VITE_API_URL` in sync with the actual backend port.
- `.env` files are committed with real credentials. Never print, log, or commit changes that leak them.

## Backend notes
- Sequelize models are instantiated per connection in `api/app.js`, `api/sync.js`, and `api/src/config/seed.js`. Adding a model means updating all three (or at least app + sync) since there is no central model registry.
- Schema changes use `npm run db:sync` (`sequelize.sync({ alter: true })`). There are no migrations.
- Controllers read models from `req.app.locals.models` and email via `req.app.locals.emailSender ?? sendEmail`; do not import models directly in controllers.
- Mounted routes: `/accounts`, `/auth`, `/menu`. `api/src/routes/role.route.js` is empty and not mounted; `role.controller.js` endpoints are unused.
- Accounts are created inactive (`isActive: false`); login is blocked until `PUT /accounts/:id/activate`.
- Login issues HS256 JWT (8h) with `roleId`, `accountId`, `sub`. `GET /menu` revalidates the account/role and returns `role.menu`.
- Passwords are hashed by the `Account` model `beforeCreate`/`beforeUpdate` hooks; pass plaintext, never hash manually. bcrypt limit is 72 bytes.
- Seeds are auto-loaded from `api/src/seeds/*.seed.js`, sorted by filename (reversed for `--undo`). Each exports a default `up(models)` function and named `down(models)`.
- `roles.seed.js` creates roles with `menu: []`. The root file `json ` is a menu template only; it is not auto-seeded, so the sidebar stays empty until `Role.menu` is populated in the DB.

## Frontend notes
- Routes live in `frontend/src/routes/index.jsx`; auth is guarded only by presence of `localStorage.token`.
- HTTP goes through `frontend/src/config/axios.config.js` (baseURL `import.meta.env.VITE_API_URL`, Bearer token interceptor).
- Sidebar items come from `GET /menu`, not local config. Expected shape: `{ name, icon, route, order, subModules: [...] | null }`. Adding a page requires both a React route and updated `Role.menu` data. Icon glyphs are a small hardcoded map in `Sidebar.jsx` with a first-letter fallback.
- UI copy, API error messages, and code comments are in Spanish; keep that convention.
