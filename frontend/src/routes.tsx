import type { RouteObject } from "react-router-dom";
import Layout from "./components/Layout";
import Landing from "./pages/Landing";
import Demo from "./pages/Demo";
import Upload from "./pages/Upload";
import Processing from "./pages/Processing";
import Reports from "./pages/Reports";
import ReportPage from "./pages/ReportPage";
import PublicReport from "./pages/PublicReport";
import RequireAuth from "./auth/RequireAuth";
import NotFound from "./pages/NotFound";

// Routes marked (*) are wrapped in RequireAuth.
export const routes: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      { path: "/", element: <Landing /> },
      { path: "/demo", element: <Demo /> },
      { path: "/upload", element: <RequireAuth><Upload /></RequireAuth> }, // *
      { path: "/processing/:id", element: <RequireAuth><Processing /></RequireAuth> }, // *
      { path: "/reports", element: <RequireAuth><Reports /></RequireAuth> }, // *
      { path: "/reports/:versionId", element: <RequireAuth><ReportPage /></RequireAuth> }, // *
      { path: "/r/:token", element: <PublicReport /> },
      { path: "*", element: <NotFound /> },
    ],
  },
];
