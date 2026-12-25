import test from "node:test";
import assert from "node:assert/strict";
import { authClient } from "../src/lib/authClient.js";

test("auth client exposes the social sign-in method used by Google and GitHub", () => {
  assert.equal(typeof authClient.signIn?.social, "function");
});