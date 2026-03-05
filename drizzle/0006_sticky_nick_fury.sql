CREATE TABLE `showcaseReportSections` (
	`id` int AUTO_INCREMENT NOT NULL,
	`showcaseReportId` int NOT NULL,
	`promptNumber` int NOT NULL,
	`title` varchar(300) NOT NULL,
	`chapterLabel` varchar(50) NOT NULL,
	`content` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `showcaseReportSections_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `showcaseReports` (
	`id` int AUTO_INCREMENT NOT NULL,
	`industryNameCn` varchar(200) NOT NULL,
	`industryNameEn` varchar(200) NOT NULL,
	`hsCode` varchar(20),
	`reportType` enum('domestic','overseas') NOT NULL,
	`targetRegion` varchar(500) NOT NULL,
	`companyName` varchar(200) NOT NULL,
	`accentColor` varchar(20) DEFAULT '#c9993a',
	`sortOrder` int DEFAULT 0,
	`isPublished` boolean DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `showcaseReports_id` PRIMARY KEY(`id`)
);
