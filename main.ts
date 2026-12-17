/**
 * JSON Cleanup Sprint
 *
 * Reads a JSON array of records from stdin, keeps the first record seen
 * for each `id`, sorts the survivors by ascending numeric `id`, and
 * writes the resulting JSON array to stdout with every field preserved.
 *
 * Guarantees given by the task: the input is always valid JSON, every
 * record has a safe-integer `id`, duplicates may carry different data
 * (the first occurrence wins), and the array may be empty.
 *
 * Complexity: one O(n) pass to deduplicate, then the O(k log k) sort of
 * the k surviving records. Extra memory is O(k) for the id set plus the
 * output array; records themselves are never copied or rebuilt, so all
 * of their fields pass through untouched.
 */

import { readFileSync } from "node:fs";

/** A record: a safe-integer `id` plus any other JSON fields, kept as-is. */
type JsonRecord = {
  id: number;
  [field: string]: unknown;
};

/**
 * Keep the first record for each id, in a single left-to-right pass.
 * A Set gives O(1) membership tests, and because a record is appended
 * only the first time its id is seen, later duplicates — whatever data
 * they carry — can never replace the original.
 */
function firstRecordPerId(records: JsonRecord[]): JsonRecord[] {
  const seen = new Set<number>();
  const survivors: JsonRecord[] = [];

  for (const record of records) {
    // One hash lookup per record: the set grows only for a new id,
    // which is exactly when this record is the first with that id.
    const sizeBefore = seen.size;
    seen.add(record.id);
    if (seen.size !== sizeBefore) {
      survivors.push(record);
    }
  }

  return survivors;
}

/**
 * Order by ascending numeric id. Comparing with `<`/`>` instead of
 * subtracting keeps the result exact for every pair of safe integers,
 * including negatives and values near ±Number.MAX_SAFE_INTEGER, where
 * a subtraction could round. Ids are unique after deduplication, so
 * the equal case never decides anything, but returning 0 keeps the
 * comparator a correct total order regardless.
 */
function byAscendingId(a: JsonRecord, b: JsonRecord): number {
  if (a.id < b.id) return -1;
  if (a.id > b.id) return 1;
  return 0;
}

function main(): void {
  // File descriptor 0 is stdin; reading it synchronously is the
  // simplest correct way to consume the whole input before parsing.
  const input = readFileSync(0, "utf8");
  const records = JSON.parse(input) as JsonRecord[];

  const cleaned = firstRecordPerId(records).sort(byAscendingId);

  process.stdout.write(JSON.stringify(cleaned) + "\n");
}

main();
