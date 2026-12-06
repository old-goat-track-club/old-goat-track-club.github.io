import {
  fetchSheet,
  parseRecordsRows,
  parseRosterRows,
  RECORD_TABS,
  ROSTER_TABS,
  SHEET_ID,
} from "../src/lib/sheets";

async function main(): Promise<void> {
  console.log(`Sheet: ${SHEET_ID}`);

  let athleteCount = 0;
  for (const { tab, team } of ROSTER_TABS) {
    const rows = await fetchSheet(tab);
    const entries = parseRosterRows(tab, team, rows);
    athleteCount += entries.length;
    console.log(`${tab}: ${entries.length} athletes`);
  }

  let recordRowCount = 0;
  for (const category of RECORD_TABS) {
    const rows = await fetchSheet(category.tab);
    const parsedRows = parseRecordsRows(category.tab, rows);
    recordRowCount += parsedRows.length;
    console.log(`${category.tab}: ${parsedRows.length} records`);
  }

  console.log(
    `Validated ${athleteCount} athletes and ${recordRowCount} record rows.`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
