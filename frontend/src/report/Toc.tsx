import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { SECTION_IDS, SECTION_TITLE_KEY, type SectionId } from "./sectionIds";

function prefersReducedMotion(): boolean {
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Pure selection of the active section: the last section whose top has crossed `line` (px from the
 * viewport top); the first section when none has (top of the page) or none is mounted yet.
 */
export function pickActive(tops: ReadonlyArray<readonly [string, number | null]>, line: number, fallback: string): string {
  let active = fallback;
  for (const [id, top] of tops) {
    if (top === null) continue;
    if (top <= line) active = id; else break;
  }
  return active;
}

/**
 * Sticky pill bar with the active section highlighted (computed from scroll position). Must not have
 * an ancestor with overflow other than visible/clip, otherwise `position: sticky` stops working.
 */
export default function Toc({ ids = SECTION_IDS }: { ids?: readonly SectionId[] }) {
  const { t } = useTranslation();
  const [active, setActive] = useState<string>(ids[0]);
  const navRef = useRef<HTMLElement>(null);
  const lockUntil = useRef(0);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      if (Date.now() < lockUntil.current) return; // a click scroll is in progress
      const nav = navRef.current;
      const line = (nav ? nav.getBoundingClientRect().bottom : 0) + 24;
      const tops = ids.map((id) => {
        const el = document.getElementById(`sec-${id}`);
        return [id, el ? el.getBoundingClientRect().top : null] as const;
      });
      setActive(pickActive(tops, line, ids[0]));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [ids]);

  // Keep the active pill inside the horizontally scrollable bar (without scrolling the page).
  useEffect(() => {
    const nav = navRef.current;
    const pill = nav?.querySelector<HTMLElement>('a[aria-current="location"]');
    if (!nav || !pill) return;
    const left = Math.max(0, pill.offsetLeft - (nav.clientWidth - pill.offsetWidth) / 2);
    if (typeof nav.scrollTo === "function") nav.scrollTo({ left, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, [active]);

  function go(e: React.MouseEvent, id: string) {
    const target = document.getElementById(`sec-${id}`);
    if (!target) return;
    e.preventDefault();
    setActive(id);
    lockUntil.current = Date.now() + 900;
    target.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
  }

  return (
    <nav className="rp-toc" aria-label={t("report.toc")} ref={navRef}>
      {ids.map((id) => (
        <a
          key={id}
          href={`#sec-${id}`}
          aria-current={active === id ? "location" : undefined}
          onClick={(e) => go(e, id)}
        >
          {t(`report.sections.${SECTION_TITLE_KEY[id]}.title`)}
        </a>
      ))}
    </nav>
  );
}

/** Floating "back to top" button, shown after ~1.5 screens of scrolling. */
export function ToTop() {
  const { t } = useTranslation();
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > window.innerHeight * 1.5);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  if (!show) return null;
  return (
    <button
      type="button"
      className="rp-totop"
      aria-label={t("report.toTop")}
      title={t("report.toTop")}
      onClick={() => window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" })}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M12 19V5M5 12l7-7 7 7" />
      </svg>
    </button>
  );
}
