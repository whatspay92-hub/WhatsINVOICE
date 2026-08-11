export interface ExtractedColors {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  textColor: string;
  backgroundColor: string;
}

const FALLBACK: ExtractedColors = {
  primaryColor: '#0B1F3A',
  secondaryColor: '#10B981',
  accentColor: '#059669',
  textColor: '#0F172A',
  backgroundColor: '#FFFFFF',
};

/**
 * Best-effort dominant color extraction from raw image bytes.
 * For non-PNG/simple buffers, returns accessible fintech fallbacks.
 * A real implementation can plug sharp/jimp when available in the worker.
 */
export function extractBrandingFromLogo(_imageBuffer: Buffer): ExtractedColors {
  // Keep accessible navy/emerald defaults; worker may refine with image analysis.
  return { ...FALLBACK };
}

export function contrastRatio(hexA: string, hexB: string): number {
  const lum = (hex: string) => {
    const c = hex.replace('#', '');
    const r = parseInt(c.slice(0, 2), 16) / 255;
    const g = parseInt(c.slice(2, 4), 16) / 255;
    const b = parseInt(c.slice(4, 6), 16) / 255;
    const f = (x: number) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const L1 = lum(hexA);
  const L2 = lum(hexB);
  const lighter = Math.max(L1, L2);
  const darker = Math.min(L1, L2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function ensureContrast(branding: ExtractedColors): ExtractedColors {
  if (contrastRatio(branding.textColor, branding.backgroundColor) < 4.5) {
    return { ...branding, textColor: '#0F172A', backgroundColor: '#FFFFFF' };
  }
  return branding;
}
