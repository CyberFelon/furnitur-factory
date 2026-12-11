# Smart Style Furniture

Website for the Smart Style Furniture factory: a public client site and an admin panel.

The brand name lives in one place, `client/src/brand.js` (it is not translated).

## Stack

- **client/** — React + Vite + React Router
- **server/** — Node.js + Express (REST API under `/api`)
- **i18n** — English, Russian, Armenian (`en` / `ru` / `hy`) via i18next on the client and translation tables in the database
- **Database** — MariaDB 11 in Docker (`docker-compose.yml`), accessed with `mysql2`

npm workspaces are used, so one `npm install` at the root installs everything.

## Getting started

Requires Docker Desktop to be running.

```bash
npm install
cp server/.env.example server/.env   # first time only
npm run db:up      # start MariaDB in Docker
npm run db:setup   # create tables + sample data (safe to re-run)
npm run admin:create -- --email you@example.com --password "a-long-password" --name "Your Name"
npm run dev
```

- Client: http://localhost:5173
- API: http://localhost:5000/api/health
- Admin: http://localhost:5173/admin

In development, Vite proxies `/api` and `/uploads` to the Express server.

## Scripts (root)

| Script | Description |
| --- | --- |
| `npm run dev` | Run client and server together |
| `npm run dev:client` | Run only the client |
| `npm run dev:server` | Run only the server (auto-restarts on changes) |
| `npm run build` | Build the client for production |
| `npm start` | Start the server |
| `npm run db:up` | Start the MariaDB container (waits until healthy) |
| `npm run db:down` | Stop the container — **data is kept** in the `db_data` volume |
| `npm run db:destroy` | Stop the container **and delete all data** |
| `npm run db:migrate` | Apply new SQL migrations |
| `npm run db:seed` | Insert/update the sample catalog |
| `npm run db:setup` | `db:migrate` + `db:seed` |
| `npm run admin:create -- --email … --password …` | Create an admin, or reset an existing admin's password |

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/health` | Health check (includes database status) |
| GET | `/api/categories` | Rooms and furniture types, with product counts: `{ rooms, types }` |
| GET | `/api/categories/rooms` | List rooms (kitchen, office, guest room, …) |
| GET | `/api/categories/types` | List furniture types (beds, sofas, chairs, …) |
| GET | `/api/products?room=&type=` | List products (optional, combinable room / type filters) |

Product responses include `price` and `currency` in the visitor's currency, chosen with the `X-Currency` header (`USD`, `AMD`, `EUR`; `?currency=` also works). Default: USD.
| GET | `/api/products/:slug` | Product details |
| POST | `/api/inquiries` | Submit a contact / quote request |
| POST | `/api/auth/login` · `/api/auth/logout` · GET `/api/auth/me` | Admin session (httpOnly cookie) |

The public API only returns **published** products. Everything under `/api/admin` requires a signed-in admin:

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/admin/stats` | Counts for the dashboard |
| GET, POST | `/api/admin/projects` | List / create customer projects |
| GET, PUT, DELETE | `/api/admin/projects/:id` | Project with photos, items and notes / update / delete |
| POST | `/api/admin/projects/:id/photos` | Upload photos (multipart `images`, up to 10 × 15 MB) |
| GET | `/api/admin/projects/:id/photos/:photoId/file` | The photo file (admins only) |
| PUT, DELETE | `/api/admin/projects/:id/photos/:photoId` | Caption / delete |
| POST, PUT, DELETE | `/api/admin/projects/:id/items[/:itemId]` | Furniture pieces with dimensions (cm), quantity, color |
| POST, PUT, DELETE | `/api/admin/projects/:id/items/:itemId/details[/:detailId]` | Details of a piece (table top, legs…): material, preferred color, notes |
| GET, POST, DELETE | `/api/admin/projects/:id/items/:itemId/details/:detailId/photo` | The detail's reference picture (admins only; POST replaces it) |
| POST, PUT, DELETE | `/api/admin/projects/:id/notes[/:noteId]` | Requirements / issues (`kind`), with `isDone` |
| GET, POST | `/api/admin/projects/:id/plans` | Floor plans of a project (with drawings) / create |
| GET, PUT, PATCH, DELETE | `/api/admin/projects/:id/plans/:planId` | One plan / save (`{ name, data, version }`, 409 if someone saved in between) / rename / delete |
| GET, POST, PUT, DELETE | `/api/admin/colors[/:id]` | Color / finish catalog (a color used in a project can only be hidden) |
| GET, PUT | `/api/admin/exchange-rates` | Rates used to check prices; PUT `{ rates: { AMD, EUR } }` returns products now out of range |
| GET, POST | `/api/admin/rooms` · `/api/admin/types` | List (all translations) / create |
| PUT, DELETE | `/api/admin/rooms/:id` · `/api/admin/types/:id` | Update / delete (a type with products can't be deleted) |
| GET, POST | `/api/admin/products` | List all products (incl. hidden) / create |
| GET, PUT, DELETE | `/api/admin/products/:id` | Full product with translations and images / update / delete |
| POST | `/api/admin/products/:id/images` | Upload pictures (multipart field `images`, up to 10 × 5 MB, JPEG/PNG/WebP/AVIF) |
| PUT | `/api/admin/products/:id/images/order` | `{ imageIds: [...] }` — new order, first is the main picture |
| DELETE | `/api/admin/products/:id/images/:imageId` | Delete a picture (and its file) |

## Admin panel

Open http://localhost:5173/admin and sign in. Admins can:

- add, edit, hide/show and delete **products**: name, material and description in all three languages, price, furniture type, rooms and URL slug
- upload, reorder and delete **pictures** (the first one is the main picture on the site)
- add, edit, reorder and delete **rooms** and **furniture types** with names in all three languages

Admins are created from the command line with `npm run admin:create` (there is no sign-up page). Passwords are stored as bcrypt hashes; the session is a signed JWT in an httpOnly, SameSite=Strict cookie that lasts 7 days. Set `JWT_SECRET` in `server/.env` — the server refuses to start in production without it.

Uploaded pictures are stored in `server/uploads/products/` (git-ignored) and served at `/uploads/...`. Back this folder up together with the database.

## Customer projects

**Admin → Projects** keeps everything about one customer order in one place: client contacts and notes, a status (new → measuring → design → approved → production → installation → completed / cancelled), photos of the client's home, the furniture to build with width × height × depth and a color from the catalog — each piece with its **details** (table top, legs, fronts…), each with a preferred material, a color from the catalog, notes and an optional reference picture — the client's requirements and the issues found while planning (both as checklists).

**Photos of clients' homes are private.** They are stored in `server/private-uploads/projects/` (git-ignored, not under the public `/uploads/products` path) and served only through an admin-only API route. Back this folder up together with the database and `server/uploads/`.

**Admin → Color catalog** holds the colors and finishes offered for projects (code, swatch color, family, names in all three languages). The current entries are placeholders from `server/src/db/seed-data.js` and will be replaced with the real supplier catalog. Colors used in a project can't be deleted, only hidden from the picker.

Statuses, note kinds, color families and materials are listed in `server/src/projects.js` (mirrored in `client/src/components/admin/projectConfig.js`).

## Floor planner

Each project can have any number of **floor plans** (Admin → Projects → a project → *Floor plans*), opened in a full-screen 2D editor at `/admin/projects/:id/plans/:planId`. Everything is in centimetres.

- **Rooms** are drawn as their inner outline (*Rectangle room* B, or *Room outline* W clicking each corner); wall thickness is drawn outside, so measured interior sizes stay exact. Every wall length and the floor area are shown; any wall length can be typed exactly in the properties panel (the rest of the room stretches to follow), and corners can be added to make L-shapes and niches.
- **Precise drawing:** right-angle mode, grid snap (1/5/10/50 cm), snapping to existing corners, and typing a length + Enter while drawing (e.g. `350⏎`). Hold Alt to place freely.
- **Doors, windows, openings** snap onto walls; set width, distance from either corner, hinge side and swing.
- **Furniture & utilities library** (sofas, beds, tables, storage, kitchen units and appliances, bathroom fittings, sockets, switches, lights, radiators, water/gas/drain points, vents, columns) plus the **project's own furniture pieces** at their measured width × depth. Pieces dropped near a wall snap flush against it facing into the room; the selected piece shows its **clearances** to the surrounding walls. Pieces can be tinted with a color from the color catalog.
- **Dimension lines, text notes, layers**, undo/redo, keyboard shortcuts (listed in the editor), zoom/pan, **PNG/SVG export**.
- Saving uses optimistic locking: if another admin saved the same plan in the meantime, the save is rejected instead of overwriting their work.

Code: `client/src/components/planner/` — `planDoc.js` (document format and operations), `geometry.js`, `catalog.js` (all placeable types), `Symbols.jsx` (their drawings), `PlanDrawing.jsx` (renderer shared by editor, thumbnails and export), `PlanEditor.jsx` (interaction), `EditorPanels.jsx` (palette & properties). The planner and admin code are split into separate chunks, so public visitors never download them.

**Adding the kitchen / living-room planners later:** plans have a `kind` (`room` today). Add the kind to `PLAN_KINDS` in `server/src/projects.js`, mark it `available` in `client/src/components/planner/planners.js`, add its specific types to `catalog.js` (and symbols), and plug any extra tools into the editor — the document format, renderer and storage are shared.

## Currencies

Visitors switch between **USD, AMD and EUR** in the header (remembered in `localStorage`). Prices are **never converted** on the site: each product has its own price per currency, set by an admin, and visitors see exactly that price.

To keep the prices consistent, every AMD/EUR price, converted with the exchange rates, must be within **$10** of the product's USD price. Example: at 385 ֏ per $1, a $525 product may cost 198,275 – 205,975 ֏. The admin product editor shows the allowed range live and has a *Fill from USD price* button (rounded to 1,000 ֏ / 5 €). The server enforces the rule on save.

Admins set the rates on **Admin → Exchange rates**. Changing a rate never changes a price: products whose prices no longer fit are listed there and flagged in the product list, to be fixed by hand. The starting rates (385 ֏, 0.87 € per $1) are placeholders; set the real ones.

Currencies, the $10 tolerance and the rounding steps live in `server/src/currency.js`; the client list is `client/src/currency/currencies.js`.

## Design

The public site uses a dark, warm "gallery" theme (tokens on `.site` in `client/src/index.css`); the admin panel keeps the light theme from `:root`. Display type is Cormorant Garamond, body text Manrope, with Noto Serif/Sans Armenian filling in Armenian glyphs. Uppercase styling is switched off for Armenian, where capitals are hard to read.

The home page is built from sections in `client/src/components/home/` (hero, feature strip, room collections, product spotlight, materials, closing call to action). The spotlight shows up to four published products that have a picture.

Photos in `client/public/images/` and `server/src/db/seed-images/` are placeholders from [Unsplash](https://unsplash.com/license) (free to use). Replace them with your own photography: home/room/material photos by overwriting the files, product photos in the admin panel. Room photos are matched by slug in `client/src/data/roomImages.js`.

## Languages

The site is available in **English (`en`)**, **Russian (`ru`)** and **Armenian (`hy`)**. Users switch with the flag buttons in the header; the choice is remembered in `localStorage` (first visit uses the browser language). English is the fallback everywhere.

The client sends the current language in the `Accept-Language` header on every API call; the server resolves it into `req.locale` (`?lang=ru` also works, handy for testing).

**Every new feature must ship in all three languages:**

| What | Where |
| --- | --- |
| UI text (labels, buttons, headings) | Add the key to all of `client/src/locales/en.json`, `ru.json`, `hy.json` and use `t("key")` from `useTranslation()` |
| Plurals | `key_one` / `key_other` (+ `key_few` / `key_many` for Russian); call `t("key", { count })` |
| Prices / numbers | `formatPrice()` in `client/src/i18n/format.js`, never `toLocaleString()` |
| Data fetched from the API | Add `i18n.resolvedLanguage` to the `useEffect` deps so it refetches on switch |
| Messages the API returns | `server/src/i18n/index.js` → `t(req.locale, "key")` |
| Translatable DB content | Put text columns in a `<entity>_translations` table (`entity_id`, `locale`, text columns) and read it with `COALESCE(requested, en)` — see `models/productModel.js` |

To add a new language: add it to `client/src/i18n/languages.js`, `server/src/i18n/index.js`, a new `client/src/locales/<code>.json`, a flag in `client/src/components/Flag.jsx`, and translations in `server/src/db/seed-data.js`.

## Project structure

```
client/src/
  api/          API client (fetch wrapper, sends Accept-Language)
  i18n/         i18next setup, language list, formatting helpers
  locales/      UI translations: en.json, ru.json, hy.json
  components/   Reusable UI components; components/admin/ for admin-only ones
  context/      AuthContext (admin session, RequireAdmin guard)
  layouts/      ClientLayout (public site), AdminLayout (admin panel)
  pages/        Route pages; pages/admin/ for admin pages
server/src/
  routes/       Express routers
  controllers/  Request handlers
  models/       SQL queries (one file per entity)
  i18n/         Supported locales + API message translations
  middleware/   Locale detection, admin auth, image uploads, error handling
  utils/        HttpError (throw with a translation key)
  db/           Connection pool, migration runner, seed script
  db/migrations/  Numbered .sql files, applied in order
```

## Database

- Connect with any MySQL client (DBeaver, HeidiSQL, MySQL Workbench) on `localhost:3306`,
  user `furniture` / password `furniture`, database `furniture_factory`. Root password: `root`.
- Or from the terminal: `docker exec -it furniture-factory-db mariadb -ufurniture -pfurniture furniture_factory`
- **Changing the schema:** add a new file such as `server/src/db/migrations/002_add_orders.sql` and run
  `npm run db:migrate`. Applied migrations are tracked in the `schema_migrations` table — never edit one that has already run.

## Next steps

- Inquiries list in the admin panel (and turning an inquiry into a project)
- Real furniture color catalog (replace the placeholder colors)
- Kitchen and living-room planners on top of the floor planner
- Login rate limiting (brute-force protection)
- Orders pages
- Design consultation booking pages
- Image resizing/thumbnails on upload
