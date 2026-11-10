-- Ficha de cada app del catálogo (destacada, información ampliada y opciones
-- de pedido), combos de streaming y detalle de los eventos de métricas.
-- scripts/setup-db.cjs la aplica una sola vez.
ALTER TABLE `platforms` ADD COLUMN `featured` BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE `platforms` ADD COLUMN `details` TEXT NULL;
ALTER TABLE `platforms` ADD COLUMN `durations` VARCHAR(191) NULL;
ALTER TABLE `platforms` ADD COLUMN `maxProfiles` INTEGER NULL;
ALTER TABLE `licenses` ADD COLUMN `featured` BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE `licenses` ADD COLUMN `details` TEXT NULL;
CREATE TABLE IF NOT EXISTS `combos` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(191) NOT NULL,
  `slug` VARCHAR(191) NOT NULL,
  `description` TEXT NULL,
  `platformIds` VARCHAR(191) NOT NULL DEFAULT '',
  `price` VARCHAR(191) NULL,
  `durations` VARCHAR(191) NULL,
  `maxProfiles` INTEGER NULL,
  `featured` BOOLEAN NOT NULL DEFAULT false,
  `order` INTEGER NOT NULL DEFAULT 0,
  `active` BOOLEAN NOT NULL DEFAULT true,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  UNIQUE INDEX `combos_slug_key`(`slug`),
  INDEX `combos_active_order_idx`(`active`, `order`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE `analytics_events` ADD COLUMN `label` VARCHAR(100) NULL;
CREATE INDEX `analytics_events_type_label_idx` ON `analytics_events`(`type`, `label`);
