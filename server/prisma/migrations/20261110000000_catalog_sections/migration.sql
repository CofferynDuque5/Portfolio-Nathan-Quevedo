-- Sección del catálogo (cine, deportes, música, IA, gaming, software) de cada
-- plataforma y licencia. scripts/setup-db.cjs la aplica una sola vez.
ALTER TABLE `platforms` ADD COLUMN `section` VARCHAR(191) NULL;
ALTER TABLE `licenses` ADD COLUMN `section` VARCHAR(191) NULL;
