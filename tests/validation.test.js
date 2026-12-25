import test from "node:test";
import assert from "node:assert/strict";
import {
  NEEDED,
  normalizeInviteCode,
  normalizePhone,
  isValidPhone
} from "../src/index.js";

test("the referral eligibility threshold remains five people", () => {
  assert.equal(NEEDED, 5);
});

test("invitation codes ignore whitespace and normalize case", () => {
  assert.equal(normalizeInviteCode(" ab cD 23 "), "ABCD23");
});

test("Moroccan local mobile numbers normalize to international format", () => {
  assert.equal(normalizePhone("0612345678"), "+212612345678");
  assert.equal(normalizePhone("0712345678"), "+212712345678");
});

test("Arabic-Indic digits normalize correctly", () => {
  assert.equal(normalizePhone("٠٦١٢٣٤٥٦٧٨"), "+212612345678");
});

test("international numbers and 00-prefixed numbers normalize", () => {
  assert.equal(normalizePhone("+212 612 345 678"), "+212612345678");
  assert.equal(normalizePhone("00212612345678"), "+212612345678");
});

test("phone validation accepts E.164-style numbers only", () => {
  assert.equal(isValidPhone("+212612345678"), true);
  assert.equal(isValidPhone("+12025550123"), true);
  assert.equal(isValidPhone("0612345678"), false);
  assert.equal(isValidPhone("+123"), false);
  assert.equal(isValidPhone("not-a-number"), false);
});
