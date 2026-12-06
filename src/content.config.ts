import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import {
  fetchSheet,
  parseRecordsRows,
  parseRosterRows,
  RECORD_TABS,
  ROSTER_TABS,
} from "./lib/sheets";

const rosterSchema = z.object({
  team: z.enum(["men", "women"]),
  slug: z.string().min(1),
  name: z.string().min(1),
  hometown: z.string(),
  college: z.string(),
  events: z.string(),
  nickname: z.string(),
  prs: z.string(),
  quote: z.string(),
});

const recordSideSchema = z.object({
  holder: z.string(),
  mark: z.string(),
  date: z.string(),
});

const recordRowSchema = z.object({
  event: z.string().min(1),
  men: recordSideSchema,
  women: recordSideSchema,
});

const recordsSchema = z.object({
  title: z.string(),
  anchor: z.string(),
  order: z.number().int(),
  rows: z.array(recordRowSchema),
});

const roster = defineCollection({
  loader: {
    name: "roster-sheet",
    load: async ({ store, parseData, generateDigest, logger }) => {
      store.clear();

      for (const { tab, team } of ROSTER_TABS) {
        const rows = await fetchSheet(tab);
        const entries = parseRosterRows(tab, team, rows);

        for (const entry of entries) {
          const data = await parseData({ id: entry.id, data: entry.data });
          store.set({
            id: entry.id,
            data,
            digest: generateDigest(data),
          });
        }

        logger.info(`${tab}: loaded ${entries.length} athletes`);
      }
    },
  },
  schema: rosterSchema,
});

const records = defineCollection({
  loader: {
    name: "records-sheet",
    load: async ({ store, parseData, generateDigest, logger }) => {
      store.clear();

      for (const category of RECORD_TABS) {
        const rows = await fetchSheet(category.tab);
        const parsedRows = parseRecordsRows(category.tab, rows);

        const data = await parseData({
          id: category.id,
          data: {
            title: category.title,
            anchor: category.anchor,
            order: category.order,
            rows: parsedRows,
          },
        });

        store.set({
          id: category.id,
          data,
          digest: generateDigest(data),
        });

        logger.info(`${category.tab}: loaded ${parsedRows.length} record rows`);
      }
    },
  },
  schema: recordsSchema,
});

export const collections = { roster, records };
