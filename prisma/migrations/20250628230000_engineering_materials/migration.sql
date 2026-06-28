-- Migration 004: Engineering materials (Phase 2)

CREATE TABLE `global_materials` (
    `id` VARCHAR(191) NOT NULL,
    `code` VARCHAR(100) NOT NULL,
    `name` VARCHAR(255) NOT NULL,
    `density` DECIMAL(10, 4) NULL,
    `laminate_thickness` DECIMAL(10, 2) NULL,
    `base_rate` DECIMAL(12, 2) NOT NULL,
    `metadata` JSON NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    UNIQUE INDEX `global_materials_code_key`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `materials` (
    `id` VARCHAR(191) NOT NULL,
    `org_id` VARCHAR(191) NOT NULL,
    `global_material_id` VARCHAR(191) NULL,
    `name` VARCHAR(255) NOT NULL,
    `override_rate` DECIMAL(12, 2) NULL,
    `override_metadata` JSON NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    INDEX `materials_org_id_idx`(`org_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `material_inventory` (
    `id` VARCHAR(191) NOT NULL,
    `org_id` VARCHAR(191) NOT NULL,
    `material_id` VARCHAR(191) NOT NULL,
    `sheet_length` DECIMAL(10, 2) NOT NULL DEFAULT 2440,
    `sheet_width` DECIMAL(10, 2) NOT NULL DEFAULT 1220,
    `quantity` INTEGER NOT NULL DEFAULT 0,
    `reorder_level` INTEGER NOT NULL DEFAULT 10,
    `updated_at` DATETIME(3) NOT NULL,
    UNIQUE INDEX `material_inventory_org_id_material_id_key`(`org_id`, `material_id`),
    INDEX `material_inventory_org_id_idx`(`org_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `materials` ADD CONSTRAINT `materials_org_id_fkey` FOREIGN KEY (`org_id`) REFERENCES `organizations`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `materials` ADD CONSTRAINT `materials_global_material_id_fkey` FOREIGN KEY (`global_material_id`) REFERENCES `global_materials`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `material_inventory` ADD CONSTRAINT `material_inventory_material_id_fkey` FOREIGN KEY (`material_id`) REFERENCES `materials`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
