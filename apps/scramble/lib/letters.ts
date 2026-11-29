import { lowerBound } from "./binarySearch";
import type { BoardSize } from "./boardSizes";
import type { Language } from "./languages";

export interface LetterTable {
  letters: string[];
  /** Ascending cumulative probabilities in [0, 1]. */
  cumulative: number[];
}

// Dynamic imports so only the table a board needs is loaded (see lib/dictionary.ts).
const letterLoaders: Record<Language, Record<BoardSize, () => Promise<{ default: LetterTable }>>> = {
  fi: {
    standard: () => import("./data/fi/standard/letters.json"),
    large: () => import("./data/fi/large/letters.json"),
    huge: () => import("./data/fi/huge/letters.json"),
  },
  sv: {
    standard: () => import("./data/sv/standard/letters.json"),
    large: () => import("./data/sv/large/letters.json"),
    huge: () => import("./data/sv/huge/letters.json"),
  },
  en: {
    standard: () => import("./data/en/standard/letters.json"),
    large: () => import("./data/en/large/letters.json"),
    huge: () => import("./data/en/huge/letters.json"),
  },
};

export async function loadLetterTable(lang: Language, size: BoardSize): Promise<LetterTable> {
  return (await letterLoaders[lang][size]()).default;
}

export function randomLetter({ letters, cumulative }: LetterTable): string {
  const index = lowerBound(cumulative, Math.random());
  return letters[Math.min(index, letters.length - 1)];
}
