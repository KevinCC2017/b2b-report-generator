ALTER TABLE `users` ADD `llmProvider` varchar(32) DEFAULT 'gemini';--> statement-breakpoint
ALTER TABLE `users` ADD `llmApiKey` text;