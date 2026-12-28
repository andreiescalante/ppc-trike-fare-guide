# Contributing to PPC Trike Fare Guide

Thank you for helping Puerto Princesa City commuters and visitors avoid overcharging!

## Ways You Can Contribute

### 1. Add Local PPC Landmarks, Corridors, or TODAs (No heavy coding needed)
Edit `src/data/ppcTransitGraph.ts`:
- **`PPC_LANDMARKS`:** Add local places with accurate GPS coordinates (`lat`, `lng`), barangay, and everyday nicknames in `aliases` (e.g., `"kanto ng libis"`, `"junction 1"`).
- **`PPC_CORRIDORS`:** Add or refine multicab/jeepney routes, signboards, and stops.
- **`PPC_TODAS`:** Add TODA terminals and the interior areas they serve.

### 2. Keep Weekly DOE Fuel Prices Updated
Philippine pump prices adjust weekly every Tuesday (6:00 AM PHT), and DOE publishes weekly Region IV-B (MIMAROPA) liquid fuel PDFs at:
https://doe.gov.ph/data-and-prices/liquid-fuels/retail-pump-prices/south-luzon-pump-prices

To update the weekly range, edit `public/data/fuel-config.json` with the new Puerto Princesa City RON 91 range, common price, monitoring period, and active Ordinance No. 1185 bracket (`activeBracketId`).

### 3. Pull Request Checklist
1. Fork the repository and create a branch (`git checkout -b feat/add-barangay-landmarks`).
2. Run `npm test` and `npm run build` to ensure all tests and TypeScript checks pass.
3. Open a Pull Request describing the routes, landmarks, or improvements you added.
