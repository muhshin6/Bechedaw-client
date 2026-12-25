import assert from "node:assert/strict";
import { test } from "node:test";
import { buildRegistrationPayload } from "../src/lib/registration.js";

test("buyer registration does not include seller application details", () => {
  const payload = buildRegistrationPayload({
    name: " Buyer ",
    email: " buyer@example.com ",
    password: "PassWord1",
    accountType: "buy",
    businessName: "Ignored",
    businessDescription: "Ignored description",
    nidOrDocument: "Ignored ID",
  });

  assert.deepEqual(payload, {
    name: "Buyer",
    email: "buyer@example.com",
    password: "PassWord1",
    accountType: "buy",
  });
});

test("direct seller registration includes the application fields", () => {
  const payload = buildRegistrationPayload({
    name: " Seller ",
    email: " seller@example.com ",
    password: "PassWord1",
    accountType: "sell",
    businessName: " Shop Name ",
    businessDescription: " A small community shop. ",
    nidOrDocument: " NID-1234 ",
  });

  assert.deepEqual(payload, {
    name: "Seller",
    email: "seller@example.com",
    password: "PassWord1",
    accountType: "sell",
    businessName: "Shop Name",
    businessDescription: "A small community shop.",
    nidOrDocument: "NID-1234",
  });
});
