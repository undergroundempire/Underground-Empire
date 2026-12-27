/**
 * Underground Empire — YouTube scheduler scaffold.
 *
 * SAFETY: This worker is intentionally non-publishing. It is not deployed,
 * has no credentials, and will not upload or publish media.
 * Do not enable publishing until OAuth, Firestore job validation,
 * idempotency, upload handling, and private-schedule tests are complete.
 */
export default {
  async fetch(request) {
    const url = new URL(request.url);

    if (request.method !== "GET" || url.pathname !== "/health") {
      return new Response("Not found", { status: 404 });
    }

    return Response.json({
      service: "underground-empire-youtube-scheduler",
      status: "scaffold-only",
      publishingEnabled: false,
    });
  },

  async scheduled(controller, env, ctx) {
    // Deliberately do not read jobs or call external APIs in this scaffold.
    // Publishing must remain disabled until the complete pipeline is reviewed.
    console.log("YouTube scheduler scaffold tick; no jobs processed.", {
      scheduledTime: controller.scheduledTime,
      cron: controller.cron,
      publishingEnabled: false,
    });
  },
};
