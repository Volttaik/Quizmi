/**
 * Cleans a catalogue search term before it reaches SQL LIKE.
 *
 * The term is user input from the catalogue search box. `%`, `_` and a
 * trailing escape character are SQL LIKE wildcards; if they were passed through,
 * a query like "%" would match every course and look like the filter was
 * ignored. They are treated as spaces, whitespace is collapsed, and an empty
 * result means "no query" (the catalogue), not "match everything".
 */
export function normaliseCourseSearch(raw: string | null | undefined): string | undefined {
  const text = String(raw ?? "")
    .replace(/[%_\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
  return text || undefined;
}

/**
 * True when the caller supplied a search term that has no usable words left.
 *
 * Such a request asked for a search, so it must return no matches — returning
 * the full catalogue would look exactly like the filter being ignored.
 */
export function isSearchWithoutTerms(raw: string | null | undefined): boolean {
  return String(raw ?? "").trim().length > 0 && normaliseCourseSearch(raw) === undefined;
}

/** The LIKE pattern for a normalised needle, safe because wildcards are gone. */
export function courseSearchPattern(needle: string): string {
  return `%${needle}%`;
}

/** Code matching ignores spaces and case: "gst112" finds "GST 112". */
export function normaliseCourseCodeForSearch(raw: string | null | undefined): string {
  return String(raw ?? "")
    .replace(/[%_\\]/g, " ")
    .replace(/\s+/g, "")
    .toLowerCase();
}
