/**
 * Weekly DOE OIMB Region IV-B (MIMAROPA / Puerto Princesa City) Fuel PDF Parser.
 *
 * 1. Fetches DOE's South Luzon Pump Prices page (SSR HTML containing weekly PDF URLs).
 * 2. Finds the newest Region IV-B MIMAROPA PDF link.
 * 3. Downloads and extracts text via `unpdf`.
 * 4. Parses Puerto Princesa City's RON 91 & RON 95 range and common price.
 * 5. Updates `public/data/fuel-config.json` (and updates `activeBracketId` unless locked).
 *
 * Usage:
 *   npm run fetch:fuel
 *   node scripts/fetch-doe-fuel.mjs --dry-run
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { extractText } from 'unpdf';
import {
  extractLatestMimaropaPdfUrl,
  parsePuertoPrincesaFromDoePdfText,
} from './doeParser.mjs';

const CONFIG_PATH = path.resolve(process.cwd(), 'public/data/fuel-config.json');
const DOE_MONITOR_URL =
  'https://doe.gov.ph/data-and-prices/liquid-fuels/retail-pump-prices/south-luzon-pump-prices';
const DRY_RUN = process.argv.includes('--dry-run');

async function main() {
  const raw = await fs.readFile(CONFIG_PATH, 'utf8');
  const config = JSON.parse(raw);

  console.log(`Checking DOE South Luzon portal: ${DOE_MONITOR_URL}`);
  const pageRes = await fetch(DOE_MONITOR_URL, {
    headers: { 'User-Agent': 'PPC-Trike-Fare-Guide/1.0 (+https://github.com/andreiescalante/ppc-trike-fare-guide)' },
  });

  if (!pageRes.ok) {
    throw new Error(`DOE portal returned HTTP ${pageRes.status}`);
  }

  const html = await pageRes.text();
  const pdfUrl = extractLatestMimaropaPdfUrl(html);
  if (!pdfUrl) {
    throw new Error('Could not find any Region IV-B MIMAROPA PDF link on DOE South Luzon page.');
  }

  console.log(`Latest Region IV-B PDF found: ${pdfUrl}`);
  const pdfRes = await fetch(pdfUrl, {
    headers: { 'User-Agent': 'PPC-Trike-Fare-Guide/1.0' },
  });
  if (!pdfRes.ok) {
    throw new Error(`DOE PDF download failed with HTTP ${pdfRes.status}`);
  }

  const pdfBytes = new Uint8Array(await pdfRes.arrayBuffer());
  const { text } = await extractText(pdfBytes, { mergePages: true });
  const parsed = parsePuertoPrincesaFromDoePdfText(text);

  if (!parsed) {
    throw new Error('Could not parse Puerto Princesa RON 91 pricing from DOE Region IV-B PDF.');
  }

  console.log('Parsed Puerto Princesa DOE prices:', JSON.stringify(parsed, null, 2));

  const ron95Note = parsed.ron95?.commonPhp
    ? ` (RON 95 common: ₱${parsed.ron95.commonPhp.toFixed(2)})`
    : '';

  const nextConfig = {
    ...config,
    activeBracketId: config.overrideActive
      ? config.activeBracketId
      : parsed.suggestedBracketId,
    effectiveDate: new Date().toISOString().slice(0, 10),
    doeObserved: {
      ...config.doeObserved,
      city: 'Puerto Princesa City',
      region: 'Region IV-B (MIMAROPA)',
      period: parsed.period ?? config.doeObserved.period,
      gasolineMinPhp: parsed.ron91.minPhp,
      gasolineMaxPhp: parsed.ron91.maxPhp,
      commonPricePhp: parsed.ron91.commonPhp ?? parsed.representativePricePhp,
      product: `RON 91${ron95Note}`,
      sourceUrl: DOE_MONITOR_URL,
      pdfUrl,
      fetchedAt: new Date().toISOString(),
    },
  };

  // Detect whether meaningful fuel data actually changed (ignoring fetchedAt timestamp)
  const prevComparable = JSON.stringify({
    activeBracketId: config.activeBracketId,
    period: config.doeObserved?.period,
    min: config.doeObserved?.gasolineMinPhp,
    max: config.doeObserved?.gasolineMaxPhp,
    common: config.doeObserved?.commonPricePhp,
    pdfUrl: config.doeObserved?.pdfUrl,
  });
  const nextComparable = JSON.stringify({
    activeBracketId: nextConfig.activeBracketId,
    period: nextConfig.doeObserved.period,
    min: nextConfig.doeObserved.gasolineMinPhp,
    max: nextConfig.doeObserved.gasolineMaxPhp,
    common: nextConfig.doeObserved.commonPricePhp,
    pdfUrl: nextConfig.doeObserved.pdfUrl,
  });

  if (prevComparable === nextComparable) {
    console.log('No change in DOE Puerto Princesa fuel data; fuel-config.json is already up to date.');
    return;
  }

  if (DRY_RUN) {
    console.log('[--dry-run] Would write updated fuel-config.json:', JSON.stringify(nextConfig, null, 2));
    return;
  }

  await fs.writeFile(CONFIG_PATH, JSON.stringify(nextConfig, null, 2) + '\n', 'utf8');
  console.log(`Updated ${CONFIG_PATH} successfully.`);
}

main().catch((err) => {
  console.error('DOE fuel monitor failed:', err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
