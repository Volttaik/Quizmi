import assert from "node:assert/strict";
import test from "node:test";
import {
  courseSearchPattern,
  isSearchWithoutTerms,
  normaliseCourseCodeForSearch,
  normaliseCourseSearch,
} from "./course-search";

test("an empty query means the catalogue, not a filter", () => {
  assert.equal(normaliseCourseSearch(""), undefined);
  assert.equal(normaliseCourseSearch("   "), undefined);
  assert.equal(normaliseCourseSearch(undefined), undefined);
  assert.equal(normaliseCourseSearch(null), undefined);
});

test("SQL wildcards cannot turn a search into the full catalogue", () => {
  assert.equal(normaliseCourseSearch("%"), undefined);
  assert.equal(normaliseCourseSearch("_"), undefined);
  assert.equal(normaliseCourseSearch("%%%"), undefined);
  assert.equal(normaliseCourseSearch("ecn%101"), "ecn 101");
  assert.equal(normaliseCourseSearch("ecn_101"), "ecn 101");
  assert.equal(normaliseCourseSearch("ecn\\101"), "ecn 101");
});

test("queries are trimmed and collapsed", () => {
  assert.equal(normaliseCourseSearch("  economics  "), "economics");
  assert.equal(normaliseCourseSearch("introduction   to\neconomics"), "introduction to economics");
  assert.equal(normaliseCourseSearch("x".repeat(500))?.length, 120);
});

test("a supplied wildcard search matches nothing instead of the catalogue", () => {
  assert.equal(isSearchWithoutTerms("%"), true);
  assert.equal(isSearchWithoutTerms("  __  "), true);
  assert.equal(isSearchWithoutTerms(""), false);
  assert.equal(isSearchWithoutTerms("   "), false);
  assert.equal(isSearchWithoutTerms(undefined), false);
  assert.equal(isSearchWithoutTerms("economics"), false);
  assert.equal(isSearchWithoutTerms("ecn%101"), false);
});

test("LIKE patterns contain only the escaped-safe needle", () => {
  assert.equal(courseSearchPattern("economics"), "%economics%");
});

test("course codes ignore spaces and case", () => {
  assert.equal(normaliseCourseCodeForSearch("ECN 101"), "ecn101");
  assert.equal(normaliseCourseCodeForSearch(" ecn101 "), "ecn101");
  assert.equal(normaliseCourseCodeForSearch("ecn_101"), "ecn101");
});
