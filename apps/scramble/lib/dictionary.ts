import type { BoardSize } from "./boardSizes";
import type { Language } from "./languages";

export interface Dictionary {
  /** Sorted by UTF-16 code unit (plain `.sort()`), for binary search. */
  words: readonly string[];
  /** Dictionary-site lookup keys for the words whose key differs from the word itself. */
  slugs?: Readonly<Record<string, string>>;
}

type Load<T> = () => Promise<{ default: T }>;

// Dynamic imports, one per file, so the bundler splits each list into its own chunk and
// only the list a board needs is loaded, the first time it's needed. The word lists are
// large (about 2 MB each), and loading them all would slow every cold start.
const wordLoaders: Record<Language, Record<BoardSize, Load<string[]>>> = {
  fi: {
    standard: () => import("./data/fi/standard/words.json"),
    large: () => import("./data/fi/large/words.json"),
    huge: () => import("./data/fi/huge/words.json"),
  },
  sv: {
    standard: () => import("./data/sv/standard/words.json"),
    large: () => import("./data/sv/large/words.json"),
    huge: () => import("./data/sv/huge/words.json"),
  },
  en: {
    standard: () => import("./data/en/standard/words.json"),
    large: () => import("./data/en/large/words.json"),
    huge: () => import("./data/en/huge/words.json"),
  },
};

const slugLoaders: Partial<Record<Language, Load<Record<string, string>>>> = {
  en: () => import("./data/en/slugs.json"),
};

export async function loadDictionary(lang: Language, size: BoardSize): Promise<Dictionary> {
  const [words, slugs] = await Promise.all([
    wordLoaders[lang][size]().then((m) => m.default),
    slugLoaders[lang]?.().then((m) => m.default),
  ]);
  return { words, ...(slugs && { slugs }) };
}
