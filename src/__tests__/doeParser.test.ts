import { describe, expect, it } from 'vitest';
import {
  bracketForGasPrice,
  extractLatestMimaropaPdfUrl,
  parsePuertoPrincesaFromDoePdfText,
} from '../../scripts/doeParser.mjs';

const SAMPLE_DOE_PDF_TEXT = `
Republic of the Philippines
DEPARTMENT OF ENERGY
Oil Industry Management Bureau
PRICE MONITORING OF LIQUID FUELS
REGION IV-B
(FOR THE PERIOD OF DECEMBER 22-28, 2026)
RON 95 76.50 79.50 74.85 - 79.50 None
RON 91 75.50 78.50 73.85 - 78.50 None
RON 95 73.50 75.00 72.90 - 75.00 None
RON 91 72.50 74.00 71.45 - 74.00 73.50
RON 95 74.50 74.50 74.50 - 74.50 None
RON 91 73.50 79.90 73.50 - 79.90 None
RON 95 81.15 82.00 81.15 - 82.00 82.00
RON 91 80.15 81.50 80.15 - 81.50 81.50
RON 95 72.50 77.90 69.90 - 77.90 72.50
RON 91 71.50 75.91 67.90 - 75.91 71.50
RON 95 77.72 77.72 77.72 - 77.72 77.72
RON 91 75.39 75.39 75.39 - 75.39 75.39
Occidental Mindoro Calapan City Marinduque Romblon Puerto Princesa Brooke's Point Palawan
DATE MONITORING: DECEMBER 22-23, 2026
`;

describe('DOE Region IV-B Weekly Fuel PDF Parser', () => {
  it('picks the newest Region IV-B MIMAROPA PDF link by date', () => {
    const html = `
      <a href="https://d24qbtp4vooyzi.cloudfront.net/api/media/file/Region%20IV-B%20MIMAROPA%2012.15.26.pdf?prefix=dev%2Fmedia">Older</a>
      <a href="https://d24qbtp4vooyzi.cloudfront.net/api/media/file/Region%20IV-B%20MIMAROPA%2012.28.26.pdf?prefix=dev%2Fmedia">Latest</a>
      <a href="https://d24qbtp4vooyzi.cloudfront.net/api/media/file/Region%20IV-B%20MIMAROPA%2012.21.26.pdf?prefix=dev%2Fmedia">Mid</a>
    `;
    const latest = extractLatestMimaropaPdfUrl(html);
    expect(latest).toContain('12.28.26.pdf');
  });

  it('extracts Puerto Princesa RON 91 & RON 95 range, common price, and period', () => {
    const parsed = parsePuertoPrincesaFromDoePdfText(SAMPLE_DOE_PDF_TEXT);
    expect(parsed).not.toBeNull();
    expect(parsed?.period).toBe('December 22–28, 2026');
    expect(parsed?.ron91).toEqual({ minPhp: 67.9, maxPhp: 75.91, commonPhp: 71.5 });
    expect(parsed?.ron95).toEqual({ minPhp: 69.9, maxPhp: 77.9, commonPhp: 72.5 });
    expect(parsed?.suggestedBracketId).toBe('gas_70_80');
  });

  it('maps gasoline prices to the exact Ordinance No. 1185 bracket', () => {
    expect(bracketForGasPrice(65.5)).toBe('gas_60_70');
    expect(bracketForGasPrice(71.5)).toBe('gas_70_80');
    expect(bracketForGasPrice(84.0)).toBe('gas_80_90');
    expect(bracketForGasPrice(112.0)).toBe('gas_110_120');
  });
});
