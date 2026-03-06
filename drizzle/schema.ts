import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, json, boolean } from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  /** User's own Gemini API Key (encrypted) - legacy, kept for backward compat */
  geminiApiKey: text("geminiApiKey"),
  /** Selected LLM provider */
  llmProvider: varchar("llmProvider", { length: 32 }).default("gemini"),
  /** User's own LLM API Key for selected provider (encrypted) */
  llmApiKey: text("llmApiKey"),
  /** Free generation credits earned via referrals */
  credits: int("credits").default(0).notNull(),
  /** Unique referral code for this user */
  referralCode: varchar("referralCode", { length: 16 }).unique(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const reports = mysqlTable("reports", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  /** Report variables */
  industryNameCn: varchar("industryNameCn", { length: 200 }).notNull(),
  industryNameEn: varchar("industryNameEn", { length: 200 }).notNull(),
  hsCode: varchar("hsCode", { length: 20 }),
  reportType: mysqlEnum("reportType", ["domestic", "overseas"]).notNull(),
  targetRegion: varchar("targetRegion", { length: 500 }).notNull(),
  companyName: varchar("companyName", { length: 200 }).notNull(),
  /** Report generation mode: quick (6 chapters) or full (17 chapters) */
  reportMode: mysqlEnum("reportMode", ["quick", "full"]).default("full").notNull(),
  /** Status */
  status: mysqlEnum("status", ["draft", "generating", "completed", "error"]).default("draft").notNull(),
  currentPromptIndex: int("currentPromptIndex").default(0),
  /** Quality check results stored as JSON */
  qualityCheckResults: json("qualityCheckResults"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Report = typeof reports.$inferSelect;
export type InsertReport = typeof reports.$inferInsert;

export const reportSections = mysqlTable("reportSections", {
  id: int("id").autoincrement().primaryKey(),
  reportId: int("reportId").notNull(),
  /** Prompt number: 0,1,2,...,16 */
  promptNumber: int("promptNumber").notNull(),
  /** Section title for display */
  title: varchar("title", { length: 300 }).notNull(),
  /** Chapter label e.g. "1.1", "2.3", "Executive Summary" */
  chapterLabel: varchar("chapterLabel", { length: 50 }).notNull(),
  /** Generated content in Markdown */
  content: text("content"),
  /** Status of this section */
  status: mysqlEnum("status", ["pending", "generating", "completed", "error"]).default("pending").notNull(),
  /** Error message if generation failed */
  errorMessage: text("errorMessage"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ReportSection = typeof reportSections.$inferSelect;
export type InsertReportSection = typeof reportSections.$inferInsert;

/** Guest trial reports - tracked by IP, limited to 1 per IP */
export const guestReports = mysqlTable("guestReports", {
  id: int("id").autoincrement().primaryKey(),
  /** Client IP address */
  ipAddress: varchar("ipAddress", { length: 45 }).notNull(),
  /** Session ID from cookie for additional tracking */
  sessionId: varchar("sessionId", { length: 64 }),
  /** Report variables (same as regular reports) */
  industryNameCn: varchar("industryNameCn", { length: 200 }).notNull(),
  industryNameEn: varchar("industryNameEn", { length: 200 }).notNull(),
  hsCode: varchar("hsCode", { length: 20 }),
  reportType: mysqlEnum("reportType", ["domestic", "overseas"]).notNull(),
  targetRegion: varchar("targetRegion", { length: 500 }).notNull(),
  companyName: varchar("companyName", { length: 200 }).notNull(),
  /** Report generation mode: quick (6 chapters) or full (17 chapters) */
  reportMode: mysqlEnum("reportMode", ["quick", "full"]).default("full").notNull(),
  /** Status */
  status: mysqlEnum("status", ["draft", "generating", "completed", "error"]).default("draft").notNull(),
  currentPromptIndex: int("currentPromptIndex").default(0),
  /** Quality check results stored as JSON */
  qualityCheckResults: json("qualityCheckResults"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type GuestReport = typeof guestReports.$inferSelect;
export type InsertGuestReport = typeof guestReports.$inferInsert;

/** Guest report sections */
export const guestReportSections = mysqlTable("guestReportSections", {
  id: int("id").autoincrement().primaryKey(),
  guestReportId: int("guestReportId").notNull(),
  promptNumber: int("promptNumber").notNull(),
  title: varchar("title", { length: 300 }).notNull(),
  chapterLabel: varchar("chapterLabel", { length: 50 }).notNull(),
  content: text("content"),
  status: mysqlEnum("status", ["pending", "generating", "completed", "error"]).default("pending").notNull(),
  errorMessage: text("errorMessage"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type GuestReportSection = typeof guestReportSections.$inferSelect;
export type InsertGuestReportSection = typeof guestReportSections.$inferInsert;

/** PPT feature waitlist - users who sign up for early access */
export const pptWaitlist = mysqlTable("pptWaitlist", {
  id: int("id").autoincrement().primaryKey(),
  email: varchar("email", { length: 320 }).notNull().unique(),
  /** Optional: user's name */
  name: varchar("name", { length: 200 }),
  /** Source: landing page section that triggered signup */
  source: varchar("source", { length: 100 }).default("homepage"),
  /** Whether we've sent a confirmation email */
  notified: boolean("notified").default(false),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type PptWaitlist = typeof pptWaitlist.$inferSelect;
export type InsertPptWaitlist = typeof pptWaitlist.$inferInsert;

/** Showcase reports - curated sample reports for public display */
export const showcaseReports = mysqlTable("showcaseReports", {
  id: int("id").autoincrement().primaryKey(),
  /** Industry info */
  industryNameCn: varchar("industryNameCn", { length: 200 }).notNull(),
  industryNameEn: varchar("industryNameEn", { length: 200 }).notNull(),
  hsCode: varchar("hsCode", { length: 20 }),
  reportType: mysqlEnum("reportType", ["domestic", "overseas"]).notNull(),
  targetRegion: varchar("targetRegion", { length: 500 }).notNull(),
  companyName: varchar("companyName", { length: 200 }).notNull(),
  /** Accent color for display */
  accentColor: varchar("accentColor", { length: 20 }).default("#c9993a"),
  /** Display order */
  sortOrder: int("sortOrder").default(0),
  /** Whether visible on showcase page */
  isPublished: boolean("isPublished").default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ShowcaseReport = typeof showcaseReports.$inferSelect;
export type InsertShowcaseReport = typeof showcaseReports.$inferInsert;

/** Showcase report sections */
export const showcaseReportSections = mysqlTable("showcaseReportSections", {
  id: int("id").autoincrement().primaryKey(),
  showcaseReportId: int("showcaseReportId").notNull(),
  promptNumber: int("promptNumber").notNull(),
  title: varchar("title", { length: 300 }).notNull(),
  chapterLabel: varchar("chapterLabel", { length: 50 }).notNull(),
  content: text("content"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ShowcaseReportSection = typeof showcaseReportSections.$inferSelect;
export type InsertShowcaseReportSection = typeof showcaseReportSections.$inferInsert;

/** Referral tracking - records who invited whom */
export const referrals = mysqlTable("referrals", {
  id: int("id").autoincrement().primaryKey(),
  /** The user who shared the referral link */
  referrerId: int("referrerId").notNull(),
  /** The new user who registered via the referral link */
  refereeId: int("refereeId").notNull().unique(),
  /** Whether the referrer has received their credit reward */
  referrerRewarded: boolean("referrerRewarded").default(false).notNull(),
  /** Whether the referee has received their credit reward */
  refereeRewarded: boolean("refereeRewarded").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Referral = typeof referrals.$inferSelect;
export type InsertReferral = typeof referrals.$inferInsert;

/** User feedback submissions */
export const feedbacks = mysqlTable("feedbacks", {
  id: int("id").autoincrement().primaryKey(),
  /** Authenticated user ID (null for anonymous) */
  userId: int("userId"),
  /** Feedback type: bug, feature, general, praise */
  type: mysqlEnum("type", ["bug", "feature", "general", "praise"]).default("general").notNull(),
  /** Feedback content */
  content: text("content").notNull(),
  /** User's contact email (optional) */
  email: varchar("email", { length: 320 }),
  /** Current page URL when feedback was submitted */
  pageUrl: varchar("pageUrl", { length: 500 }),
  /** Whether owner has reviewed this feedback */
  reviewed: boolean("reviewed").default(false),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Feedback = typeof feedbacks.$inferSelect;
export type InsertFeedback = typeof feedbacks.$inferInsert;
