import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import GoogleButton from "../auth/GoogleButton";
import { useMe } from "../auth/useMe";

type DemoReport = {
  meta: { message_count: number; days_span: number };
  sections: {
    calls: { initiated: Record<string, number> };
    contagious: unknown[];
  };
};

/** Small preview numbers taken from the static demo report. */
function useDemoStats() {
  return useQuery({
    queryKey: ["demo-report"],
    queryFn: async () => {
      const res = await fetch("/demo-report.json");
      if (!res.ok) throw new Error("demo report unavailable");
      const r = (await res.json()) as DemoReport;
      return {
        messages: r.meta.message_count,
        days: r.meta.days_span,
        calls: Object.values(r.sections.calls.initiated).reduce((a, b) => a + b, 0),
        words: r.sections.contagious.length,
      };
    },
    retry: false,
    staleTime: Infinity,
  });
}

const STEPS = [1, 2, 3, 4] as const;
const PRIVACY = ["deleted", "aggregates", "noAi", "delete"] as const;

export default function Landing() {
  const { t, i18n } = useTranslation();
  const me = useMe();
  const demo = useDemoStats();
  const nf = new Intl.NumberFormat(i18n.language);
  const { hash } = useLocation();

  // React Router does not scroll to hashes on its own.
  useEffect(() => {
    if (hash === "#howto") document.getElementById("howto")?.scrollIntoView?.();
  }, [hash]);

  const stats = demo.data
    ? ([
        ["messages", demo.data.messages],
        ["days", demo.data.days],
        ["calls", demo.data.calls],
        ["words", demo.data.words],
      ] as const)
    : null;

  return (
    <div className="landing">
      <section className="hero">
        <h1 className="hero-title">{t("landing.title")}</h1>
        <p className="hero-sub">{t("landing.subtitle")}</p>
        <div className="hero-actions">
          {me.data ? (
            <Link to="/upload" className="btn btn-primary">{t("landing.upload")}</Link>
          ) : (
            !me.isLoading && <GoogleButton />
          )}
          <Link to="/demo" className="btn">{t("landing.demo")}</Link>
        </div>
      </section>

      {stats && (
        <section className="stats" aria-label={t("landing.statsTitle")}>
          {stats.map(([key, value]) => (
            <div key={key} className="card stat" data-testid={`stat-${key}`}>
              <div className="big-number">{nf.format(value)}</div>
              <div className="muted">{t(`landing.stats.${key}`)}</div>
            </div>
          ))}
        </section>
      )}

      <section id="howto">
        <h2>{t("landing.howtoTitle")}</h2>
        <p className="muted">{t("landing.howtoIntro")}</p>
        <ol className="howto">
          {STEPS.map((n) => (
            <li key={n} className="card howto-step" data-testid={`howto-step-${n}`}>
              <img src={`/howto/${n}.svg`} alt={t(`landing.steps.${n}.alt`)} loading="lazy" />
              <h3><span className="step-n">{n}</span> {t(`landing.steps.${n}.title`)}</h3>
              <p className="muted">{t(`landing.steps.${n}.text`)}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="card privacy" data-testid="privacy">
        <h2>{t("landing.privacyTitle")}</h2>
        <ul>
          {PRIVACY.map((k) => (
            <li key={k}>{t(`landing.privacy.${k}`)}</li>
          ))}
        </ul>
        <p><Link to="/privacy">{t("privacy.more")}</Link></p>
      </section>
    </div>
  );
}
