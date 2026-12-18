import {
  sqliteTable as table,
  integer as int,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
export const players = table("players", {
  id: int().primaryKey({ autoIncrement: true }),
  teamId: int(),
  teamName: text(),
  invite: text().unique(),
  ranked: int().notNull().default(0),
  name: text(),
  bio: text(),
  preferredPosition: int(),
  accepted: int(),
  version: text(),
  checked: int(),
  cnieUntil: int(),
  checkedBy: int(),
  reviewer: int(),
  videoRequested: int(),
  videoAt: int(),
  videoHost: int(),
  meetCode: text(),
  checkMethod: text(),
  uid: text().notNull().unique(),
  code: text().notNull().unique(),
  status: int().notNull(),
  base: int().notNull(),
  created: int().notNull(),
});
export const games = table("games", {
  id: int().primaryKey({ autoIncrement: true }),
  host: int(),
  checker: int(),
  pending: int(),
  finished: int(),
  visibility: int().notNull().default(1),
  code: text().unique(),
  venue: int().notNull(),
  start: int().notNull(),
  fee: int().notNull(),
  level: int().notNull(),
  size: int().notNull(),
  cancel: int().notNull().default(0),
});
export const spots = table(
  "spots",
  {
    id: int().primaryKey({ autoIncrement: true }),
    game: int().notNull(),
    player: int().notNull(),
    side: int(),
    present: int().notNull().default(0),
    rating: int().notNull(),
    position: int(),
  },
  (t) => [uniqueIndex("seat").on(t.game, t.player)],
);
export const reviews = table(
  "reviews",
  {
    id: int().primaryKey({ autoIncrement: true }),
    game: int().notNull(),
    author: int().notNull(),
    recipient: int().notNull(),
    scores: text().notNull(),
    comment: text(),
  },
  (t) => [uniqueIndex("vote").on(t.game, t.author, t.recipient)],
);
export const reports = table(
  "reports",
  {
    id: int().primaryKey({ autoIncrement: true }),
    game: int().notNull(),
    author: int().notNull(),
    target: int().notNull(),
    reason: int().notNull(),
    closed: int().notNull().default(0),
  },
  (t) => [uniqueIndex("flag").on(t.game, t.author, t.target)],
);
export const results = table(
  "results",
  {
    id: int().primaryKey({ autoIncrement: true }),
    game: int().notNull(),
    player: int().notNull(),
    purple: int().notNull(),
    green: int().notNull(),
  },
  (t) => [uniqueIndex("result").on(t.game, t.player)],
);
export const messages = table("messages", {
  id: int().primaryKey({ autoIncrement: true }),
  game: int().notNull(),
  author: int().notNull(),
  sent: int().notNull(),
  body: text().notNull(),
  status: int().notNull(),
  quick: int(),
});

export const lobbyPasses = table("lobbyPasses", {
  game: int().primaryKey(),
  token: text().notNull().unique(),
  expires: int().notNull(),
});

export const budgets = table("requestBudgets", {
  bucket: text().primaryKey(),
  count: int().notNull(),
  expires: int().notNull(),
});
export const events = table("operationEvents", {
  id: text().primaryKey(),
  occurred: int().notNull(),
  operation: text().notNull(),
  outcome: text().notNull(),
  expires: int().notNull(),
});
