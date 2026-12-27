import test from "node:test";
import assert from "node:assert/strict";
import { indiaDateTimeToIso, validateYouTubeJob } from "../src/schedule.js";

test("converts India local date/time to an explicit UTC timestamp", () => {
  assert.equal(indiaDateTimeToIso("2027-01-01", "09:30"), "2027-01-01T04:00:00.000Z");
});

test("rejects malformed and impossible calendar dates", () => {
  assert.throws(() => indiaDateTimeToIso("2027-02-30", "09:30"), /Invalid date or time/);
  assert.throws(() => indiaDateTimeToIso("2027-01-01", "25:61"), /Invalid date or time/);
});

test("accepts only valid planned YouTube video jobs", () => {
  const result = validateYouTubeJob({
    platform: "youtube",
    kind: "video",
    scheduledAt: "2099-01-01T04:00:00.000Z",
    mediaUrl: "https://media.example/video.mp4",
    status: "planned"
  });
  assert.deepEqual(result, { ok: true, due: false });
});

test("rejects audio, wrong platform, missing media and non-planned jobs", () => {
  const base = {
    platform: "youtube",
    kind: "video",
    scheduledAt: "2099-01-01T04:00:00.000Z",
    mediaUrl: "https://media.example/video.mp4",
    status: "planned"
  };
  assert.equal(validateYouTubeJob({ ...base, kind: "audio" }).reason, "youtube-requires-video");
  assert.equal(validateYouTubeJob({ ...base, platform: "facebook" }).reason, "wrong-platform");
  assert.equal(validateYouTubeJob({ ...base, mediaUrl: "" }).reason, "missing-media-url");
  assert.equal(validateYouTubeJob({ ...base, status: "published" }).reason, "not-planned");
});
