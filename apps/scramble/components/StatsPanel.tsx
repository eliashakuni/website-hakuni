"use client";

import { useTranslations } from "next-intl";
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { foundLongWord, foundWordCount, totalScore } from "@/lib/game/rules";
import type { Game } from "@/lib/game/state";
import { buttonClass } from "./buttonClass";
import { panelClass } from "./panelClass";

interface StatsPanelProps {
  game: Game;
  onOpenMenu: () => void;
  /**
   * With this, the panel hides its menu button when there isn't room for it below the stats
   * and reports whether it fits, so the caller can show the button somewhere else.
   */
  onMenuFitChange?: (fits: boolean) => void;
  /** Timer or grade, shown between the score and the word count. */
  children: ReactNode;
}

export function StatsPanel({ game, onOpenMenu, onMenuFitChange, children }: StatsPanelProps) {
  const t = useTranslations("game");
  const tMenu = useTranslations("menu");
  const tResults = useTranslations("results");

  const panelRef = useRef<HTMLDivElement>(null);
  const statsRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [menuFits, setMenuFits] = useState(true);
  const measure = onMenuFitChange !== undefined;

  // The panel's height comes from the grid, not its content, so comparing the two doesn't
  // feed back into itself. A hidden button still has its computed height.
  useLayoutEffect(() => {
    const panel = panelRef.current;
    const stats = statsRef.current;
    const button = buttonRef.current;
    if (!measure || !panel || !stats || !button) return;
    const observer = new ResizeObserver(() => {
      const style = getComputedStyle(panel);
      const room =
        panel.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
      const needed =
        stats.offsetHeight + parseFloat(style.rowGap) + parseFloat(getComputedStyle(button).height);
      setMenuFits(needed <= room);
    });
    observer.observe(panel);
    observer.observe(stats);
    return () => observer.disconnect();
  }, [measure]);

  useEffect(() => onMenuFitChange?.(menuFits), [menuFits, onMenuFitChange]);

  return (
    <div
      ref={panelRef}
      // Scrolls rather than spilling out if even the stats alone don't fit.
      className={`area-stats flex flex-col items-center justify-center-safe gap-2 overflow-y-auto p-2 text-center [scrollbar-width:none] ${panelClass}`}
    >
      <div ref={statsRef} className="stats-lines flex flex-col items-center gap-1 text-sm sm:text-lg">
        <p>{t("points", { score: totalScore(game.guesses), max: game.maxPoints })}</p>
        {children}
        <p>{t("words", { found: foundWordCount(game.guesses), total: game.wordList.length })}</p>
        {game.longWord ? (
          foundLongWord(game.longWord, game.guesses) ? (
            <p className="long-word mt-1 px-3 py-0.5">{t("longWordFound")}</p>
          ) : (
            <p className="mt-1 text-ink-soft">
              {game.finished
                ? tResults("longWordMissed")
                : t("longWordSearching", { length: [...game.longWord].length })}
            </p>
          )
        ) : null}
      </div>
      <button
        ref={buttonRef}
        className={buttonClass(
          `${menuFits ? "flex" : "hidden"} size-12 shrink-0 items-center justify-center sm:size-16`,
        )}
        aria-label={tMenu("open")}
        onClick={onOpenMenu}
      >
        <MenuIcon className="size-6 sm:size-8" />
      </button>
    </div>
  );
}

export function MenuIcon({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 60 60" aria-hidden="true" className={`fill-current ${className}`}>
      <rect y="5" width="60" height="10" rx="4" />
      <rect y="25" width="60" height="10" rx="4" />
      <rect y="45" width="60" height="10" rx="4" />
    </svg>
  );
}
