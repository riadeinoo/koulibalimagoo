CREATE TABLE `lobbyPasses` (
	`game` integer PRIMARY KEY NOT NULL,
	`token` text NOT NULL,
	`expires` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `lobbyPasses_token_unique` ON `lobbyPasses` (`token`);--> statement-breakpoint
ALTER TABLE `games` ADD `checker` integer;