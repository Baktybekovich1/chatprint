import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { SECTION_IDS, SECTION_TITLE_KEY } from "./sectionIds";

function prefersReducedMotion(): boolean {
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Sticky pill bar with the active section highlighted (IntersectionObserver). Must not have an
 * ancestor with overflow other than visible/clip, otherwise `position: sticky` stops working.
 */
export default function Toc() {
  const { t } = useTranslation();
  const [active, setActive] = useState<string>(SECTION_IDS[0]);
  const navRef = useRef<HTMLElement>(null);
  const lockUntil = useRef(0);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const visible = new Set<string>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const id = e.target.id.replace(/^sec-/, "");
          if (e.isIntersecting) visible.add(id); else visible.delete(id);
        }
        if (Date.now() < lockUntil.current) return; // a click scroll is in progress
        const first = SECTION_IDS.find((id) => visible.has(id));
        if (first) setActive(first);
      },
      // A band just below the sticky bar: the section crossing it is the active one.
      { rootMargin: "-72px 0px -65% 0px" },
    );
    for (const id of SECTION_IDS) {
      const el = document.getElementById(`sec-${id}`);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, []);

  // Keep the active pill inside the horizontally scrollable bar (without scrolling the page).
  useEffect(() => {
    const nav = navRef.current;
    const pill = nav?.querySelector<HTMLElement>('a[aria-current="location"]');
    if (!nav || !pill) return;
    const left = pill.offsetLeft - (nav.clientWidth - pill.offsetWidth) / 2;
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
      {SECTION_IDS.map((id) => (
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
