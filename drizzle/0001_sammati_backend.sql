CREATE TABLE IF NOT EXISTS `sm_users` (
  `id` varchar(36) NOT NULL,
  `name` varchar(160) NOT NULL,
  `email` varchar(320) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `platform_role` varchar(32) NOT NULL DEFAULT 'user',
  `locale` varchar(16) NOT NULL DEFAULT 'en',
  `failed_logins` int NOT NULL DEFAULT 0,
  `locked_until` timestamp NULL,
  `created_at` timestamp NOT NULL DEFAULT (now()),
  `updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `sm_users_email_unique` (`email`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `sm_organizations` (
  `id` varchar(36) NOT NULL,
  `name` varchar(180) NOT NULL,
  `legal_name` varchar(240) NOT NULL,
  `slug` varchar(120) NOT NULL,
  `sector` varchar(120) NOT NULL,
  `size_band` varchar(32) NOT NULL DEFAULT 'small',
  `children_service` boolean NOT NULL DEFAULT false,
  `third_schedule_class` varchar(32),
  `significant_data_fiduciary` boolean NOT NULL DEFAULT false,
  `grievance_contact` text,
  `internal_request_target_days` int NOT NULL DEFAULT 30,
  `created_at` timestamp NOT NULL DEFAULT (now()),
  `updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `sm_org_slug_unique` (`slug`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `sm_memberships` (
  `id` varchar(36) NOT NULL,
  `user_id` varchar(36) NOT NULL,
  `org_id` varchar(36) NOT NULL,
  `role` varchar(32) NOT NULL,
  `status` varchar(16) NOT NULL DEFAULT 'active',
  `created_at` timestamp NOT NULL DEFAULT (now()),
  `updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `sm_membership_user_org_unique` (`user_id`, `org_id`),
  KEY `sm_membership_org_idx` (`org_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `sm_sessions` (
  `id` varchar(36) NOT NULL,
  `user_id` varchar(36) NOT NULL,
  `org_id` varchar(36) NOT NULL,
  `token_hash` varchar(64) NOT NULL,
  `expires_at` timestamp NOT NULL,
  `ip` varchar(64),
  `user_agent` varchar(255),
  `created_at` timestamp NOT NULL DEFAULT (now()),
  `updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `sm_session_token_unique` (`token_hash`),
  KEY `sm_session_user_idx` (`user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `sm_password_resets` (
  `id` varchar(36) NOT NULL,
  `user_id` varchar(36) NOT NULL,
  `token_hash` varchar(64) NOT NULL,
  `expires_at` timestamp NOT NULL,
  `used_at` timestamp NULL,
  `created_at` timestamp NOT NULL DEFAULT (now()),
  PRIMARY KEY (`id`),
  UNIQUE KEY `sm_password_reset_token_unique` (`token_hash`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `sm_resources` (
  `id` varchar(36) NOT NULL,
  `org_id` varchar(36) NOT NULL,
  `kind` varchar(48) NOT NULL,
  `title` varchar(240) NOT NULL,
  `description` text,
  `status` varchar(48) NOT NULL DEFAULT 'draft',
  `source` varchar(160),
  `data` longtext NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT (now()),
  `updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `sm_resources_org_kind_idx` (`org_id`, `kind`),
  KEY `sm_resources_org_idx` (`org_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `sm_consent_events` (
  `id` varchar(36) NOT NULL,
  `org_id` varchar(36) NOT NULL,
  `property_id` varchar(36) NOT NULL,
  `principal_hash` varchar(64) NOT NULL,
  `principal_mask` varchar(160) NOT NULL,
  `event` varchar(16) NOT NULL,
  `purposes` longtext NOT NULL,
  `notice_version` varchar(32) NOT NULL,
  `language` varchar(16) NOT NULL,
  `channel` varchar(32) NOT NULL,
  `ip_prefix` varchar(64),
  `at` timestamp NOT NULL DEFAULT (now()),
  `prev_hash` varchar(64) NOT NULL,
  `hash` varchar(64) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `sm_consent_hash_unique` (`hash`),
  KEY `sm_consent_property_at_idx` (`property_id`, `at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `sm_law_packs` (
  `id` varchar(36) NOT NULL,
  `version` varchar(32) NOT NULL,
  `status` varchar(16) NOT NULL DEFAULT 'published',
  `published_at` timestamp NULL,
  `notes` text,
  `created_at` timestamp NOT NULL DEFAULT (now()),
  PRIMARY KEY (`id`),
  UNIQUE KEY `sm_law_pack_version_unique` (`version`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `sm_obligations` (
  `id` varchar(36) NOT NULL,
  `pack_id` varchar(36) NOT NULL,
  `code` varchar(64) NOT NULL,
  `title` varchar(240) NOT NULL,
  `summary` text NOT NULL,
  `source_ref` varchar(80) NOT NULL,
  `effective_date` varchar(32) NOT NULL,
  `applies_when` longtext NOT NULL,
  `weight` int NOT NULL DEFAULT 1,
  `evidence_hint` text,
  PRIMARY KEY (`id`),
  UNIQUE KEY `sm_obligation_pack_code_unique` (`pack_id`, `code`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `sm_audit_log` (
  `id` varchar(36) NOT NULL,
  `org_id` varchar(36),
  `user_id` varchar(36),
  `action` varchar(120) NOT NULL,
  `resource_kind` varchar(48),
  `resource_id` varchar(36),
  `metadata` longtext NOT NULL,
  `ip` varchar(64),
  `created_at` timestamp NOT NULL DEFAULT (now()),
  PRIMARY KEY (`id`),
  KEY `sm_audit_org_at_idx` (`org_id`, `created_at`)
);
