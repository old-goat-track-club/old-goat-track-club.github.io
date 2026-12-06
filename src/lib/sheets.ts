const DEFAULT_SHEET_ID = "1S3pbz8AvWpsmvxMdZX7sKBHkZ5RuDGr8NuHHaZ4TPOI";
const SHEET_CACHE_DIR = ".cache/sheets";
const MAX_ATTEMPTS = 3;

export const SHEET_ID = process.env.SHEET_ID ?? DEFAULT_SHEET_ID;

export const ROSTER_TABS = [
  { tab: "women_roster", team: "women" },
  { tab: "men_roster", team: "men" },
] as const;

export type Team = (typeof ROSTER_TABS)[number]["team"];

export const RECORD_TABS = [
  {
    tab: "records-xc",
    id: "xc",
    title: "Cross Country",
    anchor: "xc-section",
    order: 1,
  },
  {
    tab: "records-road_trail",
    id: "road_trail",
    title: "Road and Trail",
    anchor: "road_trail-section",
    order: 2,
  },
  {
    tab: "records-outdoor",
    id: "outdoor",
    title: "Outdoor Track",
    anchor: "outdoor-section",
    order: 3,
  },
  {
    tab: "records-indoor",
    id: "indoor",
    title: "Indoor Track",
    anchor: "indoor-section",
    order: 4,
  },
] as const;

export interface RosterData extends Record<string, unknown> {
  team: Team;
  slug: string;
  name: string;
  hometown: string;
  college: string;
  events: string;
  nickname: string;
  prs: string;
  quote: string;
}

export interface RecordSide {
  holder: string;
  mark: string;
  date: string;
}

export interface RecordRow {
  event: string;
  men: RecordSide;
  women: RecordSide;
}

export interface RecordsData extends Record<string, unknown> {
  title: string;
  anchor: string;
  order: number;
  rows: RecordRow[];
}

export class SheetError extends Error {
  constructor(
    public readonly tab: string,
    message: string,
  ) {
    super(`[${tab}] ${message}`);
    this.name = "SheetError";
  }
}

interface GvizCell {
  v?: string | number | boolean | null;
  f?: string | null;
}

interface GvizRow {
  c: Array<GvizCell | null>;
}

interface GvizPayload {
  status: string;
  errors?: Array<{ message?: string }>;
  table?: {
    cols: Array<{ id?: string; label?: string; type?: string }>;
    rows: GvizRow[];
  };
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function gvizUrl(tab: string): string {
  return (
    `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq` +
    `?tqx=out:json&headers=0&sheet=${encodeURIComponent(tab)}`
  );
}

function parseGvizResponse(tab: string, text: string): string[][] {
  const match = text.match(/setResponse\((.*)\);?\s*$/s);
  if (!match) {
    throw new SheetError(
      tab,
      "Unexpected gviz response (missing JSONP wrapper)",
    );
  }

  let payload: GvizPayload;
  try {
    payload = JSON.parse(match[1]) as GvizPayload;
  } catch {
    throw new SheetError(tab, "Unexpected gviz response (invalid JSON)");
  }

  if (payload.status !== "ok") {
    throw new SheetError(
      tab,
      payload.errors?.[0]?.message ?? "gviz returned a non-ok status",
    );
  }

  if (!payload.table?.rows || !payload.table.cols) {
    throw new SheetError(tab, "gviz response is missing table data");
  }

  const columnCount = payload.table.cols.length;
  return payload.table.rows.map((row) =>
    Array.from({ length: columnCount }, (_, index) => {
      const cell = row.c[index];
      return String(cell?.f ?? cell?.v ?? "").trim();
    }),
  );
}

async function readCache(tab: string): Promise<string[][] | undefined> {
  try {
    const { readFile } = await import("node:fs/promises");
    const text = await readFile(`${SHEET_CACHE_DIR}/${tab}.json`, "utf8");
    return JSON.parse(text) as string[][];
  } catch {
    return undefined;
  }
}

async function writeCache(tab: string, rows: string[][]): Promise<void> {
  try {
    const { mkdir, writeFile } = await import("node:fs/promises");
    await mkdir(SHEET_CACHE_DIR, { recursive: true });
    await writeFile(
      `${SHEET_CACHE_DIR}/${tab}.json`,
      JSON.stringify(rows, null, 2),
      "utf8",
    );
  } catch (error) {
    console.warn(`[${tab}] Could not write sheet cache:`, error);
  }
}

export async function fetchSheet(tab: string): Promise<string[][]> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const response = await fetch(gvizUrl(tab), {
        headers: { "Cache-Control": "no-cache" },
        signal: AbortSignal.timeout(15_000),
      });

      if (!response.ok) {
        throw new SheetError(tab, `HTTP ${response.status}`);
      }

      const rows = parseGvizResponse(tab, await response.text());
      await writeCache(tab, rows);
      return rows;
    } catch (error) {
      lastError = error;
      if (attempt < MAX_ATTEMPTS) {
        await sleep(250 * 2 ** (attempt - 1));
      }
    }
  }

  const cached = await readCache(tab);
  if (cached) {
    console.warn(
      `[${tab}] Sheet fetch failed; using cached copy. ${String(lastError)}`,
    );
    return cached;
  }

  throw lastError instanceof Error
    ? lastError
    : new SheetError(tab, String(lastError));
}

function normalizeHeader(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, "");
}

function headerIndex(
  tab: string,
  header: string[],
  required: string[],
): Map<string, number> {
  const index = new Map<string, number>();
  header.forEach((value, position) => {
    index.set(normalizeHeader(value), position);
  });

  const missing = required.filter((key) => !index.has(key));
  if (missing.length > 0) {
    throw new SheetError(
      tab,
      `Missing required column(s): ${missing.join(", ")}. Found: ${header.join(", ")}`,
    );
  }

  return index;
}

function cellAt(
  row: string[],
  index: Map<string, number>,
  key: string,
): string {
  const position = index.get(key);
  return position === undefined ? "" : (row[position] ?? "").trim();
}

export function slugifyName(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const ROSTER_REQUIRED_COLUMNS = [
  "name",
  "hometown",
  "college",
  "events",
  "nickname",
  "prs",
  "quote",
];

export interface RosterEntry {
  id: string;
  data: RosterData;
}

export function parseRosterRows(
  tab: string,
  team: Team,
  rows: string[][],
): RosterEntry[] {
  if (rows.length === 0) {
    throw new SheetError(tab, "Sheet is empty");
  }

  const header = rows[0];
  const index = headerIndex(tab, header, ROSTER_REQUIRED_COLUMNS);
  const entries: RosterEntry[] = [];
  const seenSlugs = new Set<string>();

  rows.slice(1).forEach((row, rowIndex) => {
    if (row.every((value) => value.trim() === "")) {
      return;
    }

    const rowNumber = rowIndex + 2;
    const name = cellAt(row, index, "name");
    if (!name) {
      throw new SheetError(tab, `Row ${rowNumber} is missing a name`);
    }

    const slug = slugifyName(name);
    if (!slug) {
      throw new SheetError(tab, `Row ${rowNumber} has an invalid name`);
    }

    if (seenSlugs.has(slug)) {
      throw new SheetError(
        tab,
        `Duplicate athlete slug "${slug}" at row ${rowNumber}`,
      );
    }
    seenSlugs.add(slug);

    entries.push({
      id: `${team}/${slug}`,
      data: {
        team,
        slug,
        name,
        hometown: cellAt(row, index, "hometown"),
        college: cellAt(row, index, "college"),
        events: cellAt(row, index, "events"),
        nickname: cellAt(row, index, "nickname"),
        prs: cellAt(row, index, "prs"),
        quote: cellAt(row, index, "quote"),
      },
    });
  });

  return entries;
}

const RECORD_REQUIRED_COLUMNS = [
  "event",
  "mensholder",
  "mensrecord",
  "mensdate",
  "womensholder",
  "womensrecord",
  "womensdate",
];

export function parseRecordsRows(tab: string, rows: string[][]): RecordRow[] {
  if (rows.length === 0) {
    throw new SheetError(tab, "Sheet is empty");
  }

  const header = rows[0];
  const index = headerIndex(tab, header, RECORD_REQUIRED_COLUMNS);
  const parsedRows: RecordRow[] = [];

  rows.slice(1).forEach((row, rowIndex) => {
    if (row.every((value) => value.trim() === "")) {
      return;
    }

    const rowNumber = rowIndex + 2;
    const event = cellAt(row, index, "event");
    if (!event) {
      throw new SheetError(tab, `Row ${rowNumber} is missing an event`);
    }

    parsedRows.push({
      event,
      men: {
        holder: cellAt(row, index, "mensholder"),
        mark: cellAt(row, index, "mensrecord"),
        date: cellAt(row, index, "mensdate"),
      },
      women: {
        holder: cellAt(row, index, "womensholder"),
        mark: cellAt(row, index, "womensrecord"),
        date: cellAt(row, index, "womensdate"),
      },
    });
  });

  return parsedRows;
}
