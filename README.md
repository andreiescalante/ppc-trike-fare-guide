<p align="center">
  <img src="./docs/ppc-trike-banner.svg" alt="ppc trike. — Puerto Princesa City Fare &amp; Route Guide" width="100%" />
</p>

<p align="center">
  <img src="./docs/ppc-trike-logo.svg" alt="ppc trike. logo" height="56" />
</p>

<p align="center">
  <strong>An independent, voluntary open-source community project by <a href="https://www.facebook.com/ca.escalante2003">Christopher Andrei Escalante</a></strong><br/>
  Helping Puerto Princesa City commuters, students, and visitors verify official tricycle fares and avoid driver overcharging.
</p>

<p align="center">
  <a href="https://ppc-trike-fare-guide.pages.dev"><strong>Live App (Cloudflare Pages)</strong></a> ·
  <a href="./CONTRIBUTING.md"><strong>Contribute Landmarks &amp; Routes</strong></a> ·
  <a href="./LICENSE"><strong>MIT License</strong></a>
</p>

---

## Features

- **Interactive PPC-Locked Map & Road Fare Calculator:** Pick or tap any **Pick-up (A)** and **Drop-off (B)** inside Puerto Princesa City’s main urban/suburban service area to calculate actual road distance (via free OpenStreetMap/OSRM routing with offline fallback) and official fares under **City Ordinance No. 1185**. Reverse-geocodes tapped map pins into readable street/place names with per-point **Replace** and **Delete** controls.
- **Fuel-Indexed Sliding Scale:** Supports all 6 official gasoline price brackets (`₱60–70/L` through `₱110–120/L`), 20% mandatory Student / Senior Citizen / PWD discounts, passenger counts, and Special / *Pakyaw* estimates.
- **Transparent DOE Region IV-B Fuel Monitor:** Displays the latest observed Puerto Princesa gasoline range from the **Department of Energy (DOE) OIMB Region IV-B (MIMAROPA)** weekly monitoring portal, with a clear disclaimer that Philippine pump prices adjust weekly every Tuesday (6:00 AM PHT) rather than daily.
- **Curated PPC Commute Guide (*Paano Pumunta?*):** Hallucination-free Taglish and English directions combining multicab/jeepney corridors, local *kanto* drop-off hubs (such as *Libis Gas Station / "Kanto ng Libis"*), and last-mile TODA tricycles.
- **Overcharging Protection (Section 3 of City Ordinance No. 1129):** Quick reference for prohibited overcharging acts, official fines (`₱1,000` / `₱2,000` / `₱5,000`), and a copyable Fare Report Slip with live overcharge calculation.
- **Offline-Ready PWA:** Built with Vite + React + TypeScript + Tailwind CSS + Leaflet + self-hosted Allo variable typography. Zero paid map APIs required.

## Quick Start

```bash
npm install
npm run dev
```

### Run Tests & Production Build

```bash
npm test
npm run build
```

## Deploying to Cloudflare Pages (Free)

The Cloudflare Pages project **`ppc-trike-fare-guide`** (`https://ppc-trike-fare-guide.pages.dev`) is pre-configured with SPA routing (`public/_redirects`) and a GitHub Actions auto-deploy workflow (`.github/workflows/deploy-cloudflare-pages.yml`).

### Option A — Automatic Deploy via GitHub Actions (Recommended)
1. In Cloudflare Dashboard → **My Profile → API Tokens → Create Token**, create a token with **Account → Cloudflare Pages → Edit** permission.
2. In GitHub → **Settings → Secrets and variables → Actions**, add:
   - `CLOUDFLARE_API_TOKEN` — your API token
   - `CLOUDFLARE_ACCOUNT_ID` — your Cloudflare Account ID
3. Push to `main` (or click **Actions → Deploy to Cloudflare Pages → Run workflow**). Every push and every Wednesday DOE fuel update will auto-deploy!

### Option B — Direct Local Deploy (One Command)
```bash
npm run build
npx wrangler pages deploy dist --project-name=ppc-trike-fare-guide
```

### Automated Weekly DOE Fuel Updates (GitHub Actions)
Every **Wednesday at 10:00 AM PHT**, `.github/workflows/weekly-fuel-check.yml` automatically:
1. Fetches the latest **DOE OIMB Region IV-B (MIMAROPA)** PDF from DOE’s South Luzon Pump Prices page.
2. Parses Puerto Princesa City’s RON 91 / RON 95 range and common price via `scripts/fetch-doe-fuel.mjs`.
3. Updates `public/data/fuel-config.json`, runs `npm test`, and auto-commits to `main`—which automatically triggers a fresh Cloudflare Pages deploy!

*(You can also trigger a manual sync anytime under **GitHub → Actions → Weekly PPC Fuel Price Sync → Run workflow**.)*

## Contributing (Locals & Developers Welcome!)

Want to help make commuting in Puerto Princesa fairer and easier? See [CONTRIBUTING.md](./CONTRIBUTING.md) for how to:
- Add missing **PPC landmarks, barangay nicknames (*kanto*), multicab/jeepney routes, or TODA terminals** in `src/data/ppcTransitGraph.ts`.
- Update the weekly DOE Region IV-B fuel monitoring config in `public/data/fuel-config.json`.
- Improve accessibility, Taglish translations, or offline PWA support.

## Credits & Disclaimer

- **Created by:** Christopher Andrei Escalante ([Facebook](https://www.facebook.com/ca.escalante2003))
- **Legal Reference:** Puerto Princesa City Ordinance No. 1185 (*The New Tricycle Fare Ordinance of Puerto Princesa City of 2021*) & Section 3 of City Ordinance No. 1129 (*Prohibition to Overcharging*).
- **Disclaimer:** This is an independent, voluntary community guide—not an official government portal. Always verify posted CTFRB fare matrices inside tricycles and agree on chartered/special (*pakyaw*) fares before boarding.

## License

MIT License — see [LICENSE](./LICENSE).
