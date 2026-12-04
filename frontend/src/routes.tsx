import type { RouteObject } from "react-router-dom";
import Layout from "./components/Layout";
import Landing from "./pages/Landing";
import Demo from "./pages/Demo";
import Upload from "./pages/Upload";
import Processing from "./pages/Processing";
import Reports from "./pages/Reports";
import ReportPage from "./pages/ReportPage";
import PublicReport from "./pages/PublicReport";
import NotFound from "./pages/NotFound";

// Routes marked (*) get wrapped in RequireAuth in Task 2.
export const routes: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      { path: "/", element: <Landing /> },
      { path: "/demo", element: <Demo /> },
      { path: "/upload", element: <Upload /> }, // *
      { path: "/processing/:id", element: <Processing /> }, // *
      { path: "/reports", element: <Reports /> }, // *
      { path: "/reports/:versionId", element: <ReportPage /> }, // *
      { path: "/r/:token", element: <PublicReport /> },
      { path: "*", element: <NotFound /> },
    ],
  },
];
