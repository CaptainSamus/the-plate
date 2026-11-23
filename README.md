# The Plate

A personal food app that runs on the phone and the PC as an installable web app (PWA):

- **Today / Book**: calorie and macro log, written up like a magazine of the meals you eat.
- **Lean List**: restaurant menu items ranked by protein per calorie, plus "Cheap eats" (calories per dollar).
- **Clippings**: recipe ideas saved from Instagram/TikTok links, with AI import, "Tidy up" and cost per serving.
- **Bowls**: a bowl builder (base, protein, toppings, sauce) with macros and cost.
- **My Prices**: what groceries actually cost: receipt photos, a pasted Food Lion "Past Purchases" page, Kroger live prices.
- **Sandwich math** (in My Prices): cost per sandwich at Food Lion and/or Kroger, how many sandwiches the packs make,
  what goes bad first, and real labels (calories/protein) per exact product. Labels can be scanned from a photo.
- **Accounts**: Google sign-in; each account's data syncs between devices through Supabase.

Built with Vite + React + TypeScript. Serverless functions (in `api/`, code in `server/`) run on Vercel.

## Run it locally

```bash
npm install
cp .env.example .env.local   # then fill in the keys (see below)
npm run dev                  # http://localhost:5173
```

The dev server also serves the `/api/*` routes (see `vite.config.ts`), so AI import, receipts, labels and Kroger work locally.

## Keys (`.env.local`)

`.env.example` lists every setting. None are committed; keep real values only in `.env.local` and in Vercel.

| Setting | What it's for | Where to get it |
|---|---|---|
| `ANTHROPIC_API_KEY` | Recipe import, Tidy up, receipt and label reading | console.anthropic.com → API keys |
| `KROGER_CLIENT_ID`, `KROGER_CLIENT_SECRET` | Kroger store search and live prices/labels | developer.kroger.com → register an app (Production, `product.compact` scope) |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Google sign-in and sync | Supabase project → Project Settings → API (URL without `/rest/v1/`) |
| `ALLOWED_EMAILS` | Comma-separated Google accounts allowed to use the AI/Kroger routes | — |
| `IMPORT_PASSCODE` | Only used when accounts are off | — |

Leave the Supabase values empty and the app runs without accounts, keeping data on the device only.

## Supabase setup (once per project)

1. Run `supabase/schema.sql` in the Supabase SQL editor (creates `plate_items` with row-level security).
2. Authentication → Providers → Google: turn on, paste the Google OAuth client ID and secret.
3. Authentication → URL configuration: add your site URL(s) and `http://localhost:5173` as redirect URLs.
4. In Google Cloud, the OAuth client's authorized redirect URI is `https://<project>.supabase.co/auth/v1/callback`.

## Deploy (Vercel)

```bash
npx vercel link            # once, pick the project
npx vercel deploy --prod
```

Set the same keys as `.env.local` under the Vercel project's Environment Variables (Production).
After a deploy, an installed PWA picks up the new version on its next reload.

## Where things are

| Path | What |
|---|---|
| `src/screens/` | One file per screen (`Today`, `Book`, `Ideas`, `Menus`, `Bowls`, `Prices`, `SandwichMath`, `Settings`, `SignIn`) |
| `src/store.tsx` | All app data (IndexedDB per account) and the sync hookup |
| `src/lib/sync.ts` | Item-by-item sync with Supabase (last write wins, deletes sync too) |
| `src/lib/importer.ts` | Client calls to the `/api/*` routes |
| `src/lib/storeImport.ts` | Free parser for a pasted Food Lion product list |
| `src/lib/label.ts` | Nutrition label math (servings, units) |
| `src/data/` | Restaurant menus, bowl ingredients, sandwich starters |
| `server/` | Server code: recipe import, tidy, receipts, labels, Kroger, sign-in gate |
| `api/` | Vercel function entry points |
| `supabase/schema.sql` | Database table and security rules |

## Notes

- Food Lion has no public product API. Prices come from what you paste or import; labels come from the product
  page (copied by hand) or the in-app label scanner.
- Kroger data comes from the official Kroger Public API.
- AI calls cost a few cents each; the running total is in Settings.
