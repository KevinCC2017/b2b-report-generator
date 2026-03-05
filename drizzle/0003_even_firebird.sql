CREATE TABLE `guestReportSections` (
	`id` int AUTO_INCREMENT NOT NULL,
	`guestReportId` int NOT NULL,
	`promptNumber` int NOT NULL,
	`title` varchar(300) NOT NULL,
	`chapterLabel` varchar(50) NOT NULL,
	`content` text,
	`status` enum('pending','generating','completed','error') NOT NULL DEFAULT 'pending',
	`errorMessage` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `guestReportSections_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `guestReports` (
	`id` int AUTO_INCREMENT NOT NULL,
	`ipAddress` varchar(45) NOT NULL,
	`sessionId` varchar(64),
	`industryNameCn` varchar(200) NOT NULL,
	`industryNameEn` varchar(200) NOT NULL,
	`hsCode` varchar(20),
	`reportType` enum('domestic','overseas') NOT NULL,
	`targetRegion` varchar(500) NOT NULL,
	`companyName` varchar(200) NOT NULL,
	`status` enum('draft','generating','completed','error') NOT NULL DEFAULT 'draft',
	`currentPromptIndex` int DEFAULT 0,
	`qualityCheckResults` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `guestReports_id` PRIMARY KEY(`id`)
);
