CREATE TABLE `divisions` (
	`id` char(36) NOT NULL DEFAULT (UUID()),
	`name` varchar(100) NOT NULL,
	`description` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`deleted_at` timestamp,
	CONSTRAINT `divisions_id` PRIMARY KEY(`id`),
	CONSTRAINT `divisions_name_unique` UNIQUE(`name`)
);
--> statement-breakpoint
CREATE TABLE `logs` (
	`id` char(36) NOT NULL DEFAULT (UUID()),
	`loggable_id` char(36) NOT NULL,
	`loggable_type` enum('divisions','users','missions','mission_assignments','mission_resignations') NOT NULL,
	`action` enum('user_login','user_logout','user_connected','user_disconnected','mission_created','mission_updated','mission_deleted','mission_completed','mission_clotured','mission_cancelled','mission_reactivated','mission_assigned','mission_unassigned','mission_resigned','user_created','user_updated','user_deleted','division_created','division_updated','division_deleted') NOT NULL,
	`description` text,
	`user_id` char(36),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `mission_assignments` (
	`id` char(36) NOT NULL DEFAULT (UUID()),
	`mission_id` char(36) NOT NULL,
	`user_id` char(36) NOT NULL,
	`assigned_by` char(36) NOT NULL,
	`is_done` boolean NOT NULL DEFAULT false,
	`done_at` timestamp,
	`assigned_at` timestamp NOT NULL DEFAULT (now()),
	`unassigned_at` timestamp,
	`resigned_at` timestamp,
	`reason` text,
	`deleted_at` timestamp,
	CONSTRAINT `mission_assignments_id` PRIMARY KEY(`id`),
	CONSTRAINT `active_assignment_unique` UNIQUE(`mission_id`,`user_id`)
);
--> statement-breakpoint
CREATE TABLE `mission_resignations` (
	`id` char(36) NOT NULL DEFAULT (UUID()),
	`mission_id` char(36) NOT NULL,
	`from_user_id` char(36) NOT NULL,
	`to_user_id` char(36) NOT NULL,
	`resigned_by` char(36) NOT NULL,
	`reason` text,
	`notes` text,
	`resigned_at` timestamp NOT NULL DEFAULT (now()),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`deleted_at` timestamp,
	CONSTRAINT `mission_resignations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `missions` (
	`id` char(36) NOT NULL DEFAULT (UUID()),
	`title` varchar(255) NOT NULL,
	`description` text,
	`status` enum('en_cours','terminee','annulee','cloturee') NOT NULL DEFAULT 'en_cours',
	`priority` enum('urgent','normal','faible') NOT NULL DEFAULT 'normal',
	`due_date` timestamp,
	`solution` text,
	`order_index` bigint DEFAULT 0,
	`parent_mission_id` char(36),
	`division_id` char(36) NOT NULL,
	`created_by` char(36) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`deleted_at` timestamp,
	`completed_at` timestamp,
	`clotured_at` timestamp,
	`satisfaction` enum('satisfait','moyen','non_satisfait'),
	`satisfaction_comment` text,
	`satisfied_by` char(36),
	`satisfied_at` timestamp,
	CONSTRAINT `missions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` char(36) NOT NULL DEFAULT (UUID()),
	`user_id` char(36) NOT NULL,
	`category` enum('mission','assignment','resignation','deadline','system','mention','comment') NOT NULL,
	`action_type` enum('mission_assigned','mission_unassigned','mission_resigned','mission_completed','mission_clotured','mission_cancelled','mission_reactivated','mission_updated','mission_created','mission_deleted','mission_due_soon','mission_overdue','mission_satisfaction_request','user_mentioned','user_assigned_as_assigner','system_maintenance','system_error') NOT NULL,
	`priority` enum('urgent','haute','moyenne','basse') NOT NULL DEFAULT 'moyenne',
	`title` varchar(255) NOT NULL,
	`short_message` varchar(500) NOT NULL,
	`detailed_message` text,
	`action_link` varchar(500),
	`action_label` varchar(100),
	`secondary_action_link` varchar(500),
	`secondary_action_label` varchar(100),
	`metadata` text,
	`related_mission_id` char(36),
	`related_user_id` char(36),
	`related_assignment_id` char(36),
	`related_division_id` char(36),
	`is_read` boolean NOT NULL DEFAULT false,
	`is_archived` boolean NOT NULL DEFAULT false,
	`is_dismissed` boolean NOT NULL DEFAULT false,
	`read_at` timestamp,
	`archived_at` timestamp,
	`expires_at` timestamp,
	`sent_by` char(36),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `notifications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` char(36) NOT NULL DEFAULT (UUID()),
	`full_name` text NOT NULL,
	`email` varchar(255) NOT NULL,
	`password` varchar(255) NOT NULL,
	`role` enum('super_admin','admin','employe') NOT NULL DEFAULT 'employe',
	`division_id` char(36),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`deleted_at` timestamp,
	`last_login_at` timestamp,
	`last_logout_at` timestamp,
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_email_unique` UNIQUE(`email`)
);
--> statement-breakpoint
ALTER TABLE `logs` ADD CONSTRAINT `fk_logs_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `mission_assignments` ADD CONSTRAINT `fk_assignments_mission` FOREIGN KEY (`mission_id`) REFERENCES `missions`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `mission_assignments` ADD CONSTRAINT `fk_assignments_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `mission_assignments` ADD CONSTRAINT `fk_assignments_assigner` FOREIGN KEY (`assigned_by`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `mission_resignations` ADD CONSTRAINT `fk_resignations_mission` FOREIGN KEY (`mission_id`) REFERENCES `missions`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `mission_resignations` ADD CONSTRAINT `fk_resignations_from_user` FOREIGN KEY (`from_user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `mission_resignations` ADD CONSTRAINT `fk_resignations_to_user` FOREIGN KEY (`to_user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `mission_resignations` ADD CONSTRAINT `fk_resignations_resigned_by` FOREIGN KEY (`resigned_by`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `missions` ADD CONSTRAINT `fk_missions_parent` FOREIGN KEY (`parent_mission_id`) REFERENCES `missions`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `missions` ADD CONSTRAINT `fk_missions_division` FOREIGN KEY (`division_id`) REFERENCES `divisions`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `missions` ADD CONSTRAINT `fk_missions_creator` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `missions` ADD CONSTRAINT `fk_missions_satisfied_by` FOREIGN KEY (`satisfied_by`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `notifications` ADD CONSTRAINT `fk_notifications_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `notifications` ADD CONSTRAINT `fk_notifications_sent_by` FOREIGN KEY (`sent_by`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `notifications` ADD CONSTRAINT `fk_notifications_mission` FOREIGN KEY (`related_mission_id`) REFERENCES `missions`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `notifications` ADD CONSTRAINT `fk_notifications_related_user` FOREIGN KEY (`related_user_id`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `notifications` ADD CONSTRAINT `fk_notifications_assignment` FOREIGN KEY (`related_assignment_id`) REFERENCES `mission_assignments`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `notifications` ADD CONSTRAINT `fk_notifications_division` FOREIGN KEY (`related_division_id`) REFERENCES `divisions`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `users` ADD CONSTRAINT `fk_users_division` FOREIGN KEY (`division_id`) REFERENCES `divisions`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `name_index` ON `divisions` (`name`);--> statement-breakpoint
CREATE INDEX `deleted_at_index` ON `divisions` (`deleted_at`);--> statement-breakpoint
CREATE INDEX `loggable_id_index` ON `logs` (`loggable_id`);--> statement-breakpoint
CREATE INDEX `loggable_type_index` ON `logs` (`loggable_type`);--> statement-breakpoint
CREATE INDEX `loggable_lookup_index` ON `logs` (`loggable_type`,`loggable_id`);--> statement-breakpoint
CREATE INDEX `action_index` ON `logs` (`action`);--> statement-breakpoint
CREATE INDEX `user_id_index` ON `logs` (`user_id`);--> statement-breakpoint
CREATE INDEX `created_at_index` ON `logs` (`created_at`);--> statement-breakpoint
CREATE INDEX `mission_id_index` ON `mission_assignments` (`mission_id`);--> statement-breakpoint
CREATE INDEX `user_id_index` ON `mission_assignments` (`user_id`);--> statement-breakpoint
CREATE INDEX `assigned_by_index` ON `mission_assignments` (`assigned_by`);--> statement-breakpoint
CREATE INDEX `is_done_index` ON `mission_assignments` (`is_done`);--> statement-breakpoint
CREATE INDEX `assigned_at_index` ON `mission_assignments` (`assigned_at`);--> statement-breakpoint
CREATE INDEX `deleted_at_index` ON `mission_assignments` (`deleted_at`);--> statement-breakpoint
CREATE INDEX `mission_user_active_index` ON `mission_assignments` (`mission_id`,`user_id`);--> statement-breakpoint
CREATE INDEX `mission_id_index` ON `mission_resignations` (`mission_id`);--> statement-breakpoint
CREATE INDEX `from_user_id_index` ON `mission_resignations` (`from_user_id`);--> statement-breakpoint
CREATE INDEX `to_user_id_index` ON `mission_resignations` (`to_user_id`);--> statement-breakpoint
CREATE INDEX `resigned_by_index` ON `mission_resignations` (`resigned_by`);--> statement-breakpoint
CREATE INDEX `resigned_at_index` ON `mission_resignations` (`resigned_at`);--> statement-breakpoint
CREATE INDEX `deleted_at_index` ON `mission_resignations` (`deleted_at`);--> statement-breakpoint
CREATE INDEX `division_id_index` ON `missions` (`division_id`);--> statement-breakpoint
CREATE INDEX `created_by_index` ON `missions` (`created_by`);--> statement-breakpoint
CREATE INDEX `satisfied_by_index` ON `missions` (`satisfied_by`);--> statement-breakpoint
CREATE INDEX `status_index` ON `missions` (`status`);--> statement-breakpoint
CREATE INDEX `priority_index` ON `missions` (`priority`);--> statement-breakpoint
CREATE INDEX `satisfaction_index` ON `missions` (`satisfaction`);--> statement-breakpoint
CREATE INDEX `created_at_index` ON `missions` (`created_at`);--> statement-breakpoint
CREATE INDEX `deleted_at_index` ON `missions` (`deleted_at`);--> statement-breakpoint
CREATE INDEX `parent_mission_id_index` ON `missions` (`parent_mission_id`);--> statement-breakpoint
CREATE INDEX `order_index_index` ON `missions` (`order_index`);--> statement-breakpoint
CREATE INDEX `status_division_index` ON `missions` (`status`,`division_id`);--> statement-breakpoint
CREATE INDEX `parent_mission_status_index` ON `missions` (`parent_mission_id`,`status`);--> statement-breakpoint
CREATE INDEX `user_id_index` ON `notifications` (`user_id`);--> statement-breakpoint
CREATE INDEX `user_unread_index` ON `notifications` (`user_id`,`is_read`);--> statement-breakpoint
CREATE INDEX `user_unarchived_index` ON `notifications` (`user_id`,`is_archived`);--> statement-breakpoint
CREATE INDEX `user_priority_index` ON `notifications` (`user_id`,`priority`);--> statement-breakpoint
CREATE INDEX `category_index` ON `notifications` (`category`);--> statement-breakpoint
CREATE INDEX `action_type_index` ON `notifications` (`action_type`);--> statement-breakpoint
CREATE INDEX `created_at_index` ON `notifications` (`created_at`);--> statement-breakpoint
CREATE INDEX `expires_at_index` ON `notifications` (`expires_at`);--> statement-breakpoint
CREATE INDEX `related_mission_index` ON `notifications` (`related_mission_id`);--> statement-breakpoint
CREATE INDEX `related_user_index` ON `notifications` (`related_user_id`);--> statement-breakpoint
CREATE INDEX `user_created_at_index` ON `notifications` (`user_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `role_index` ON `users` (`role`);--> statement-breakpoint
CREATE INDEX `division_id_index` ON `users` (`division_id`);--> statement-breakpoint
CREATE INDEX `email_index` ON `users` (`email`);--> statement-breakpoint
CREATE INDEX `deleted_at_index` ON `users` (`deleted_at`);--> statement-breakpoint
CREATE INDEX `last_login_at_index` ON `users` (`last_login_at`);