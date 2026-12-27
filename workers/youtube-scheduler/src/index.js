/**
 * Underground Empire — YouTube scheduler scaffold.
 *
 * SAFETY: This worker is intentionally non-publishing. It has no credentials,
 * does not read Firestore jobs, and cannot upload or publish media.
 */
import { handleYouTubeOAuthCallback } from "./oauth.js";

export default {
  async fetch(request) {
    const url = new URL(request.url);

    if (url.pathname === "/oauth/youtube/callback") {
      if (request.method !== "GET") {
        return new Response("Method not allowed", {
          status: 405,
          headers: { "Allow": "GET", "Cache-Control": "no-store" },
        });
      }
      return handleYouTubeOAuthCallback();
    }

    if (request.method !== "GET" || url.pathname !== "/health") {
      return new Response("Not found", { status: 404 });
    }

    return Response.json({
      service: "underground-empire-youtube-scheduler",
      status: "scaffold-only",
      publishingEnabled: false,
      oauthCallback: "placeholder-disabled",
    }, {
      headers: { "Cache-Control": "no-store" },
    });
  },

  async scheduled(controller, env, ctx) {
    // Deliberately do not read jobs or call external APIs in this scaffold.
    console.log("YouTube scheduler scaffold tick; no jobs processed.", {
      scheduledTime: controller.scheduledTime,
      cron: controller.cron,
      publishingEnabled: false,
    });
  },
};
