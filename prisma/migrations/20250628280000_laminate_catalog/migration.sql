-- CreateTable
CREATE TABLE `laminate_catalog` (
    `id` VARCHAR(100) NOT NULL,
    `catalog_source` VARCHAR(50) NOT NULL DEFAULT 'greenlam',
    `brand` VARCHAR(100) NOT NULL,
    `catalog` VARCHAR(255) NOT NULL,
    `collection` VARCHAR(255) NOT NULL DEFAULT '',
    `code` VARCHAR(50) NOT NULL,
    `name` VARCHAR(255) NOT NULL,
    `finish_type` VARCHAR(20) NULL,
    `page_number` INTEGER NULL,
    `source_pdf` VARCHAR(255) NULL,
    `primary_image_path` VARCHAR(512) NOT NULL,
    `images` JSON NOT NULL,
    `material_type` VARCHAR(50) NOT NULL DEFAULT 'Laminate',
    `status` VARCHAR(20) NOT NULL DEFAULT 'active',
    `metadata` JSON NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `laminate_catalog_brand_idx`(`brand`),
    INDEX `laminate_catalog_catalog_idx`(`catalog`),
    INDEX `laminate_catalog_catalog_source_idx`(`catalog_source`),
    INDEX `laminate_catalog_finish_type_idx`(`finish_type`),
    INDEX `laminate_catalog_status_idx`(`status`),
    INDEX `laminate_catalog_name_idx`(`name`),
    INDEX `laminate_catalog_code_idx`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
