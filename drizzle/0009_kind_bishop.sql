CREATE TABLE `feedbacks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int,
	`type` enum('bug','feature','general','praise') NOT NULL DEFAULT 'general',
	`content` text NOT NULL,
	`email` varchar(320),
	`pageUrl` varchar(500),
	`reviewed` boolean DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `feedbacks_id` PRIMARY KEY(`id`)
);
