CREATE TABLE `messages` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`game` integer NOT NULL,
	`author` integer NOT NULL,
	`sent` integer NOT NULL,
	`body` text NOT NULL,
	`status` integer NOT NULL,
	`quick` integer
);
--> statement-breakpoint
CREATE TABLE `results` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`game` integer NOT NULL,
	`player` integer NOT NULL,
	`purple` integer NOT NULL,
	`green` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `result` ON `results` (`game`,`player`);--> statement-breakpoint
ALTER TABLE `games` ADD `host` integer;--> statement-breakpoint
ALTER TABLE `games` ADD `pending` integer;--> statement-breakpoint
ALTER TABLE `games` ADD `finished` integer;--> statement-breakpoint
ALTER TABLE `players` ADD `name` text;--> statement-breakpoint
ALTER TABLE `players` ADD `accepted` integer;--> statement-breakpoint
ALTER TABLE `players` ADD `version` text;--> statement-breakpoint
ALTER TABLE `players` ADD `checked` integer;--> statement-breakpoint
ALTER TABLE `spots` ADD `side` integer;