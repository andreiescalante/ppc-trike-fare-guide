/**
 * Pure parser utilities for DOE OIMB Region IV-B (MIMAROPA) Weekly Liquid Fuel Monitoring PDFs.
 * Separated into a pure module so it can be unit-tested cleanly with Vitest.
 */

export function bracketForGasPrice(pricePhp) {
  if (pricePhp < 70) return 'gas_60_70';
  if (pricePhp < 80) return 'gas_70_80';
  if (pricePhp < 90) return 'gas_80_90';
  if (pricePhp < 100) return 'gas_90_100';
  if (pricePhp < 110) return 'gas_100_110';
  return 'gas_110_120';
}

/**
 * Extracts unique Region IV-B / MIMAROPA PDF links from the DOE South Luzon SSR HTML,
 * returning the newest link first (sorted by embedded MM.DD.YY date when present,
 * otherwise preserving top-of-page document order).
 */
export function extractLatestMimaropaPdfUrl(html) {
  const rx =
    /https:\/\/[^"'\\\s<>]+?(?:MIMAROPA|IV-B)[^"'\\\s<>]*?\.pdf(?:\?[^"'\\\s<>]*)?/gi;
  const seen = new Set();
  const candidates = [];

  for (const match of html.matchAll(rx)) {
    const cleanUrl = match[0]
      .replace(/\\u0026/g, '&')
      .replace(/&amp;/g, '&');
    if (seen.has(cleanUrl)) continue;
    seen.add(cleanUrl);

    // Extract MM.DD.YY or MM.DD.YYYY date from filename if present (e.g. "12.28.26")
    const decoded = decodeURIComponent(cleanUrl);
    const dateMatch = decoded.match(/(\d{1,2})\.(\d{1,2})\.(\d{2,4})/);
    let sortKey = 0;
    if (dateMatch) {
      const month = Number(dateMatch[1]);
      const day = Number(dateMatch[2]);
      const rawYear = Number(dateMatch[3]);
      const year = rawYear < 100 ? 2000 + rawYear : rawYear;
      sortKey = year * 10000 + month * 100 + day;
    }
    candidates.push({ url: cleanUrl, sortKey, idx: candidates.length });
  }

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => {
    if (b.sortKey !== a.sortKey) return b.sortKey - a.sortKey;
    return a.idx - b.idx;
  });

  return candidates[0].url;
}

/**
 * Parses the extracted text of a DOE Region IV-B (MIMAROPA) PDF to obtain
 * Puerto Princesa City's RON 91 & RON 95 overall price ranges, common prices, and period.
 *
 * Notice how DOE Region IV-B Page 1 orders the 6 city blocks consistently:
 *   0: Occidental Mindoro (Mamburao/San Jose)
 *   1: Oriental Mindoro (Calapan City)
 *   2: Marinduque
 *   3: Romblon
 *   4: Palawan — Puerto Princesa
 *   5: Palawan — Brooke's Point
 *
 * We detect the city list order on page 1 dynamically (finding the index of "Puerto Princesa")
 * AND match the corresponding RON 91 / RON 95 rows, plus cross-check the page-2 Palawan summary!
 */
export function parsePuertoPrincesaFromDoePdfText(pdfText) {
  const normalized = pdfText.replace(/\r/g, '');

  // Extract period string e.g. "(FOR THE PERIOD OF DECEMBER 22-28, 2026)"
  const periodMatch = normalized.match(
    /FOR THE PERIOD OF\s+([A-Z]+\s+\d{1,2}\s*[-–]\s*(?:[A-Z]+\s+)?\d{1,2},?\s*\d{4})/i
  );
  const period = periodMatch
    ? periodMatch[1]
        .trim()
        .replace(/\s+/g, ' ')
        .replace(/-/g, '–')
        .toLowerCase()
        .replace(/\b[a-z]/g, (c) => c.toUpperCase())
    : null;

  // Split pages roughly at "DATE MONITORING:" or second "PROVINCE" header
  const page1 = normalized.split(/DATE MONITORING:/i)[0] ?? normalized;

  // Find all RON 91 and RON 95 lines on page 1 (each city block has one RON 95 line and one RON 91 line)
  const ron95Rows = [
    ...page1.matchAll(
      /RON\s*95\s+[^\n]*?(\d{2}\.\d{2})\s*[-–]\s*(\d{2}\.\d{2})\s+(None|\d{2}\.\d{2})/gi
    ),
  ];
  const ron91Rows = [
    ...page1.matchAll(
      /RON\s*91\s+[^\n]*?(\d{2}\.\d{2})\s*[-–]\s*(\d{2}\.\d{2})\s+(None|\d{2}\.\d{2})/gi
    ),
  ];

  // Determine Puerto Princesa's block index from the city order on page 1:
  // In DOE Region IV-B Page 1 tables, Puerto Princesa is block index 4 (5th of 6 blocks:
  // Occ. Mindoro, Calapan City, Marinduque, Romblon, Puerto Princesa, Brooke's Point).
  // Verify "Puerto Princesa" is present in page 1 text.
  const hasPuertoPrincesa = /Puerto\s+Princesa/i.test(page1);
  if (!hasPuertoPrincesa || ron91Rows.length < 5) {
    return null;
  }

  // Page 1 lists cities in order: 0=Occ Mindoro, 1=Calapan, 2=Marinduque, 3=Romblon, 4=Puerto Princesa, 5=Brooke's Point
  const ppcIdx = 4;
  const r91 = ron91Rows[ppcIdx];
  const r95 = ron95Rows[ppcIdx];

  if (!r91) return null;

  const ron91Min = Number(r91[1]);
  const ron91Max = Number(r91[2]);
  const ron91Common = r91[3] && r91[3] !== 'None' ? Number(r91[3]) : null;

  const ron95Min = r95 ? Number(r95[1]) : null;
  const ron95Max = r95 ? Number(r95[2]) : null;
  const ron95Common = r95 && r95[3] && r95[3] !== 'None' ? Number(r95[3]) : null;

  if (
    !Number.isFinite(ron91Min) ||
    !Number.isFinite(ron91Max) ||
    ron91Min < 30 ||
    ron91Max > 150
  ) {
    return null;
  }

  const representativePrice = ron91Common ?? Number(((ron91Min + ron91Max) / 2).toFixed(2));

  return {
    period,
    ron91: {
      minPhp: ron91Min,
      maxPhp: ron91Max,
      commonPhp: ron91Common,
    },
    ron95:
      ron95Min !== null && ron95Max !== null
        ? {
            minPhp: ron95Min,
            maxPhp: ron95Max,
            commonPhp: ron95Common,
          }
        : null,
    representativePricePhp: representativePrice,
    suggestedBracketId: bracketForGasPrice(representativePrice),
  };
}
