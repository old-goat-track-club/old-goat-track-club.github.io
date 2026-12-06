import { readdir } from "node:fs/promises";
import {
  fetchSheet,
  parseRecordsRows,
  parseRosterRows,
  RECORD_TABS,
  ROSTER_TABS,
  SHEET_ID,
} from "../src/lib/sheets";

const PHOTO_ROOT = "src/assets/roster-photos";

async function photoKeys(): Promise<Set<string>> {
  const files = await readdir(PHOTO_ROOT, { recursive: true });

  return new Set(
    files
      .filter((file) => /\.(jpe?g|png|webp)$/i.test(file))
      .map((file) =>
        file
          .replaceAll("\\", "/")
          .toLowerCase()
          .replace(/\.[^.]+$/, ""),
      )
      .filter((key) => key !== "goat-head"),
  );
}

async function main(): Promise<void> {
  console.log(`Sheet: ${SHEET_ID}`);

  const photos = await photoKeys();
  const athletes: string[] = [];

  for (const { tab, team } of ROSTER_TABS) {
    const rows = await fetchSheet(tab);
    const entries = parseRosterRows(tab, team, rows);

    for (const entry of entries) {
      athletes.push(`${team}/${entry.data.slug}`);
    }

    console.log(`${tab}: ${entries.length} athletes`);
  }

  const fallbacks = athletes.filter((key) => !photos.has(key));
  console.log(
    `Roster photos: ${athletes.length - fallbacks.length}/${athletes.length} matched; ${fallbacks.length} use goat head.`,
  );
  if (fallbacks.length > 0) {
    console.log(`  goat head: ${fallbacks.join(", ")}`);
  }

  let recordRowCount = 0;
  for (const category of RECORD_TABS) {
    const rows = await fetchSheet(category.tab);
    const parsedRows = parseRecordsRows(category.tab, rows);
    recordRowCount += parsedRows.length;
    console.log(`${category.tab}: ${parsedRows.length} records`);
  }

  console.log(
    `Validated ${athletes.length} athletes and ${recordRowCount} record rows.`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
