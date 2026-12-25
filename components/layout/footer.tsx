import { useTranslations, useLocale } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Mail, Calendar } from "lucide-react";
import { GitHubIcon, LinkedInIcon } from "@/components/ui/icons";
import { TerminalTrigger } from "@/components/ui/terminal-trigger";
import { SysClock } from "@/components/ui/sys-clock";
import { SeasonMark, SeasonToggle } from "@/components/ui/season";

export function Footer() {
  const locale = useLocale();
  const t = useTranslations("footer");
  const tA = useTranslations("a11y");

  return (
    <footer className="border-t border-border-color py-12 text-[13px] text-muted-foreground print:hidden">
      <div className="mx-auto max-w-[var(--max-content)] px-[var(--page-pad)]">
        <div className="grid gap-8 sm:grid-cols-3">
          {/* Branding */}
          <div className="flex flex-col gap-3">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="relative inline-flex h-7 min-w-9 items-center justify-center rounded-[6px] border border-border-strong px-1.5 font-mono text-[11px] font-medium tracking-[-0.04em] text-foreground">RCG<SeasonMark /></span>
              <span className="font-mono text-[13px] text-muted-foreground">rcgabriel<span className="text-foreground">.dev</span></span>
            </Link>
            <span className="max-w-[34ch] text-balance font-mono text-xs">{t("location")}</span>
          </div>

          {/* Navigation */}
          <nav aria-label={tA("footerNav")} className="flex flex-col gap-2">
            <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1">{t("navTitle")}</span>
            <Link href="/projects" className="text-muted-foreground hover:text-foreground transition-colors">
              {locale === "fr" ? "Projets" : "Projects"}
            </Link>
            <Link href="/demos" className="text-muted-foreground hover:text-foreground transition-colors">
              {locale === "fr" ? "Démos" : "Demos"}
            </Link>
            <Link href="/about" className="text-muted-foreground hover:text-foreground transition-colors">
              {locale === "fr" ? "À propos" : "About"}
            </Link>
            <Link href="/photos" className="text-muted-foreground hover:text-foreground transition-colors">
              Photos
            </Link>
            <Link href="/experience" className="text-muted-foreground hover:text-foreground transition-colors">
              {locale === "fr" ? "Expérience" : "Experience"}
            </Link>
            <Link href="/temoignages" className="text-muted-foreground hover:text-foreground transition-colors">
              {locale === "fr" ? "Témoignages" : "Testimonials"}
            </Link>
            <Link href="/contact" className="text-muted-foreground hover:text-foreground transition-colors">
              Contact
            </Link>
          </nav>

          {/* Links */}
          <nav aria-label={locale === "fr" ? "Liens externes" : "External links"} className="flex flex-col gap-2">
            <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1">{t("linksTitle")}</span>
            <a href="https://github.com/ralphgabriel04" className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors" target="_blank" rel="noreferrer">
              <GitHubIcon size={14} /> GitHub
            </a>
            <a href="https://linkedin.com/in/ralph-christian-gabriel-45092021b" className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors" target="_blank" rel="noreferrer">
              <LinkedInIcon size={14} /> LinkedIn
            </a>
            <a href="mailto:ralph.c.gabriel@proton.me" className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
              <Mail size={14} /> {t("email")}
            </a>
            <a href="https://cal.com/ralphchristiangabriel/15min" className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors" target="_blank" rel="noreferrer">
              <Calendar size={14} /> Cal.com
            </a>
          </nav>
        </div>

        <hr className="h-px border-0 bg-border-color mt-8 mb-4" />
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <SysClock />
          <SeasonToggle />
          <span className="font-mono text-xs">&copy; 2026 Ralph Christian Gabriel</span>
          <TerminalTrigger
            ariaLabel={locale === "fr" ? "Ouvrir le terminal" : "Open the terminal"}
            className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground transition-colors hover:text-accent"
          >
            <span style={{ color: "var(--accent)" }}>&gt;_</span> terminal
            <span className="opacity-60">⌘K</span>
          </TerminalTrigger>
          <span className="font-mono text-xs text-muted-foreground">
            {t("built")} ·{" "}
            <a
              href="https://github.com/ralphgabriel04/ralphchristiangabrielPortfolio"
              target="_blank"
              rel="noreferrer"
              className="hover:text-foreground transition-colors"
            >
              {t("source")}
            </a>
          </span>
        </div>
      </div>
    </footer>
  );
}
