import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ASSISTANT_SUGGESTIONS,
  askAssistant,
  isSafeAssistantListingUrl,
} from "../src/lib/assistant.js";
import { API_ENDPOINTS } from "../src/lib/api.js";

test("askAssistant posts the question to the assistant endpoint with credentials", async () => {
  const originalFetch = globalThis.fetch;
  const requests = [];
  const payload = {
    answer: "The MacBook Air M2 laptop is available.",
    listings: [
      {
        id: "507f1f77bcf86cd799439011",
        title: "MacBook Air M2 laptop",
        price: 850,
        image: "https://i.ibb.co/example.png",
        url: "/listings/507f1f77bcf86cd799439011",
      },
    ],
    contextCount: 3,
  };
  globalThis.fetch = async (url, options) => {
    requests.push({ url: String(url), options });
    return new Response(JSON.stringify(payload), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };

  try {
    const result = await askAssistant("Do you have a laptop?");
    assert.equal(result.answer, payload.answer);
    assert.equal(result.listings[0].price, 850);
    assert.equal(requests.length, 1);
    assert.match(requests[0].url, /\/api\/assistant\/query$/);
    assert.equal(requests[0].options.method, "POST");
    assert.equal(requests[0].options.credentials, "include");
    assert.deepEqual(JSON.parse(requests[0].options.body), {
      message: "Do you have a laptop?",
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("askAssistant surfaces API errors without embedding secrets", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ error: "AI shopping assistant is temporarily unavailable." }), {
      status: 503,
      headers: { "content-type": "application/json" },
    });

  try {
    await assert.rejects(
      () => askAssistant("any chairs?"),
      (error) =>
        error.status === 503 &&
        error.message === "AI shopping assistant is temporarily unavailable."
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("assistant endpoint config, suggestions and listing link allowlist", () => {
  assert.equal(API_ENDPOINTS.assistant.query, "/api/assistant/query");
  assert.ok(ASSISTANT_SUGGESTIONS.length > 0);
  assert.equal(isSafeAssistantListingUrl("/listings/507f1f77bcf86cd799439011"), true);
  for (const unsafe of [
    "https://evil.example/listings/507f1f77bcf86cd799439011",
    "javascript:alert(1)",
    "//evil.example",
    "/listings/not-an-object-id",
  ]) {
    assert.equal(isSafeAssistantListingUrl(unsafe), false, unsafe);
  }
});
