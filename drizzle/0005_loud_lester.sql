CREATE TABLE `pptWaitlist` (
	`id` int AUTO_INCREMENT NOT NULL,
	`email` varchar(320) NOT NULL,
	`name` varchar(200),
	`source` varchar(100) DEFAULT 'homepage',
	`notified` boolean DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `pptWaitlist_id` PRIMARY KEY(`id`),
	CONSTRAINT `pptWaitlist_email_unique` UNIQUE(`email`)
);
