import "@/index.css";
import { createRoot, hydrateRoot } from "react-dom/client";
import { createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { HelmetProvider } from "react-helmet-async";
import { routes } from "@/routes";

const container = document.getElementById("root");
if (container === null) {
  throw new Error("Root container #root not found.");
}

// createBrowserRouter picks up window.__staticRouterHydrationData, which the
// pre-rendered page carries (see src/entry-server.tsx).
const router = createBrowserRouter(routes);
const app = (
  <HelmetProvider>
    <RouterProvider router={router} />
  </HelmetProvider>
);

// Pre-rendered pages (scripts/prerender.ts) are hydrated; `npm run dev` serves
// an empty root and renders from scratch.
if (container.dataset.serverRendered === "true") {
  hydrateRoot(container, app);
} else {
  createRoot(container).render(app);
}
