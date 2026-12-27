# YouTube automatic publishing — setup plan

This file documents the isolated development work for `feature/auto-posting-setup`.
It does not change the live site and does not enable publishing by itself.

## What the current Admin already does

- Saves the YouTube checkbox and its selected date/time in each Firestore `media` record under `platformSchedule.youtube`.
- Uploads the media asset to Cloudinary.
- Keeps the record as a draft until the Admin manually publishes it to the website.
- Does **not** upload anything to YouTube yet.

## YouTube API requirements

1. A Google Cloud project with YouTube Data API v3 enabled.
2. A Web application OAuth 2.0 client configured with the final callback URL.
3. A server-side OAuth authorization-code flow requesting the narrow `youtube.upload` scope and offline access.
4. A secure server-side store for the OAuth refresh token. Never put refresh tokens or client secrets in browser JavaScript, Git, Firestore public documents, or chat.
5. A scheduled backend that checks due records and uploads them using the YouTube Data API `videos.insert` resumable-upload flow.
6. A durable job state so retries do not create duplicate uploads. Store the returned YouTube video ID and update the job status only after the API confirms success.

Official references:
- https://developers.google.com/youtube/data/guides/authentication
- https://developers.google.com/youtube/data/guides/uploading_a_video
- https://developers.google.com/youtube/v3/docs/videos/insert
- https://developers.cloudflare.com/workers/configuration/cron-triggers/

## Media behavior

- Video and Shorts: uploaded through the video upload API. A Short is still a video upload; the content must meet YouTube's current Shorts format/eligibility rules.
- Photos: YouTube does not provide a normal community-photo publishing flow through this video upload endpoint. Do not mark a photo as a successful YouTube post.
- MP3/audio: the video upload endpoint accepts video media, not a raw MP3 as a standalone video. An audio release needs an authorized video file/artwork-video workflow before it can be uploaded.

## Scheduling rules

- Keep the Admin date/time as the user's local time (Asia/Kolkata).
- Convert the selected time to a UTC timestamp on the server before comparing it with scheduled jobs. Cloudflare Cron Triggers run on UTC.
- Process only due jobs, lock each job while processing, and record success/failure with a readable error.
- Do not silently change the existing website's draft/published behavior. Website publishing and YouTube publishing must remain separate actions/states.

## Secrets and account safety

Configure secrets only in the Cloudflare Worker settings (or another secure server-side secret store):
- Google OAuth client ID
- Google OAuth client secret
- Google OAuth refresh token (after the account owner completes consent)

Never commit these values. Never send them in chat or put them in `firebase-config.js`.
The account owner should complete Google consent and confirm the channel shown by Google before granting upload access. If account age or platform terms require an adult account owner or guardian involvement, follow those requirements.

## Current status

- [x] Isolated development branch created from the saved backup.
- [x] Existing Admin schedule fields reviewed.
- [ ] Google Cloud project and OAuth client configured by the account owner.
- [ ] Secure OAuth callback and token storage implemented.
- [ ] Scheduled Worker and retry-safe upload queue implemented.
- [ ] Admin connection/status UI implemented.
- [ ] Tested with a private/unlisted test upload before any public publishing.
- [ ] Preview and regression checks completed.
- [ ] Only then consider a pull request into `main`.

**No automatic YouTube posting is active yet.**
