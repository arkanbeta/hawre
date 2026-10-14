CREATE TABLE `attempt_answers` (
	`attempt_id` text NOT NULL,
	`position` integer NOT NULL,
	`option_id` text NOT NULL,
	`matches` integer NOT NULL,
	`submitted_at` integer NOT NULL,
	PRIMARY KEY(`attempt_id`, `position`),
	FOREIGN KEY (`attempt_id`) REFERENCES `attempts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `attempts` (
	`id` text PRIMARY KEY NOT NULL,
	`game_id` text NOT NULL,
	`session_hash` text NOT NULL,
	`player_name` text NOT NULL,
	`created_at` integer NOT NULL,
	`finished_at` integer,
	FOREIGN KEY (`game_id`) REFERENCES `games`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `one_attempt_per_session` ON `attempts` (`game_id`,`session_hash`);--> statement-breakpoint
CREATE INDEX `attempts_game` ON `attempts` (`game_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `game_questions` (
	`game_id` text NOT NULL,
	`position` integer NOT NULL,
	`question_id` text NOT NULL,
	`prompt` text NOT NULL,
	`friend_prompt` text NOT NULL,
	`options_json` text NOT NULL,
	`correct_option` text NOT NULL,
	PRIMARY KEY(`game_id`, `position`),
	FOREIGN KEY (`game_id`) REFERENCES `games`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `game_question_once` ON `game_questions` (`game_id`,`question_id`);--> statement-breakpoint
CREATE TABLE `games` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`creator_name` text NOT NULL,
	`question_count` integer NOT NULL,
	`content_version` text NOT NULL,
	`create_key` text NOT NULL,
	`payload_hash` text NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`created_at` integer NOT NULL,
	`expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `games_create_once` ON `games` (`owner_id`,`create_key`);--> statement-breakpoint
CREATE INDEX `games_owner` ON `games` (`owner_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `games_expiry` ON `games` (`expires_at`);--> statement-breakpoint
CREATE TABLE `rate_limits` (
	`key` text PRIMARY KEY NOT NULL,
	`hits` integer NOT NULL,
	`expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `rate_expiry` ON `rate_limits` (`expires_at`);