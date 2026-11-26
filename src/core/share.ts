// Share-text builder for daily runs (pure, no DOM).

export interface ShareInput {
  score: number;
  height: number;
  seed: string;
  date: string;
}

/** Build a compact shareable text for a run. */
export function buildShareText(input: ShareInput): string {
  const score = Math.max(0, Math.floor(input.score));
  const height = Math.max(0, Math.floor(input.height));
  return `Stackline ${input.date} — score ${score}, height ${height} 🧱 (${input.seed})`;
}
