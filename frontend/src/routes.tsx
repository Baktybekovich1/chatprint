import { lazy, Suspense } from "react";
import type { RouteObject } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Layout from "./components/Layout";
import Landing from "./pages/Landing";
import Upload from "./pages/Upload";
import Processing from "./pages/Processing";
import Reports from "./pages/Reports";
import RequireAuth from "./auth/RequireAuth";
import Privacy from "./pages/Privacy";
import NotFound from "./pages/NotFound";

// Report pages pull in echarts and html-to-image: load them on demand.
const Demo = lazy(() => import("./pages/Demo"));
const ReportPage = lazy(() => import("./pages/ReportPage"));
const PublicReport = lazy(() => import("./pages/PublicReport"));

function Fallback() {
  const { t } = useTranslation();
  return <div className="spinner" role="status" aria-label={t("common.loading")}>{t("common.loading")}</div>;
}
const lazyEl = (el: JSX.Element) => <Suspense fallback={<Fallback />}>{el}</Suspense>;

// Routes marked (*) are wrapped in RequireAuth.
export const routes: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      { path: "/", element: <Landing /> },
      { path: "/privacy", element: <Privacy /> },
      { path: "/demo", element: lazyEl(<Demo />) },
      { path: "/upload", element: <RequireAuth><Upload /></RequireAuth> }, // *
      { path: "/processing/:id", element: <RequireAuth><Processing /></RequireAuth> }, // *
      { path: "/reports", element: <RequireAuth><Reports /></RequireAuth> }, // *
      { path: "/reports/:versionId", element: <RequireAuth>{lazyEl(<ReportPage />)}</RequireAuth> }, // *
      { path: "/r/:token", element: lazyEl(<PublicReport />) },
      { path: "*", element: <NotFound /> },
    ],
  },
];
