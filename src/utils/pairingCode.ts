const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Generates a unique 6-character uppercase Swamp Pairing Code (e.g. "CR8K4M").
 * Excludes visually ambiguous characters (0, O, 1, I).
 */
export function generatePairingCode(): string {
  let code = 'CR';
  for (let i = 0; i < 4; i++) {
    const idx = Math.floor(Math.random() * ALPHABET.length);
    code += ALPHABET[idx];
  }
  return code;
}

export function normalizePairingCode(input: string): string {
  return input.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6);
}
