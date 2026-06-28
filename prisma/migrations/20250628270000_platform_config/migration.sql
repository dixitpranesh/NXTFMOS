-- Platform configuration entries for migrated legacy FMOS V2 data
CREATE TABLE `platform_config_entries` (
    `id` VARCHAR(191) NOT NULL,
    `config_key` VARCHAR(100) NOT NULL,
    `category` VARCHAR(50) NOT NULL,
    `version` VARCHAR(20) NOT NULL DEFAULT '1.0.0',
    `schema_version` VARCHAR(30) NOT NULL DEFAULT 'legacy_v2',
    `source_file` VARCHAR(255) NULL,
    `checksum` VARCHAR(64) NULL,
    `payload` JSON NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `platform_config_entries_config_key_key`(`config_key`),
    INDEX `platform_config_entries_category_idx`(`category`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
