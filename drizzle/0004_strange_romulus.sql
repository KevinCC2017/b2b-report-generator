ALTER TABLE `guestReports` ADD `reportMode` enum('quick','full') DEFAULT 'full' NOT NULL;--> statement-breakpoint
ALTER TABLE `reports` ADD `reportMode` enum('quick','full') DEFAULT 'full' NOT NULL;