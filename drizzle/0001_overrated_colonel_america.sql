-- Tailored CVs point at a base CV: collapse variant-of-variant chains
UPDATE `cvs` SET `parent_id` = (SELECT `p`.`parent_id` FROM `cvs` AS `p` WHERE `p`.`id` = `cvs`.`parent_id`) WHERE `parent_id` IN (SELECT `id` FROM `cvs` WHERE `parent_id` IS NOT NULL);
--> statement-breakpoint
UPDATE `cvs` SET `parent_id` = (SELECT `p`.`parent_id` FROM `cvs` AS `p` WHERE `p`.`id` = `cvs`.`parent_id`) WHERE `parent_id` IN (SELECT `id` FROM `cvs` WHERE `parent_id` IS NOT NULL);
--> statement-breakpoint
UPDATE `cvs` SET `parent_id` = (SELECT `p`.`parent_id` FROM `cvs` AS `p` WHERE `p`.`id` = `cvs`.`parent_id`) WHERE `parent_id` IN (SELECT `id` FROM `cvs` WHERE `parent_id` IS NOT NULL);
--> statement-breakpoint
UPDATE `cvs` SET `parent_id` = (SELECT `p`.`parent_id` FROM `cvs` AS `p` WHERE `p`.`id` = `cvs`.`parent_id`) WHERE `parent_id` IN (SELECT `id` FROM `cvs` WHERE `parent_id` IS NOT NULL);
--> statement-breakpoint
ALTER TABLE `cvs` DROP COLUMN `kind`;