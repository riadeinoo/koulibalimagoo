CREATE TABLE `games` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`venue` integer NOT NULL,
	`start` integer NOT NULL,
	`fee` integer NOT NULL,
	`level` integer NOT NULL,
	`size` integer NOT NULL,
	`cancel` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `players` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`uid` text NOT NULL,
	`code` text NOT NULL,
	`status` integer NOT NULL,
	`base` integer NOT NULL,
	`created` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `players_uid_unique` ON `players` (`uid`);--> statement-breakpoint
CREATE UNIQUE INDEX `players_code_unique` ON `players` (`code`);--> statement-breakpoint
CREATE TABLE `reports` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`game` integer NOT NULL,
	`author` integer NOT NULL,
	`target` integer NOT NULL,
	`reason` integer NOT NULL,
	`closed` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `flag` ON `reports` (`game`,`author`,`target`);--> statement-breakpoint
CREATE TABLE `reviews` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`game` integer NOT NULL,
	`author` integer NOT NULL,
	`recipient` integer NOT NULL,
	`scores` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `vote` ON `reviews` (`game`,`author`,`recipient`);--> statement-breakpoint
CREATE TABLE `spots` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`game` integer NOT NULL,
	`player` integer NOT NULL,
	`present` integer DEFAULT 0 NOT NULL,
	`rating` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `seat` ON `spots` (`game`,`player`);