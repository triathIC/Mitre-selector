import type { RouteObject } from "react-router";
import Layout from "@/App";
import ScenarioLibraryPage from "@/pages/ScenarioLibraryPage";
import ScenarioDetailPage from "@/pages/ScenarioDetailPage";
import MatrixPage from "@/pages/MatrixPage";
import { RouteError } from "@/components/RouteError";

/**
 * Which paths are pre-rendered is decided in scripts/prerender.ts: the two
 * fixed pages, one page per scenario and one per technique.
 */
export const routes: RouteObject[] = [
  {
    path: "/",
    Component: Layout,
    ErrorBoundary: RouteError,
    children: [
      { index: true, Component: ScenarioLibraryPage },
      { path: "scenario/:scenarioId", Component: ScenarioDetailPage },
      { path: "matrix", Component: MatrixPage },
      { path: "technique/:id", Component: MatrixPage },
    ],
  },
];
