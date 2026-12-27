/**
 * Pure schedule helpers. All Admin date/time inputs are interpreted as
 * Asia/Kolkata (UTC+05:30), independent of the browser's timezone.
 */
export function indiaDateTimeToIso(date, time) {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new TypeError("Choose a valid date.");
  }
  if (typeof time !== "string" || !/^\d{2}:\d{2}$/.test(time)) {
    throw new TypeError("Choose a valid time.");
  }
  const value = new Date(`${date}T${time}:00+05:30`);
  if (Number.isNaN(value.getTime()) ||
      value.toISOString().slice(0, 16) !==
        new Date(`${date}T${time}:00+05:30`).toISOString().slice(0, 16)) {
    throw new TypeError("Invalid date or time.");
  }
  return value.toISOString();
}

export function validateYouTubeJob(job) {
  if (!job || typeof job !== "object") return { ok: false, reason: "invalid-job" };
  if (!["video", "short"].includes(job.kind)) {
    return { ok: false, reason: "youtube-requires-video" };
  }
  if (job.platform !== "youtube") return { ok: false, reason: "wrong-platform" };
  if (typeof job.scheduledAt !== "string" ||
      !Number.isFinite(Date.parse(job.scheduledAt))) {
    return { ok: false, reason: "invalid-schedule" };
  }
  if (job.status !== "planned") return { ok: false, reason: "not-planned" };
  if (typeof job.mediaUrl !== "string" || !/^https:\/\//.test(job.mediaUrl)) {
    return { ok: false, reason: "missing-media-url" };
  }
  return { ok: true, due: Date.parse(job.scheduledAt) <= Date.now() };
}
