-- Migration 003: Spatial core (projects, spatial_nodes) — Phase 1

CREATE TABLE `projects` (
    `id` VARCHAR(191) NOT NULL,
    `org_id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(255) NOT NULL,
    `quote_status` VARCHAR(50) NOT NULL DEFAULT 'draft',
    `edit_locked` BOOLEAN NOT NULL DEFAULT false,
    `created_by` VARCHAR(191) NOT NULL,
    `version` INTEGER NOT NULL DEFAULT 1,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `deleted_at` DATETIME(3) NULL,
    INDEX `projects_org_id_idx`(`org_id`),
    INDEX `projects_org_id_quote_status_idx`(`org_id`, `quote_status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `spatial_nodes` (
    `id` VARCHAR(191) NOT NULL,
    `org_id` VARCHAR(191) NOT NULL,
    `project_id` VARCHAR(191) NOT NULL,
    `parent_id` VARCHAR(191) NULL,
    `node_type` VARCHAR(20) NOT NULL,
    `geometry` JSON NOT NULL,
    `attachment_ref_v3` VARCHAR(255) NULL,
    `metadata` JSON NOT NULL,
    `version` INTEGER NOT NULL DEFAULT 1,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    INDEX `spatial_nodes_org_id_project_id_idx`(`org_id`, `project_id`),
    INDEX `spatial_nodes_parent_id_idx`(`parent_id`),
    INDEX `spatial_nodes_node_type_idx`(`node_type`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `projects` ADD CONSTRAINT `projects_org_id_fkey` FOREIGN KEY (`org_id`) REFERENCES `organizations`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `spatial_nodes` ADD CONSTRAINT `spatial_nodes_project_id_fkey` FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `spatial_nodes` ADD CONSTRAINT `spatial_nodes_parent_id_fkey` FOREIGN KEY (`parent_id`) REFERENCES `spatial_nodes`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
