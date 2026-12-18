ALTER TABLE `players` ADD `teamId` integer;--> statement-breakpoint
ALTER TABLE `players` ADD `teamName` text;--> statement-breakpoint
ALTER TABLE `players` ADD `invite` text;--> statement-breakpoint
ALTER TABLE `players` ADD `ranked` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `players_invite_unique` ON `players` (`invite`);