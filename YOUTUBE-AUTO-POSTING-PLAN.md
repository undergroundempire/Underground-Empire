# YouTube scheduled publishing — development plan

This document applies only to the isolated branch `feature/auto-posting-setup`.
It does not change the live site, the `main` branch, or the backup branch.

## Current status

- The Admin can save planned platform dates and times.
- Its current Publish action only marks a Firestore media record as published for the website.
- No YouTube API upload, OAuth connection, or scheduled publishing backend exists yet.
- Spotify is out of scope. This phase is YouTube only.

## Intended flow

1. Admin selects a video or Short, adds title/description/tags, and chooses a date and time in Asia/Kolkata.
2. The media record is saved as a YouTube publishing job with an explicit pending status.
3. A separate Cloudflare Worker runs on a Cron Trigger, finds due jobs, and processes them with an idempotency/lock check.
4. The Worker fetches the media from the existing Cloudinary URL and uploads it using YouTube Data API v3.
5. The upload is created as private with `status.publishAt` set to the requested ISO-8601 time. YouTube requires a private, never-before-published video for this scheduled-publish field.
6. The Worker stores the returned YouTube video ID and job outcome in Firestore. Failures are recorded without silently marking the job successful.

## YouTube requirements

- Enable YouTube Data API v3 in a Google Cloud project.
- Use OAuth 2.0 authorization for the channel owner. Uploading requires the `youtube.upload` scope; an API key alone cannot upload.
- Request offline access and securely store the refresh token on the server so scheduled jobs can run when the channel owner is not present.
- Never put OAuth client secrets, refresh tokens, or service-account private keys in browser JavaScript, Git, or chat.
- Use YouTube's `videos.insert` upload endpoint and check processing status after upload.
- The API's `status.publishAt` must be paired with `status.privacyStatus = private`.

## Cloudflare design

- Use a separate Cloudflare Worker for the scheduled job runner; do not attach cron logic to the static Pages site.
- Cron Triggers run in UTC. Convert the Admin's Asia/Kolkata date/time to UTC before storing/scheduling.
- Store sensitive OAuth credentials as Cloudflare Worker Secrets, never as plain `vars`.
- Keep the Worker disabled/un-deployed until secrets, database access, authorization, and test behavior are reviewed.
- Add job locking, retry limits, duplicate prevention, and clear status logging before enabling real publishing.

## Media rules

- YouTube accepts video uploads. An MP3 by itself is audio, not a YouTube video upload; it would need a user-provided video/visual asset or a separately approved audio-to-video workflow.
- Shorts are uploaded through the same video upload API; YouTube determines Shorts treatment from the resulting video and platform rules.
- Test with a private/unlisted test asset and an authorized channel before enabling any public scheduled release.

## Required secret names (names only; values must never be committed)

- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `YOUTUBE_REFRESH_TOKEN`
- `FIREBASE_SERVICE_ACCOUNT_JSON` (only if the Worker uses service-account access to Firestore)

## Official references

- YouTube upload method: https://developers.google.com/youtube/v3/docs/videos/insert
- YouTube video resource and scheduled publishing: https://developers.google.com/youtube/v3/docs/videos
- YouTube upload guide: https://developers.google.com/youtube/v3/guides/uploading_a_video
- YouTube authorization: https://developers.google.com/youtube/v3/guides/authentication
- Google OAuth web-server flow: https://developers.google.com/identity/protocols/oauth2/web-server
- Cloudflare Cron Triggers: https://developers.cloudflare.com/workers/configuration/cron-triggers/
- Cloudflare Worker Secrets: https://developers.cloudflare.com/workers/configuration/secrets/

## Safety gate

Do not merge to `main`, deploy a Worker, add real credentials, or enable scheduled public publishing until the OAuth flow, Firestore access, media transfer, duplicate prevention, timezone handling, and test upload have all been verified.
