import test from "node:test";
import assert from "node:assert/strict";
import { validateRegistration, passwordError } from "../src/auth/formValidation.js";
import { fieldErrorsFrom } from "../src/auth/authErrors.js";

test("registration validates all fields before an HTTP request", () => {
  assert.deepEqual(Object.keys(validateRegistration({ username: " ", email: "invalid", password: "123" })).sort(), ["password", "username"]);
  assert.deepEqual(validateRegistration({ username: " Listener ", email: " test@example.invalid ", password: "fixture-password" }), {});
});
test("password validation preserves spaces and counts UTF-8 bytes", () => {
  assert.equal(passwordError(" ".repeat(8)), "");
  assert.equal(passwordError("\u00e9".repeat(36)), "");
  assert.ok(passwordError("\u00e9".repeat(37)));
  assert.equal(passwordError("a".repeat(72)), "");
  assert.ok(passwordError("a".repeat(73)));
});
test("username follows server length and character rules without an email", () => {
  assert.ok(validateRegistration({ username: "a".repeat(51), password: "fixture-password" }).username);
  assert.ok(validateRegistration({ username: "invalid name", password: "fixture-password" }).username);
  assert.deepEqual(validateRegistration({ username: "my.account_01", password: "fixture-password" }), {});
});
test("current backend message-only errors map to the correct field", () => {
  assert.deepEqual(fieldErrorsFrom({ status: 400, message: "Password must contain at least 8 characters and at most 72 UTF-8 bytes." }),
    { password: "Password must contain at least 8 characters and at most 72 UTF-8 bytes." });
  assert.ok(fieldErrorsFrom({ status: 400, message: "Username must contain between 2 and 50 characters." }).username);
  assert.deepEqual(fieldErrorsFrom({ status: 400, message: "Provide a valid email address." }), { email: "Provide a valid email address." });
  assert.deepEqual(fieldErrorsFrom({ status: 500, message: "Password must not be mapped on server failure." }), {});
});
test("structured field errors continue to take precedence", () => {
  assert.deepEqual(fieldErrorsFrom({ status: 400, message: "Invalid registration data.", details: { errors: [{ field: "email", message: "Check this email." }] } }), { email: "Check this email." });
});
