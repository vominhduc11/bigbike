// Avoid starting the browser SDK and loading Replay in builds without a DSN.
const sentry = process.env.NEXT_PUBLIC_SENTRY_DSN
  ? import("./lib/observability/browser-sentry")
  : undefined;

export function onRouterTransitionStart(href: string, navigationType: string) {
  void sentry?.then(({ captureRouterTransitionStart }) =>
    captureRouterTransitionStart(href, navigationType),
  );
}
