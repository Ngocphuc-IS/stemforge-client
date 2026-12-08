import { test } from "node:test";
import assert from "node:assert/strict";
import { EMPTY_TRACK_FILTERS, validateBpmRange, applyTrackFilterDraft, applyTrackFilterSelection, getFilterSuggestions } from "../src/lib/trackFilters.js";

for (const value of ["-5", "0", "-0.5", "NaN", "Infinity", "1e2", "0x80", "1.2.3", ".5", "12.", "9".repeat(33)]) {
  test(`invalid BPM ${value} reports an error and preserves both previous bounds`, () => {
    const previous = { ...EMPTY_TRACK_FILTERS, bpmMin: "96", bpmMax: "126" };
    const draft = { ...previous, bpmMin: value, genre: "Pop" };
    assert.ok(validateBpmRange(draft).errors.bpmMin);
    assert.deepEqual(applyTrackFilterDraft(draft, previous), { ...previous, genre: "Pop" });
  });
}

test("invalid upper BPM and inverted ranges retain the last applied range", () => {
  const previous = { ...EMPTY_TRACK_FILTERS, bpmMin: "96.5", bpmMax: "126" };
  assert.ok(validateBpmRange({ bpmMax: "-5" }).errors.bpmMax);
  const draft = { ...previous, bpmMin: "120", bpmMax: "80" };
  assert.ok(validateBpmRange(draft).errors.range);
  assert.deepEqual(applyTrackFilterDraft(draft, previous), previous);
});

test("positive decimals, equal bounds, whitespace and explicitly cleared bounds work", () => {
  for (const [bpmMin, bpmMax] of [["0.5", ""], ["96.5", "126"], ["120", "120.00"], ["", ""], [" 96 ", " 126 "]]) {
    assert.deepEqual(validateBpmRange({ bpmMin, bpmMax }).errors, {});
    const next = applyTrackFilterDraft({ ...EMPTY_TRACK_FILTERS, bpmMin, bpmMax });
    assert.equal(next.bpmMin, bpmMin.trim());
    assert.equal(next.bpmMax, bpmMax.trim());
  }
});

test("invalid initial URL values use no BPM filter and retain an actionable draft error", () => {
  const draft = { ...EMPTY_TRACK_FILTERS, bpmMin: "-5", key: "A minor" };
  assert.ok(validateBpmRange(draft).errors.bpmMin);
  assert.deepEqual(applyTrackFilterDraft(draft), { ...EMPTY_TRACK_FILTERS, key: "A minor" });
});

test("changing filters resets pagination in the same state update", () => {
  const previous = { filters: { ...EMPTY_TRACK_FILTERS }, page: 3 };
  assert.deepEqual(applyTrackFilterSelection(previous, { ...EMPTY_TRACK_FILTERS, genre: "Pop" }), {
    filters: { ...EMPTY_TRACK_FILTERS, genre: "Pop" }, page: 1,
  });
});

test("unchanged or equivalent trimmed input does not reset the selected page", () => {
  const previous = { filters: { ...EMPTY_TRACK_FILTERS, genre: "Pop" }, page: 2 };
  assert.equal(applyTrackFilterSelection(previous, { ...previous.filters, genre: " Pop " }), previous);
});

test("invalid editing preserves the active request/page until a valid correction is applied", () => {
  const previous = { filters: { ...EMPTY_TRACK_FILTERS, bpmMin: "96", bpmMax: "126" }, page: 2 };
  assert.equal(applyTrackFilterSelection(previous, { ...previous.filters, bpmMin: "-5" }), previous);
  assert.deepEqual(applyTrackFilterSelection(previous, { ...previous.filters, bpmMin: "100" }), {
    filters: { ...previous.filters, bpmMin: "100" }, page: 1,
  });
});

test("Clear filters removes even an invalid-only draft", () => {
  const previous = { filters: { ...EMPTY_TRACK_FILTERS, key: "Am", bpmMin: "96" }, page: 2 };
  assert.deepEqual(applyTrackFilterSelection(previous, EMPTY_TRACK_FILTERS), { filters: EMPTY_TRACK_FILTERS, page: 1 });
});

test("suggestions prefer prefixes and support compact key spellings and Unicode accidentals", () => {
  assert.deepEqual(getFilterSuggestions(["Electronic", "R&B", "Rap"], "r"), ["R&B", "Rap", "Electronic"]);
  assert.deepEqual(getFilterSuggestions(["A minor", "B major"], "Am"), ["A minor"]);
  assert.deepEqual(getFilterSuggestions(["C# minor", "C major"], "C\u266fm"), ["C# minor"]);
});

test("suggestions treat regex text literally, allow custom values and cap a long menu", () => {
  assert.deepEqual(getFilterSuggestions(["Pop", "R&B [Live]+"], "[live]+"), ["R&B [Live]+"]);
  assert.deepEqual(getFilterSuggestions(["Pop"], "anything else"), []);
  assert.equal(getFilterSuggestions(Array.from({ length: 100 }, (_, i) => "Genre " + i), "").length, 20);
});
