import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";
import type { Version } from "../api/hooks";
import { api, ApiError } from "../api/client";
import ReportView from "../report/ReportView";
import type { Report } from "../report/types";
import SharePanel from "../share/SharePanel";

interface VersionResponse {
  status: "pending" | "processing" | "done" | "failed";
  stage?: string | null;
  error_code?: string | null;
  data?: Report | null;
  share?: Version["share"];
}

export default function ReportPage() {
  const { t } = useTranslation();
  const { versionId } = useParams();
  const { data, error, refetch } = useQuery({
    queryKey: ["version", versionId],
    queryFn: () => api<VersionResponse>(`/versions/${versionId}`),
    refetchInterval: (q) => {
      const s = q.state.data?.status;
      return s === "pending" || s === "processing" ? 2000 : false;
    },
  });
  if (error) {
    const code = error instanceof ApiError && error.status === 404 ? "not_ready" : "internal";
    return (
      <p>
        {t(`errors.${code}`)} <button className="btn" onClick={() => refetch()}>{t("common.retry")}</button>
      </p>
    );
  }
  if (!data) return <p>{t("common.loading")}</p>;
  if (data.status === "failed") return <p>{t(`errors.${data.error_code ?? "internal"}`)}</p>;
  if (data.status !== "done" || !data.data) return <p>{t("report.notReady")}</p>;
  return (
    <>
      <SharePanel key={`${versionId}-${data.share?.token ?? ""}`} version={{ id: versionId!, ...data } as Version} />
      <ReportView report={data.data} mode="owner" />
    </>
  );
}
