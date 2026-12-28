/**
 * Weekly DOE OIMB Region IV-B (MIMAROPA / Puerto Princesa City) fuel monitor helper.
 *
 * Fetches the DOE price monitoring portal to check for the latest Region IV-B
 * gasoline prices, while respecting `overrideActive` in public/data/fuel-config.json
 * so the official CTFRB active bracket is never overwritten unexpectedly.
 *
 * Usage: npm run fetch:fuel
 */
import fs from 'node:fs/promises';
import path from 'node:path';

const CONFIG_PATH = path.resolve(process.cwd(), 'public/data/fuel-config.json');
const DOE_MONITOR_URL =
  'https://doe.gov.ph/data-and-prices/liquid-fuels/retail-pump-prices/south-luzon-pump-prices';

function bracketForGasPrice(pricePhp) {
  if (pricePhp < 70) return 'gas_60_70';
  if (pricePhp < 80) return 'gas_70_80';
  if (pricePhp < 90) return 'gas_80_90';
  if (pricePhp < 100) return 'gas_90_100';
  if (pricePhp < 110) return 'gas_100_110';
  return 'gas_110_120';
}

async function main() {
  const raw = await fs.readFile(CONFIG_PATH, 'utf8');
  const config = JSON.parse(raw);

  try {
    const res = await fetch(DOE_MONITOR_URL, {
      headers: { 'User-Agent': 'PPC-Trike-Fare-Guide/1.0' },
    });
    if (!res.ok) {
      console.log(`DOE portal returned HTTP ${res.status}; keeping existing fuel-config.json.`);
      return;
    }

    const html = await res.text();
    // Look for a Region IV-B / MIMAROPA or Puerto Princesa price mention if present in HTML
    const priceMatch = html.match(/Puerto\s+Princesa[\s\S]{0,250}?(\d{2}\.\d{2})\s*[-–]\s*(\d{2}\.\d{2})/i);
    if (priceMatch) {
      const minPhp = Number(priceMatch[1]);
      const maxPhp = Number(priceMatch[2]);
      const midPhp = (minPhp + maxPhp) / 2;

      config.doeObserved = {
        ...config.doeObserved,
        gasolineMinPhp: minPhp,
        gasolineMaxPhp: maxPhp,
        fetchedAt: new Date().toISOString(),
      };

      if (!config.overrideActive) {
        config.activeBracketId = bracketForGasPrice(midPhp);
        config.effectiveDate = new Date().toISOString().slice(0, 10);
      }

      await fs.writeFile(CONFIG_PATH, JSON.stringify(config, null, 2) + '\n', 'utf8');
      console.log(`Updated DOE observed PPC gasoline range: ₱${minPhp}–₱${maxPhp}`);
    } else {
      console.log(
        'DOE portal uses weekly PDF attachments for Region IV-B; verify latest PDF manually or update fuel-config.json.'
      );
    }
  } catch (err) {
    console.warn('Could not reach DOE portal:', err instanceof Error ? err.message : err);
  }
}

main();
