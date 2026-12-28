export function bracketForGasPrice(pricePhp: number): string;

export function extractLatestMimaropaPdfUrl(html: string): string | null;

export interface ParsedDoePpcPrices {
  period: string | null;
  ron91: {
    minPhp: number;
    maxPhp: number;
    commonPhp: number | null;
  };
  ron95: {
    minPhp: number;
    maxPhp: number;
    commonPhp: number | null;
  } | null;
  representativePricePhp: number;
  suggestedBracketId: string;
}

export function parsePuertoPrincesaFromDoePdfText(
  pdfText: string
): ParsedDoePpcPrices | null;
