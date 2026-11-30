// Sentry setup for the browser. Next.js loads this file automatically before the
// app starts; it replaces the old sentry.client.config.ts, which newer Sentry
// versions no longer pick up.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: "https://da8d6b1f6469a6f30d2def5fe0934d76@o4508314038697984.ingest.us.sentry.io/4508314042957824",

  // Add optional integrations for additional features
  integrations: [
    Sentry.replayIntegration(),
  ],

  // Performance traces: every request while developing, one in ten in
  // production. It was 1 everywhere, which sends a trace for every single page
  // view and burns through the Sentry quota. Errors are still always reported.
  tracesSampleRate: process.env.NODE_ENV === "production" ? 0.1 : 1,

  // Define how likely Replay events are sampled.
  // This sets the sample rate to be 10%. You may want this to be 100% while
  // in development and sample at a lower rate in production
  replaysSessionSampleRate: 0.1,

  // Define how likely Replay events are sampled when an error occurs.
  replaysOnErrorSampleRate: 1.0,

  // Setting this option to true will print useful information to the console while you're setting up Sentry.
  debug: false,
});

// Lets Sentry time client-side navigations between pages.
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
