import assert = require("node:assert/strict");
import * as functions from "firebase-functions/v2";
import { sanitizeOptionalText, sanitizeRequiredText } from "./validators";

export function runValidatorTests() {
  assert.equal(
    sanitizeOptionalText("  hello   world  ", { fieldName: "Message", maxLength: 40 }),
    "hello world"
  );

  assert.equal(
    sanitizeOptionalText("  line 1\r\nline 2  ", {
      fieldName: "Notes",
      maxLength: 40,
      allowNewlines: true,
    }),
    "line 1\nline 2"
  );

  assert.throws(
    () => sanitizeOptionalText("abcdef", { fieldName: "Name", maxLength: 5 }),
    (error: unknown) =>
      error instanceof functions.https.HttpsError &&
      error.code === "invalid-argument" &&
      error.message.includes("5 characters or fewer")
  );

  assert.throws(
    () => sanitizeRequiredText("   ", { fieldName: "Broadcast message", maxLength: 50 }),
    (error: unknown) =>
      error instanceof functions.https.HttpsError &&
      error.code === "invalid-argument" &&
      error.message.includes("required")
  );
}
