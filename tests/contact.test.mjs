import assert from "node:assert/strict";
import { test } from "node:test";
import { sendContactMessage } from "../src/lib/contact.js";
import { API_ENDPOINTS } from "../src/lib/api.js";

test("contact endpoint points at the server contact route", () => {
  assert.equal(API_ENDPOINTS.contact, "/api/contact");
});

test("sendContactMessage posts name, email and message with credentials", async () => {
  const originalFetch = globalThis.fetch;
  const requests = [];
  const payload = { success: true, message: "Your message has been sent." };
  globalThis.fetch = async (url, options) => {
    requests.push({ url: String(url), options });
    return new Response(JSON.stringify(payload), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };

  try {
    const result = await sendContactMessage({
      name: "Rahim Uddin",
      email: "rahim@example.com",
      message: "I have a question about my recent order.",
    });

    assert.equal(result.success, true);
    assert.equal(requests.length, 1);
    assert.match(requests[0].url, /\/api\/contact$/);
    assert.equal(requests[0].options.method, "POST");
    assert.equal(requests[0].options.credentials, "include");
    assert.deepEqual(JSON.parse(requests[0].options.body), {
      name: "Rahim Uddin",
      email: "rahim@example.com",
      message: "I have a question about my recent order.",
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("sendContactMessage surfaces server errors such as validation and rate limits", async () => {
  const originalFetch = globalThis.fetch;

  const rejected = [
    {
      status: 400,
      body: { error: "Validation failed", issues: [{ path: "message", message: "too short" }] },
      expected: "Validation failed",
    },
    {
      status: 429,
      body: { error: "Too many messages from this address. Please wait a while and try again." },
      expected: "Too many messages from this address. Please wait a while and try again.",
    },
    {
      status: 503,
      body: { error: "Contact email is not configured on this server. Set SMTP_HOST, SMTP_USER, and SMTP_PASS." },
      expected: "Contact email is not configured on this server. Set SMTP_HOST, SMTP_USER, and SMTP_PASS.",
    },
  ];

  try {
    for (const { status, body, expected } of rejected) {
      globalThis.fetch = async () =>
        new Response(JSON.stringify(body), {
          status,
          headers: { "content-type": "application/json" },
        });

      await assert.rejects(
        () =>
          sendContactMessage({
            name: "Rahim Uddin",
            email: "rahim@example.com",
            message: "A perfectly valid looking message body.",
          }),
        (error) => error.status === status && error.message === expected,
        `status ${status}`
      );
    }
  } finally {
    globalThis.fetch = originalFetch;
  }
});
