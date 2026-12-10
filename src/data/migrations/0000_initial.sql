CREATE TABLE `bills` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`currency` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`tip_kind` text DEFAULT 'none' NOT NULL,
	`tip_value` integer
);
--> statement-breakpoint
CREATE TABLE `line_shares` (
	`line_id` text NOT NULL,
	`person_id` text NOT NULL,
	`shares` integer NOT NULL,
	PRIMARY KEY(`line_id`, `person_id`),
	FOREIGN KEY (`line_id`) REFERENCES `lines`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`person_id`) REFERENCES `people`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "line_shares_positive" CHECK("line_shares"."shares" > 0)
);
--> statement-breakpoint
CREATE TABLE `lines` (
	`id` text PRIMARY KEY NOT NULL,
	`bill_id` text NOT NULL,
	`description` text NOT NULL,
	`quantity` integer DEFAULT 1 NOT NULL,
	`total_cents` integer NOT NULL,
	`position` integer NOT NULL,
	FOREIGN KEY (`bill_id`) REFERENCES `bills`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "lines_quantity_positive" CHECK("lines"."quantity" > 0)
);
--> statement-breakpoint
CREATE INDEX `lines_bill_idx` ON `lines` (`bill_id`);--> statement-breakpoint
CREATE TABLE `people` (
	`id` text PRIMARY KEY NOT NULL,
	`bill_id` text NOT NULL,
	`name` text NOT NULL,
	`position` integer NOT NULL,
	FOREIGN KEY (`bill_id`) REFERENCES `bills`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `people_bill_idx` ON `people` (`bill_id`);