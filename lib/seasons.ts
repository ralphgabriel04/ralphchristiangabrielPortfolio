/** Seasonal themes. The calendar below is the only place to edit dates.
 *  An inline script (SEASON_SCRIPT) sets `data-season` on <html> before the first
 *  paint, so static pages pick the right season without a redeploy or a flash.
 *  Colours live in globals.css, hero motion in lib/season-canvas.ts. */

export type SeasonId = "noel" | "nouvel-an" | "saint-valentin" | "histoire-noire" | "anniversaire";

type Season = {
  id: SeasonId;
  /** Inclusive bounds as month * 100 + day, Montréal time. `from` > `to` wraps over New Year. */
  from: number;
  to: number;
  name: { fr: string; en: string };
  greeting: { fr: string; en: string };
};

/** First match wins: Valentine's week sits before Black History Month, which covers all of February. */
export const SEASONS: Season[] = [
  {
    id: "noel",
    from: 1201,
    to: 1230,
    name: { fr: "Noël", en: "Christmas" },
    greeting: { fr: "Joyeux Noël", en: "Merry Christmas" },
  },
  {
    id: "nouvel-an",
    from: 1231,
    to: 106,
    name: { fr: "Nouvel An", en: "New Year" },
    greeting: { fr: "Bonne année", en: "Happy New Year" },
  },
  {
    id: "saint-valentin",
    from: 208,
    to: 214,
    name: { fr: "Saint-Valentin", en: "Valentine's Day" },
    greeting: { fr: "Joyeuse Saint-Valentin", en: "Happy Valentine's Day" },
  },
  {
    id: "histoire-noire",
    from: 201,
    to: 229,
    name: { fr: "Histoire des Noirs", en: "Black History" },
    greeting: { fr: "Mois de l'histoire des Noirs", en: "Black History Month" },
  },
  {
    id: "anniversaire",
    from: 901,
    to: 930,
    name: { fr: "Anniversaire", en: "Birthday" },
    greeting: { fr: "Septembre, mon mois d'anniversaire", en: "September, my birthday month" },
  },
];

export const seasonById = (id: string | null | undefined) => SEASONS.find((s) => s.id === id);

/** localStorage: "off" when the visitor turned seasonal themes off. */
const OFF_KEY = "rg-season";
/** sessionStorage: season forced by `?saison=` or the terminal, for this tab only. */
const PREVIEW_KEY = "rg-season-preview";

/** `data-season` is what is displayed; `data-season-current` stays set when the visitor
 *  turned the theme off, so the footer can offer to turn it back on. */
export const SEASON_SCRIPT = `(function(){
var C=${JSON.stringify(SEASONS.map((s) => [s.id, s.from, s.to]))};
function known(id){return C.some(function(c){return c[0]===id})}
window.__rcgSeason=function(){
var h=document.documentElement,cur="",off=false,forced="";
try{
var o={};
new Intl.DateTimeFormat("en-CA",{timeZone:"America/Toronto",month:"numeric",day:"numeric"}).formatToParts(new Date()).forEach(function(p){o[p.type]=+p.value});
var md=o.month*100+o.day;
for(var i=0;i<C.length&&!cur;i++){var a=C[i][1],b=C[i][2];if(a<=b?md>=a&&md<=b:md>=a||md<=b)cur=C[i][0]}
}catch(e){}
try{
var q=new URLSearchParams(location.search).get("saison");
if(known(q))sessionStorage.setItem("${PREVIEW_KEY}",q);else if(q==="auto")sessionStorage.removeItem("${PREVIEW_KEY}");
forced=sessionStorage.getItem("${PREVIEW_KEY}")||"";
off=localStorage.getItem("${OFF_KEY}")==="off";
}catch(e){}
if(known(forced))cur=forced;
if(cur)h.setAttribute("data-season-current",cur);else h.removeAttribute("data-season-current");
if(cur&&!off)h.setAttribute("data-season",cur);else h.removeAttribute("data-season");
};
window.__rcgSeason();
})()`;

declare global {
  interface Window {
    __rcgSeason?: () => void;
  }
}

export const applySeason = () => window.__rcgSeason?.();

export function setSeasonEnabled(on: boolean) {
  try {
    if (on) localStorage.removeItem(OFF_KEY);
    else localStorage.setItem(OFF_KEY, "off");
  } catch {}
  applySeason();
}

/** Show a season regardless of the date (this tab only); null goes back to the calendar. */
export function previewSeason(id: SeasonId | null) {
  // A leftover `?saison=` would win over the new choice on the next call.
  const url = new URL(window.location.href);
  if (url.searchParams.has("saison")) {
    url.searchParams.delete("saison");
    window.history.replaceState(window.history.state, "", url);
  }
  try {
    if (id) {
      sessionStorage.setItem(PREVIEW_KEY, id);
      localStorage.removeItem(OFF_KEY);
    } else sessionStorage.removeItem(PREVIEW_KEY);
  } catch {}
  applySeason();
}

/** Calls back when the displayed season (or, with `theme`, light/dark) changes on <html>. */
export function observeSeason(cb: () => void, theme = false) {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-season", "data-season-current", ...(theme ? ["class"] : [])],
  });
  return () => mo.disconnect();
}
