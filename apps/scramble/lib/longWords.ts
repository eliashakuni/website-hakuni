import type { BoardSize } from "./boardSizes";
import type { Language } from "./languages";

// The longest words that fit on each board size, for the long-word mode. Dynamic imports
// so only the list a board needs is loaded (see lib/dictionary.ts).
const longWordLoaders: Record<Language, Record<BoardSize, () => Promise<{ default: string[] }>>> = {
  fi: {
    standard: () => import("./data/fi/standard/longest-words.json"),
    large: () => import("./data/fi/large/longest-words.json"),
    huge: () => import("./data/fi/huge/longest-words.json"),
  },
  sv: {
    standard: () => import("./data/sv/standard/longest-words.json"),
    large: () => import("./data/sv/large/longest-words.json"),
    huge: () => import("./data/sv/huge/longest-words.json"),
  },
  en: {
    standard: () => import("./data/en/standard/longest-words.json"),
    large: () => import("./data/en/large/longest-words.json"),
    huge: () => import("./data/en/huge/longest-words.json"),
  },
};

export async function randomLongWord(lang: Language, size: BoardSize): Promise<string> {
  const words = (await longWordLoaders[lang][size]()).default;
  return words[Math.floor(Math.random() * words.length)];
}
