import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { Report } from "../report/types";
import { exportImage } from "./exportImage";
import StoryCard, { type StoryKind } from "./StoryCard";
import "./story.css";

/** Renders a StoryCard off-screen on demand and exports it as a PNG. */
export function useStoryExport(report: Report): {
  exportStory: (kind: StoryKind, filename: string) => void;
  busy: boolean;
  host: ReactNode;
} {
  const [job, setJob] = useState<{ kind: StoryKind; filename: string } | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!job) return;
    let cancelled = false;
    (async () => {
      try {
        await document.fonts?.ready;
        await new Promise((r) => requestAnimationFrame(() => r(null)));
        if (!cancelled && ref.current) await exportImage(ref.current, job.filename);
      } catch (e) {
        console.error("story export failed", e);
      } finally {
        if (!cancelled) setJob(null);
      }
    })();
    return () => { cancelled = true; };
  }, [job]);

  const exportStory = useCallback((kind: StoryKind, filename: string) => {
    setJob((cur) => cur ?? { kind, filename });
  }, []);

  const host = job ? (
    <div className="story-host" aria-hidden>
      <StoryCard ref={ref} report={report} kind={job.kind} />
    </div>
  ) : null;
  return { exportStory, busy: job !== null, host };
}
