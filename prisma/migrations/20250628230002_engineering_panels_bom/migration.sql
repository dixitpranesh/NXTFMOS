-- Migration 006: Panels and BOM audit (Phase 2)

CREATE TABLE `panels` (
    `id` VARCHAR(191) NOT NULL,
    `org_id` VARCHAR(191) NOT NULL,
    `module_id` VARCHAR(191) NOT NULL,
    `panel_role` VARCHAR(20) NOT NULL,
    `length_mm` DECIMAL(10, 2) NOT NULL,
    `width_mm` DECIMAL(10, 2) NOT NULL,
    `thickness_mm` DECIMAL(10, 2) NOT NULL,
    `grain_vector` VARCHAR(20) NULL,
    `material_id` VARCHAR(191) NULL,
    `edge_band` JSON NOT NULL,
    `boring_points` JSON NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    INDEX `panels_module_id_idx`(`module_id`),
    INDEX `panels_org_id_idx`(`org_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `bom_audit_logs` (
    `id` VARCHAR(191) NOT NULL,
    `org_id` VARCHAR(191) NOT NULL,
    `project_id` VARCHAR(191) NOT NULL,
    `preview_hash` VARCHAR(128) NOT NULL,
    `server_hash` VARCHAR(128) NOT NULL,
    `has_discrepancy` BOOLEAN NOT NULL DEFAULT false,
    `details` JSON NULL,
    `created_by` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX `bom_audit_logs_org_id_project_id_idx`(`org_id`, `project_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `panels` ADD CONSTRAINT `panels_module_id_fkey` FOREIGN KEY (`module_id`) REFERENCES `spatial_nodes`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `panels` ADD CONSTRAINT `panels_material_id_fkey` FOREIGN KEY (`material_id`) REFERENCES `materials`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `bom_audit_logs` ADD CONSTRAINT `bom_audit_logs_org_id_fkey` FOREIGN KEY (`org_id`) REFERENCES `organizations`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
