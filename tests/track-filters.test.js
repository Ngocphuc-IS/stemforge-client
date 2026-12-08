import { test } from "node:test";
import assert from "node:assert/strict";
import { EMPTY_TRACK_FILTERS, validateBpmRange, applyTrackFilterDraft, applyTrackFilterSelection, getFilterSuggestions, getActiveTrackFilterChips, removeTrackFilterFields } from "../src/lib/trackFilters.js";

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

test("applied chips describe title, genre, key, both BPM bounds, tag and sort", () => {
  const filters = { q: "Demo", genre: "Pop", key: "A minor", bpmMin: "96.5", bpmMax: "126", tag: "live", sort: "mostLiked" };
  assert.deepEqual(getActiveTrackFilterChips(filters).map(chip => [chip.id, chip.label]), [
    ["q", "Title: Demo"], ["genre", "Genre: Pop"], ["key", "Key: A minor"],
    ["bpm", "BPM: 96.5–126"], ["tag", "Tag: live"], ["sort", "Sort: Most liked"],
  ]);
});

test("single-ended BPM chips show inclusive minimum or maximum", () => {
  assert.equal(getActiveTrackFilterChips({ ...EMPTY_TRACK_FILTERS, bpmMin: "96" })[0].label, "BPM: ≥ 96");
  assert.equal(getActiveTrackFilterChips({ ...EMPTY_TRACK_FILTERS, bpmMax: "126" })[0].label, "BPM: ≤ 126");
});

test("empty filters and default newest sort add no applied chips", () => {
  assert.deepEqual(getActiveTrackFilterChips(EMPTY_TRACK_FILTERS), []);
  assert.deepEqual(getActiveTrackFilterChips({ ...EMPTY_TRACK_FILTERS, sort: "newest" }), []);
});

test("removing one chip keeps other filters and an invalid BPM draft intact", () => {
  const draft = { ...EMPTY_TRACK_FILTERS, genre: "Pop", key: "Am", bpmMin: "-5", bpmMax: "126" };
  const next = removeTrackFilterFields(draft, ["genre"]);
  assert.deepEqual(next, { ...draft, genre: "" });
  assert.equal(draft.genre, "Pop");
});

test("removing the BPM chip clears both bounds and resets page without dropping the key", () => {
  const previous = { page: 2, filters: { ...EMPTY_TRACK_FILTERS, key: "Am", bpmMin: "96", bpmMax: "126" } };
  const chip = getActiveTrackFilterChips(previous.filters).find(item => item.id === "bpm");
  const draft = removeTrackFilterFields({ ...previous.filters, bpmMin: "-5" }, chip.fields);
  assert.deepEqual(applyTrackFilterSelection(previous, draft), { page: 1, filters: { ...EMPTY_TRACK_FILTERS, key: "Am" } });
});

test("chips show the applied BPM while a newer invalid draft is held back", () => {
  const previous = { ...EMPTY_TRACK_FILTERS, bpmMin: "100", bpmMax: "140" };
  const applied = applyTrackFilterDraft({ ...previous, bpmMin: "-5" }, previous);
  assert.deepEqual(getActiveTrackFilterChips(applied).map(chip => chip.label), ["BPM: 100–140"]);
});

test("tag and sort can be removed independently while title/genre are retained", () => {
  const draft = { ...EMPTY_TRACK_FILTERS, q: "Demo", genre: "Pop", tag: "live", sort: "mostLiked" };
  const noTag = removeTrackFilterFields(draft, ["tag"]);
  assert.equal(noTag.tag, "");
  assert.equal(noTag.sort, "mostLiked");
  const noSort = removeTrackFilterFields(noTag, ["sort"]);
  assert.equal(noSort.q, "Demo");
  assert.equal(noSort.genre, "Pop");
  assert.deepEqual(getActiveTrackFilterChips(noSort).map(chip => chip.id), ["q", "genre"]);
});
