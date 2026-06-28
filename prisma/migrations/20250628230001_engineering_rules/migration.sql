-- Migration 005: Engineering rules (Phase 2)

CREATE TABLE `global_rule_catalog` (
    `id` VARCHAR(191) NOT NULL,
    `furniture_type` VARCHAR(100) NOT NULL,
    `display_name` VARCHAR(255) NOT NULL,
    `manufacturing_rule_json` JSON NOT NULL,
    `schema_version` VARCHAR(20) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    UNIQUE INDEX `global_rule_catalog_furniture_type_key`(`furniture_type`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `rule_registries` (
    `id` VARCHAR(191) NOT NULL,
    `org_id` VARCHAR(191) NULL,
    `furniture_type` VARCHAR(100) NOT NULL,
    `manufacturing_rule_json` JSON NOT NULL,
    `schema_version` VARCHAR(20) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    INDEX `rule_registries_org_id_furniture_type_idx`(`org_id`, `furniture_type`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `hardware_catalog` (
    `id` VARCHAR(191) NOT NULL,
    `org_id` VARCHAR(191) NULL,
    `sku` VARCHAR(100) NOT NULL,
    `name` VARCHAR(255) NOT NULL,
    `unit_rate` DECIMAL(12, 2) NOT NULL,
    `metadata` JSON NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    INDEX `hardware_catalog_org_id_idx`(`org_id`),
    INDEX `hardware_catalog_sku_idx`(`sku`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `billing_matrices` (
    `id` VARCHAR(191) NOT NULL,
    `org_id` VARCHAR(191) NULL,
    `name` VARCHAR(100) NOT NULL,
    `margin_multiplier` DECIMAL(6, 4) NOT NULL,
    `gst_rate_percent` DECIMAL(5, 2) NOT NULL,
    `labor_rate_per_sqft` DECIMAL(12, 2) NULL,
    `matrix_json` JSON NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    INDEX `billing_matrices_org_id_idx`(`org_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
