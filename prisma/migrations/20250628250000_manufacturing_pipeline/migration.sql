-- Migration 008: Manufacturing pipeline (optimization, cutlist, CNC) — Phase 4

CREATE TABLE `optimization_runs` (
    `id` VARCHAR(191) NOT NULL,
    `org_id` VARCHAR(191) NOT NULL,
    `project_id` VARCHAR(191) NOT NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'pending',
    `algorithm` VARCHAR(20) NOT NULL DEFAULT 'guillotine',
    `kerf_mm` DECIMAL(5, 2) NOT NULL DEFAULT 3,
    `sheet_length_mm` DECIMAL(10, 2) NOT NULL DEFAULT 2440,
    `sheet_width_mm` DECIMAL(10, 2) NOT NULL DEFAULT 1220,
    `waste_pct` DECIMAL(5, 2) NULL,
    `started_at` DATETIME(3) NULL,
    `completed_at` DATETIME(3) NULL,
    `error_message` TEXT NULL,
    `created_by` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    INDEX `optimization_runs_org_id_project_id_idx`(`org_id`, `project_id`),
    INDEX `optimization_runs_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `sheet_layout_items` (
    `id` VARCHAR(191) NOT NULL,
    `org_id` VARCHAR(191) NOT NULL,
    `optimization_run_id` VARCHAR(191) NOT NULL,
    `sheet_index` INTEGER NOT NULL,
    `panel_id` VARCHAR(191) NOT NULL,
    `x_mm` DECIMAL(10, 2) NOT NULL,
    `y_mm` DECIMAL(10, 2) NOT NULL,
    `rotated` BOOLEAN NOT NULL DEFAULT false,
    `placed_length_mm` DECIMAL(10, 2) NOT NULL,
    `placed_width_mm` DECIMAL(10, 2) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX `sheet_layout_items_optimization_run_id_idx`(`optimization_run_id`),
    INDEX `sheet_layout_items_panel_id_idx`(`panel_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `cutlist_items` (
    `id` VARCHAR(191) NOT NULL,
    `org_id` VARCHAR(191) NOT NULL,
    `optimization_run_id` VARCHAR(191) NOT NULL,
    `panel_id` VARCHAR(191) NOT NULL,
    `sheet_index` INTEGER NOT NULL,
    `cut_sequence` INTEGER NOT NULL,
    `panel_role` VARCHAR(20) NOT NULL,
    `length_mm` DECIMAL(10, 2) NOT NULL,
    `width_mm` DECIMAL(10, 2) NOT NULL,
    `thickness_mm` DECIMAL(10, 2) NOT NULL,
    `material_name` VARCHAR(255) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX `cutlist_items_optimization_run_id_idx`(`optimization_run_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `cnc_metadata` (
    `id` VARCHAR(191) NOT NULL,
    `org_id` VARCHAR(191) NOT NULL,
    `optimization_run_id` VARCHAR(191) NOT NULL,
    `machine_profile` VARCHAR(50) NOT NULL DEFAULT 'generic-router-v1',
    `validation_passed` BOOLEAN NOT NULL DEFAULT false,
    `validation_errors` JSON NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    UNIQUE INDEX `cnc_metadata_optimization_run_id_key`(`optimization_run_id`),
    INDEX `cnc_metadata_org_id_idx`(`org_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `export_artifacts` (
    `id` VARCHAR(191) NOT NULL,
    `org_id` VARCHAR(191) NOT NULL,
    `optimization_run_id` VARCHAR(191) NOT NULL,
    `artifact_type` VARCHAR(20) NOT NULL,
    `storage_key` VARCHAR(500) NOT NULL,
    `file_name` VARCHAR(255) NOT NULL,
    `mime_type` VARCHAR(100) NOT NULL,
    `expires_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX `export_artifacts_optimization_run_id_idx`(`optimization_run_id`),
    INDEX `export_artifacts_org_id_idx`(`org_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `optimization_runs` ADD CONSTRAINT `optimization_runs_project_id_fkey` FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `sheet_layout_items` ADD CONSTRAINT `sheet_layout_items_optimization_run_id_fkey` FOREIGN KEY (`optimization_run_id`) REFERENCES `optimization_runs`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `sheet_layout_items` ADD CONSTRAINT `sheet_layout_items_panel_id_fkey` FOREIGN KEY (`panel_id`) REFERENCES `panels`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `cutlist_items` ADD CONSTRAINT `cutlist_items_optimization_run_id_fkey` FOREIGN KEY (`optimization_run_id`) REFERENCES `optimization_runs`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `cutlist_items` ADD CONSTRAINT `cutlist_items_panel_id_fkey` FOREIGN KEY (`panel_id`) REFERENCES `panels`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `cnc_metadata` ADD CONSTRAINT `cnc_metadata_optimization_run_id_fkey` FOREIGN KEY (`optimization_run_id`) REFERENCES `optimization_runs`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `export_artifacts` ADD CONSTRAINT `export_artifacts_optimization_run_id_fkey` FOREIGN KEY (`optimization_run_id`) REFERENCES `optimization_runs`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
