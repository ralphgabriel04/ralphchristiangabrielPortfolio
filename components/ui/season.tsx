"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";
import { useLocale } from "next-intl";
import { applySeason, observeSeason, seasonById, setSeasonEnabled } from "@/lib/seasons";

const subscribe = (cb: () => void) => observeSeason(cb);
const readShown = () => document.documentElement.getAttribute("data-season");
const readCurrent = () => document.documentElement.getAttribute("data-season-current");
const none = () => null;

/** Season on display, and the one the calendar gives even when the visitor turned it off. */
function useSeason() {
  const shown = useSyncExternalStore(subscribe, readShown, none);
  const current = useSyncExternalStore(subscribe, readCurrent, none);
  return { shown: seasonById(shown), current: seasonById(current) };
}

/** Switching language remounts the layout and can drop the attributes set by the inline script. */
export function SeasonSync() {
  useLayoutEffect(() => {
    applySeason();
  }, []);
  return null;
}

/** Small pictogram on the corner of the RCG chip. Shape and visibility come from globals.css,
 *  so it is there at first paint and absent off season. */
export function SeasonMark() {
  return <span aria-hidden="true" className="rg-season-mark" />;
}

/** Greeting in the empty top padding of the hero (absolute: the layout does not move). */
export function SeasonGreeting() {
  const fr = useLocale() === "fr";
  const { shown } = useSeason();
  if (!shown) return null;
  return (
    <div className="absolute inset-x-0 top-4 z-[2] print:hidden md:top-6">
      <div className="mx-auto flex max-w-[var(--max-content)] items-center gap-2 px-[var(--page-pad)] font-mono text-[11px] text-muted-foreground">
        <span className="text-accent">{shown.greeting[fr ? "fr" : "en"]}</span>
        <span aria-hidden="true" className="text-border-strong">
          ·
        </span>
        <button
          type="button"
          onClick={() => setSeasonEnabled(false)}
          aria-label={fr ? "Désactiver le thème saisonnier" : "Turn off the seasonal theme"}
          className="inline-flex min-h-6 items-center underline decoration-border-strong underline-offset-4 transition-colors hover:text-foreground"
        >
          {fr ? "désactiver" : "turn off"}
        </button>
      </div>
    </div>
  );
}

/** Footer switch, on every page while a season is running. */
export function SeasonToggle() {
  const fr = useLocale() === "fr";
  const { shown, current } = useSeason();
  if (!current) return null;
  const name = current.name[fr ? "fr" : "en"];
  return (
    <button
      type="button"
      onClick={() => setSeasonEnabled(!shown)}
      aria-pressed={!!shown}
      className="inline-flex min-h-6 items-center gap-2 font-mono text-xs text-muted-foreground transition-colors hover:text-accent"
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 rounded-full ${shown ? "bg-accent" : "border border-muted-foreground"}`}
      />
      {fr ? `Thème saisonnier : ${name}` : `Seasonal theme: ${name}`}
    </button>
  );
}
