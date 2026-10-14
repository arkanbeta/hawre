CREATE TABLE `game_access_keys` (
	`key_hash` text PRIMARY KEY NOT NULL,
	`game_id` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`game_id`) REFERENCES `games`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `access_keys_game` ON `game_access_keys` (`game_id`);--> statement-breakpoint
CREATE TABLE `game_managers` (
	`game_id` text NOT NULL,
	`session_hash` text NOT NULL,
	`created_at` integer NOT NULL,
	PRIMARY KEY(`game_id`, `session_hash`),
	FOREIGN KEY (`game_id`) REFERENCES `games`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `managers_session` ON `game_managers` (`session_hash`);