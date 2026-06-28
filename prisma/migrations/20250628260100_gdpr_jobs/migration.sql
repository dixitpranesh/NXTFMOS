-- Migration 010: GDPR jobs + user lockout — Phase 5

ALTER TABLE `users` ADD COLUMN `locked_at` DATETIME(3) NULL;

CREATE TABLE `gdpr_jobs` (
    `id` VARCHAR(191) NOT NULL,
    `org_id` VARCHAR(191) NOT NULL,
    `job_type` VARCHAR(20) NOT NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'pending',
    `storage_key` VARCHAR(500) NULL,
    `file_name` VARCHAR(255) NULL,
    `error_message` TEXT NULL,
    `requested_by` VARCHAR(191) NULL,
    `expires_at` DATETIME(3) NULL,
    `completed_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    INDEX `gdpr_jobs_org_id_job_type_idx`(`org_id`, `job_type`),
    INDEX `gdpr_jobs_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `gdpr_jobs` ADD CONSTRAINT `gdpr_jobs_org_id_fkey` FOREIGN KEY (`org_id`) REFERENCES `organizations`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
