import { boolean, doublePrecision, integer, pgTable, real, serial, text, timestamp } from "drizzle-orm/pg-core";

export const LEAD_STATUSES = ["novo", "contatado", "respondeu", "proposta", "fechado", "perdido"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const leads = pgTable("leads", {
  id: serial("id").primaryKey(),
  placeId: text("place_id").notNull().unique(),
  name: text("name").notNull(),
  segment: text("segment").notNull(),
  primaryType: text("primary_type"),
  neighborhood: text("neighborhood"),
  city: text("city"),
  state: text("state"),
  country: text("country"),
  address: text("address"),
  lat: doublePrecision("lat"),
  lng: doublePrecision("lng"),
  phone: text("phone"),
  website: text("website"),
  googleMapsUri: text("google_maps_uri"),
  rating: real("rating"),
  ratingCount: integer("rating_count"),
  siteStatus: text("site_status").notNull().default("pendente"),
  https: boolean("https"),
  emails: text("emails").array().notNull().default([]),
  instagram: text("instagram"),
  facebook: text("facebook"),
  score: integer("score").notNull().default(0),
  band: text("band").notNull().default("baixa"),
  status: text("status").notNull().default("novo"),
  notes: text("notes").notNull().default(""),
  isDemo: boolean("is_demo").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const savedSearches = pgTable("saved_searches", {
  id: serial("id").primaryKey(),
  segment: text("segment").notNull(),
  country: text("country").notNull(),
  state: text("state"),
  city: text("city"),
  neighborhood: text("neighborhood"),
  active: boolean("active").notNull().default(true),
  lastRunAt: timestamp("last_run_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const usage = pgTable("usage", {
  month: text("month").primaryKey(),
  calls: integer("calls").notNull().default(0),
});

export type Lead = typeof leads.$inferSelect;
export type SavedSearch = typeof savedSearches.$inferSelect;
