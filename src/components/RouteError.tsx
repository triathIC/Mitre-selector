import { isRouteErrorResponse, useRouteError } from "react-router";

/**
 * Shown by the root route when no route matches a client-side navigation or a
 * page throws while rendering. Without it React Router shows its own fallback,
 * which carries a hint addressed to developers. The link is a plain anchor on
 * purpose: after an error the page is loaded afresh.
 */
export function RouteError() {
  const error = useRouteError();
  const notFound = isRouteErrorResponse(error) && error.status === 404;

  return (
    <div className="flex min-h-screen flex-col bg-surface text-gray-200">
      <main className="mx-auto w-full max-w-3xl px-4 py-16 text-center md:px-6">
        <h1 className="font-display text-2xl font-semibold text-scn-text">
          {notFound ? "Page not found" : "Something went wrong"}
        </h1>
        <p className="mt-3 text-sm text-scn-dim">
          {notFound
            ? "The page you requested does not exist."
            : "This page could not be displayed. Reloading usually helps."}
        </p>
        <a
          href="/"
          className="mt-6 inline-block rounded border border-scn-border bg-scn-bg-2 px-3 py-1.5 text-sm text-scn-text hover:bg-scn-bg-3"
        >
          ← Back to scenarios
        </a>
      </main>
    </div>
  );
}
