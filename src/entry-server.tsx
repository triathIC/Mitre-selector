import { renderToString } from "react-dom/server";
import {
  createStaticHandler,
  createStaticRouter,
  StaticRouterProvider,
} from "react-router";
import { HelmetProvider, type HelmetServerState } from "react-helmet-async";
import { routes } from "@/routes";

export interface RenderedPage {
  /** Markup of the app, to be placed inside #root. */
  appHtml: string;
  /** Tags collected from <Helmet>, to be placed in <head>. */
  headHtml: string;
}

/**
 * Renders one path to static markup. Called by scripts/prerender.ts for every
 * page; never runs in the browser.
 */
export async function render(path: string): Promise<RenderedPage> {
  const handler = createStaticHandler(routes);
  const context = await handler.query(new Request(`http://localhost${path}`));
  if (context instanceof Response) {
    throw new Error(`${path}: the router answered with a response (status ${String(context.status)}) instead of a page`);
  }
  if (context.statusCode !== 200 || context.errors !== null) {
    throw new Error(`${path}: the router reported status ${String(context.statusCode)}`);
  }

  const router = createStaticRouter(handler.dataRoutes, context);
  const helmetContext: { helmet?: HelmetServerState } = {};
  const appHtml = renderToString(
    <HelmetProvider context={helmetContext}>
      <StaticRouterProvider router={router} context={context} />
    </HelmetProvider>
  );

  const helmet = helmetContext.helmet;
  if (helmet === undefined) {
    throw new Error(`${path}: no head tags were collected`);
  }
  // Attributes for <html> and <body> have no place in the template. Fail
  // instead of dropping them, should a page ever set one.
  for (const [name, attributes] of [
    ["htmlAttributes", helmet.htmlAttributes],
    ["bodyAttributes", helmet.bodyAttributes],
  ] as const) {
    if (attributes.toString() !== "") {
      throw new Error(`${path}: <Helmet> sets ${name}, which the pre-render step does not write`);
    }
  }
  const headHtml = [
    helmet.title,
    helmet.base,
    helmet.meta,
    helmet.link,
    helmet.style,
    helmet.script,
    helmet.noscript,
  ]
    .map((tags) => tags.toString())
    .join("");
  return { appHtml, headHtml };
}
