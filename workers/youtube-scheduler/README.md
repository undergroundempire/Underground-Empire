# YouTube Scheduler Worker (development scaffold)

This Worker is isolated under `feature/auto-posting-setup`. It is not deployed
and does not publish or process media.

## Current behavior

- `GET /health` returns a static scaffold status.
- Cron invokes a no-op scheduled handler every five minutes (UTC) if this
  configuration is later deployed.
- No Firebase records are read.
- No Google OAuth tokens are requested.
- No YouTube API calls are made.
- No secrets or credentials are present.

## Before any publishing implementation

1. Complete channel-owner OAuth authorization with the minimum required scope.
2. Store refresh tokens and Firebase server credentials only as Cloudflare
   Worker Secrets; never in Git, browser code, or chat.
3. Validate each due job, platform, media type, ownership, schedule, and status.
4. Add a durable lock/idempotency mechanism so retries cannot create duplicates.
5. Upload video media through YouTube Data API and set the requested schedule
   only while the video is private and has never been published.
6. Persist the returned video ID and processing outcome.
7. Test using a private test video, then review before enabling real publishing.

Cron Triggers execute in UTC. Convert Admin-entered Asia/Kolkata times to an
explicit ISO-8601 timestamp before saving a job.

Official references:
- https://developers.google.com/youtube/v3/docs/videos/insert
- https://developers.google.com/youtube/v3/docs/videos
- https://developers.cloudflare.com/workers/configuration/cron-triggers/
- https://developers.cloudflare.com/workers/configuration/secrets/
