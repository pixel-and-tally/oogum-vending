# Oogum Vending

Website and owner hub for Oogum Vending (Stephen and Nancy Turner, Belmont, NC).
Built by Pixel & Tally.

- **Public site**: the home page opens with the tagline and a photo of their machine (`public/machine-photo.jpg`, cropped from their flier; swap in real photos when the owners send them), then a big glass-door smart fridge whose shelves hold the main points as cards. Edit the cards in `cards` in `src/site.ts`.
- **Bring vending to my location** (`/host/`): request form for store managers, with an optional call time. Each request is saved for the hub and emailed to the owners.
- **Owner hub** (`/hub/`): login for the owners.
  - Prices: log bulk prices from Costco, Sam's Club, Walmart, Target, Amazon; it shows the cheapest store per unit. Items on the watch list (up to 20, any pack size: counts are read from listing titles and compared per unit; sales that beat every other price are listed) also get online prices from Google Shopping through SerpApi every Monday 6 AM Eastern (cron in `wrangler.jsonc`, handler in `src/worker.ts`) and when an owner presses Refresh. Online prices are labelled and kept beside logged ones, never over them (`src/lib/online-prices.ts`).
  - Shopping trip (on Prices): fewest store stops for the best prices; a store is skipped when it only saves `shoppingTrip.maxExtraPerStop` ($5) or less in total, and the page says what skipping it costs (`shoppingTrip` in `src/lib/prices.ts`).
  - Host requests: every form submission, moved through stages (New, Called, Visited, Signed, Not a fit) with notes.
  - Settings: the owners change their phone, email, where host requests are emailed, social links, call hours, bios, machine locations and their own password. Saved to KV and shown on the site within a minute (`src/lib/settings.ts`). A saved "Send host requests to" wins over `HOST_TO_EMAIL`; a changed password wins over that owner's `HUB_USERS` entry.
  - Edit website: the owners open the real page inside the hub, double-click words or a picture, and press Save. Originals live in `src/copy.ts`; saved edits (KV `copy`, last 10 versions in `copy-history`, pictures in `photo-<id>`) win until they press "Put back the original" (`src/lib/copy.ts`, editor in `src/lib/website-editor.ts`). To make new text editable, add it to `src/copy.ts` and show it with `<T k="..." />`. Never rename or reuse a key, or an `id` in `src/site.ts`: saved edits are stored under them. Layout, logo, form labels and links stay locked.
  - Machines: placeholder until we know the cooler platform and what data it can export.

## Placeholders still to fill

Everything waiting on the owners is marked `TODO` in `src/site.ts` and `src/pages/host/index.astro`:
domain, phone, email, what the machines stock, how checkout works on their model, host terms, call hours, their own words for "Who we are", and the machine platform.

## Run it

Node 22.

```sh
npm install
npm run dev        # http://localhost:4321
npm run verify     # type check, tests, build. Must pass before every commit.
```

Locally the hub stores data in `.data/` (git ignores it). On Cloudflare it uses Workers KV (the `HUB_STORE` binding), free; the first deploy creates it.

To sign in locally:

```sh
npm run hub:hash -- nancy 'some password'   # prints nancy:scrypt$...
HUB_USERS='nancy:scrypt$...' HUB_SECRET='any-long-random-string' npm run dev
```

## Cloudflare setup

Free plan. Workers & Pages > Create > Import a repository > `pixel-and-tally/oogum-vending`. Build command `npm run build`, deploy command `npx wrangler deploy`; `wrangler.jsonc` holds the rest.

Variables (Worker > Settings > Variables and Secrets, type Secret):

| Name | What |
| --- | --- |
| `HUB_USERS` | Owner logins, comma separated, each from `npm run hub:hash -- <name> <password>` |
| `HUB_SECRET` | Long random string that signs the login cookie (16+ characters). Changing it signs everyone out. |
| `RESEND_API_KEY` | Resend key for the host request emails |
| `HOST_TO_EMAIL` | Where host requests go. Comma separate for both owners. |
| `HOST_FROM_EMAIL` | Optional. Sender once their domain is verified in Resend. |
| `EDITS_TO_EMAIL` | Optional. Who gets the before-and-after email when an owner saves in Edit website. Default blake@pixelandtally.com. |
| `SERPAPI_KEY` | Optional. SerpApi key (free plan, about 100 searches a month) for the hub's online prices. Without it the watch list still works and the Refresh button is hidden. |

If the email variables are missing, host requests still save to the hub.

## What the hub can and can't automate

- **Store prices**: no store offers a small business a live local price feed. The hub reads store website prices from Google Shopping through SerpApi (a search API, free up to about 100 searches a month), one search per watched item. In-warehouse Costco and Sam's prices still need manual entry.
- **Machine stock and sales**: depends on the cooler platform. A weekly CSV export is enough for charts; a live connection needs an operator API.

## Rules

See `CLAUDE.md`.
