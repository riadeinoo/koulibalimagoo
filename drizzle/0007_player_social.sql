ALTER TABLE `players` ADD `bio` text;--> statement-breakpoint
ALTER TABLE `players` ADD `preferredPosition` integer;--> statement-breakpoint
ALTER TABLE `games` ADD `visibility` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `games` ADD `code` text;--> statement-breakpoint
ALTER TABLE `spots` ADD `position` integer;--> statement-breakpoint
ALTER TABLE `reviews` ADD `comment` text;--> statement-breakpoint
CREATE UNIQUE INDEX games_invite ON games(code);
