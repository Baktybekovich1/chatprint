import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import GoogleButton from "../auth/GoogleButton";
import { useMe } from "../auth/useMe";
import { HOWTO_ART } from "./HowtoArt";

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
const WA_STEPS = [1, 2, 3, 4, 5] as const;
const PRIVACY = ["deleted", "aggregates", "noAi", "delete"] as const;

export default function Landing() {
  const { t, i18n } = useTranslation();
  const me = useMe();
  const demo = useDemoStats();
  const [source, setSource] = useState<"telegram" | "whatsapp">("telegram");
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
        <div>
          <h1 className="hero-title">{t("landing.title")}</h1>
          <p className="hero-sub">{t("landing.subtitle")}</p>
          <div className="hero-actions">
            {me.data ? (
              <Link to="/upload" className="btn btn-primary btn-lg">{t("landing.upload")}</Link>
            ) : (
              !me.isLoading && <GoogleButton />
            )}
            <Link to="/demo" className="btn btn-lg">{t("landing.demo")}</Link>
          </div>
        </div>
        <div className="hero-preview" aria-hidden="true">
          <div className="phone">
            <span className="badge badge-accent" style={{ alignSelf: "flex-start" }}>{t("landing.exampleBadge")}</span>
            <div className="phone-who">
              <span className="avatar a1">A</span>
              <span className="avatar a2">B</span>
              <span className="muted">&amp;</span>
            </div>
            <div className="phone-big">{nf.format(demo.data?.messages ?? 3519)}</div>
            <div className="phone-split"><i /><i /></div>
            <div className="phone-nums"><span className="n1">54%</span><span className="n2">46%</span></div>
            <div className="phone-bars">
              {[30, 44, 70, 38, 56, 90, 48, 62, 34, 76].map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}
            </div>
          </div>
        </div>
      </section>

      {stats && (
        <section className="stats" aria-label={t("landing.statsTitle")}>
          <span className="badge badge-accent stats-badge">{t("landing.exampleBadge")}</span>
          {stats.map(([key, value]) => (
            <div key={key} className="card stat" data-testid={`stat-${key}`}>
              <div className="big-number">{nf.format(value)}</div>
              <div className="muted">{t(`landing.stats.${key}`)}</div>
            </div>
          ))}
        </section>
      )}

      <section id="howto">
        <div className="section-head">
          <h2>{t("landing.howtoTitle")}</h2>
          <p className="muted">{t("landing.howtoIntro")}</p>
        </div>
        <div className="howto-tabs" role="tablist">
          {(["telegram", "whatsapp"] as const).map((k) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={source === k}
              className={`howto-tab${source === k ? " active" : ""}`}
              onClick={() => setSource(k)}
            >
              {k === "telegram" ? "Telegram" : "WhatsApp"}
            </button>
          ))}
        </div>
        {source === "whatsapp" ? (
          <div role="tabpanel">
            <ol className="howto howto-wa">
              {WA_STEPS.map((n) => (
                <li key={n} className="card howto-step" data-testid={`howto-wa-step-${n}`}>
                  <div className="howto-body">
                    <h3><span className="step-n" aria-hidden="true">{n}</span> {t(`landing.waSteps.${n}.title`)}</h3>
                    <p className="muted">{t(`landing.waSteps.${n}.text`)}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="muted howto-note">{t("landing.waNote")}</p>
          </div>
        ) : (
        <ol className="howto" role="tabpanel">
          {STEPS.map((n) => {
            const Art = HOWTO_ART[n];
            return (
              <li key={n} className="card howto-step" data-testid={`howto-step-${n}`}>
                <Art label={t(`landing.steps.${n}.alt`)} />
                <div className="howto-body">
                  <h3><span className="step-n" aria-hidden="true">{n}</span> {t(`landing.steps.${n}.title`)}</h3>
                  <p className="muted">{t(`landing.steps.${n}.text`)}</p>
                </div>
              </li>
            );
          })}
        </ol>
        )}
      </section>

      <section className="card privacy" data-testid="privacy">
        <div className="privacy-head">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="4" y="10.5" width="16" height="10" rx="3" /><path d="M8 10.5V8a4 4 0 018 0v2.5" /><path d="M12 15v2" />
          </svg>
          <h2>{t("landing.privacyTitle")}</h2>
        </div>
        <ul>
          {PRIVACY.map((k) => (
            <li key={k}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
              <span>{t(`landing.privacy.${k}`)}</span>
            </li>
          ))}
        </ul>
        <p><Link to="/privacy">{t("privacy.more")}</Link></p>
      </section>
    </div>
  );
}
