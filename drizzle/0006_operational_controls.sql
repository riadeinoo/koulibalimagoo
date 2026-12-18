CREATE TABLE `requestBudgets` (
	`bucket` text PRIMARY KEY NOT NULL,
	`count` integer NOT NULL,
	`expires` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `operationEvents` (
	`id` text PRIMARY KEY NOT NULL,
	`occurred` integer NOT NULL,
	`operation` text NOT NULL,
	`outcome` text NOT NULL,
	`expires` integer NOT NULL
);
