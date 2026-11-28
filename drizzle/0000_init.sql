CREATE TABLE `cvs` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`kind` text DEFAULT 'master' NOT NULL,
	`parent_id` text,
	`note` text DEFAULT '' NOT NULL,
	`data` text NOT NULL,
	`design` text NOT NULL,
	`source_name` text,
	`source_text` text,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`parent_id`) REFERENCES `cvs`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `cvs_parent_idx` ON `cvs` (`parent_id`);--> statement-breakpoint
CREATE INDEX `cvs_updated_idx` ON `cvs` (`updated_at`);