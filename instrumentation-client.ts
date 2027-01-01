import * as Sentry from "@sentry/nextjs";
import { scrubSentryPayload } from "@/lib/sentry-redaction";

// Some bots replace window.Blob with something that can't be constructed, and
// the PostHog and UserProof scripts then throw "Blob is not a constructor" on
// page load (#151). Every browser that runs this app has a working Blob, so
// drop that error only when this page's Blob really can't be constructed.
function isBrokenBlobError(event: Sentry.ErrorEvent): boolean {
  if (!event.exception?.values?.some((e) => e.value?.includes("Blob is not a constructor"))) return false;
  try {
    new Blob([]);
    return false;
  } catch {
    return true;
  }
}

// Errors go to HoneyWarden, which accepts the Sentry SDK's protocol and keeps
// errors only. Tracing and session replay stay off: it would discard both.
Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  // No tracing, and no tally of dropped events: HoneyWarden keeps errors only,
  // and that tally was a request to it after every request served here.
  sendClientReports: false,

  // Setting this option to true will print useful information to the console while you're setting up Sentry.
  debug: false,

  // Redact share tokens from URLs in events and breadcrumbs.
  beforeSend: (event) => (isBrokenBlobError(event) ? null : scrubSentryPayload(event)),
  // Unused while tracing is off; kept so turning it back on can't leak tokens.
  beforeSendTransaction: scrubSentryPayload,
  beforeBreadcrumb: scrubSentryPayload,
});

// Navigation breadcrumbs for errors that follow a client-side route change.
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
