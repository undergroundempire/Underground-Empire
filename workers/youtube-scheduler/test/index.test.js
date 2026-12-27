import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";

test("health endpoint reports scaffold-only and publishing disabled", async () => {
  const response = await worker.fetch(
    new Request("https://worker.example/health"),
    {},
    {}
  );
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    service: "underground-empire-youtube-scheduler",
    status: "scaffold-only",
    publishingEnabled: false,
    oauthCallback: "placeholder-disabled"
  });
});

test("unknown paths and non-GET requests are rejected", async () => {
  const getResponse = await worker.fetch(
    new Request("https://worker.example/"),
    {},
    {}
  );
  const postResponse = await worker.fetch(
    new Request("https://worker.example/health", { method: "POST" }),
    {},
    {}
  );
  const callbackPost = await worker.fetch(
    new Request("https://worker.example/oauth/youtube/callback", { method: "POST" }),
    {},
    {}
  );
  assert.equal(getResponse.status, 404);
  assert.equal(postResponse.status, 404);
  assert.equal(callbackPost.status, 405);
});

test("scheduled tick performs no publishing or external API calls", async () => {
  const originalLog = console.log;
  const messages = [];
  console.log = (...args) => messages.push(args);
  try {
    await worker.scheduled(
      { scheduledTime: 0, cron: "*/5 * * * *" },
      {},
      {}
    );
  } finally {
    console.log = originalLog;
  }
  assert.equal(messages.length, 1);
  assert.match(messages[0][0], /no jobs processed/i);
  assert.equal(messages[0][1].publishingEnabled, false);
});


test("OAuth callback is deliberately disabled and does not process codes", async () => {
  const response = await worker.fetch(
    new Request("https://worker.example/oauth/youtube/callback?code=do-not-process&state=example"),
    {},
    {}
  );
  assert.equal(response.status, 503);
  assert.match(await response.text(), /not enabled yet/i);
  assert.equal(response.headers.get("cache-control"), "no-store");
});
