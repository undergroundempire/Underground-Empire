/**
 * OAuth callback placeholder for Underground Empire.
 *
 * SECURITY: This endpoint intentionally does NOT exchange authorization codes,
 * read credentials, store tokens, or publish content. It is safe to register
 * only after the Worker has a stable production URL and the account owner has
 * approved the OAuth setup. Replace this placeholder only after implementing
 * one-time state validation (KV/Durable Object), exact redirect URI checks,
 * PKCE where supported, and encrypted token storage.
 */
export function handleYouTubeOAuthCallback() {
  return new Response(
    "YouTube sign-in callback is not enabled yet. No authorization code was processed.",
    {
      status: 503,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "Pragma": "no-cache",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
      },
    },
  );
}
