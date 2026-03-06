import { eq, desc, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, reports, reportSections, guestReports, guestReportSections, referrals, type Report, type InsertReport, type InsertReportSection, type InsertGuestReport, type InsertGuestReportSection } from "../drizzle/schema";
import { ENV } from './_core/env';
import { PROMPT_EXECUTION_ORDER, PROMPT_META, QUICK_MODE_PROMPTS, type ReportMode } from "../shared/types";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// ==================== API Key Management ====================

/** Simple XOR-based obfuscation for API keys (not cryptographic, but prevents plain-text storage) */
const OBFUSCATION_KEY = ENV.cookieSecret || "b2b-report-default-key";

function obfuscateApiKey(apiKey: string): string {
  const encoded = Buffer.from(apiKey, "utf-8");
  const key = Buffer.from(OBFUSCATION_KEY, "utf-8");
  const result = Buffer.alloc(encoded.length);
  for (let i = 0; i < encoded.length; i++) {
    result[i] = encoded[i] ^ key[i % key.length];
  }
  return result.toString("base64");
}

function deobfuscateApiKey(obfuscated: string): string {
  const encoded = Buffer.from(obfuscated, "base64");
  const key = Buffer.from(OBFUSCATION_KEY, "utf-8");
  const result = Buffer.alloc(encoded.length);
  for (let i = 0; i < encoded.length; i++) {
    result[i] = encoded[i] ^ key[i % key.length];
  }
  return result.toString("utf-8");
}

export async function saveUserApiKey(userId: number, apiKey: string, provider: string = "gemini"): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const obfuscated = obfuscateApiKey(apiKey);
  // Save to both new llmApiKey field and legacy geminiApiKey for backward compat
  const updateData: Record<string, unknown> = { llmApiKey: obfuscated, llmProvider: provider };
  if (provider === "gemini") updateData.geminiApiKey = obfuscated;
  await db.update(users).set(updateData as any).where(eq(users.id, userId));
}

export async function getUserApiKey(userId: number): Promise<string | null> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.select({ llmApiKey: users.llmApiKey, geminiApiKey: users.geminiApiKey }).from(users).where(eq(users.id, userId)).limit(1);
  if (result.length === 0) return null;
  // Prefer new llmApiKey, fall back to legacy geminiApiKey
  const key = result[0].llmApiKey || result[0].geminiApiKey;
  if (!key) return null;
  return deobfuscateApiKey(key);
}

export async function getUserApiKeyAndProvider(userId: number): Promise<{ apiKey: string; provider: string } | null> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.select({ llmApiKey: users.llmApiKey, llmProvider: users.llmProvider, geminiApiKey: users.geminiApiKey }).from(users).where(eq(users.id, userId)).limit(1);
  if (result.length === 0) return null;
  const key = result[0].llmApiKey || result[0].geminiApiKey;
  if (!key) return null;
  return {
    apiKey: deobfuscateApiKey(key),
    provider: result[0].llmProvider || "gemini",
  };
}

export async function getUserLLMProvider(userId: number): Promise<string> {
  const db = await getDb();
  if (!db) return "gemini";
  const result = await db.select({ llmProvider: users.llmProvider }).from(users).where(eq(users.id, userId)).limit(1);
  return result[0]?.llmProvider || "gemini";
}

export async function deleteUserApiKey(userId: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(users).set({ geminiApiKey: null, llmApiKey: null, llmProvider: "gemini" } as any).where(eq(users.id, userId));
}

export async function hasUserApiKey(userId: number): Promise<boolean> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.select({ llmApiKey: users.llmApiKey, geminiApiKey: users.geminiApiKey }).from(users).where(eq(users.id, userId)).limit(1);
  return result.length > 0 && !!(result[0].llmApiKey || result[0].geminiApiKey);
}

// ==================== Report CRUD ====================

export async function createReport(data: Omit<InsertReport, "id" | "createdAt" | "updatedAt">): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(reports).values(data);
  const reportId = result[0].insertId;

  // Create sections based on report mode
  const mode = (data.reportMode || "full") as ReportMode;
  const promptList = mode === "quick" ? QUICK_MODE_PROMPTS : PROMPT_EXECUTION_ORDER;
  const sectionValues: InsertReportSection[] = promptList.map((promptNum) => {
    const meta = PROMPT_META[promptNum];
    return {
      reportId,
      promptNumber: promptNum,
      title: meta.title,
      chapterLabel: meta.chapterLabel,
      status: "pending" as const,
    };
  });

  await db.insert(reportSections).values(sectionValues);
  return reportId;
}

export async function getReportById(reportId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.select().from(reports).where(eq(reports.id, reportId)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function getReportsByUserId(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db.select().from(reports).where(eq(reports.userId, userId)).orderBy(desc(reports.createdAt));
}

export async function getReportSections(reportId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db.select().from(reportSections).where(eq(reportSections.reportId, reportId));
}

export async function updateReportStatus(reportId: number, status: Report["status"], currentPromptIndex?: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const updateData: Record<string, unknown> = { status };
  if (currentPromptIndex !== undefined) {
    updateData.currentPromptIndex = currentPromptIndex;
  }
  await db.update(reports).set(updateData).where(eq(reports.id, reportId));
}

export async function updateSectionContent(sectionId: number, content: string, status: "completed" | "error", errorMessage?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(reportSections).set({
    content,
    status,
    errorMessage: errorMessage || null,
  }).where(eq(reportSections.id, sectionId));
}

export async function updateSectionStatus(sectionId: number, status: "pending" | "generating" | "completed" | "error") {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(reportSections).set({ status }).where(eq(reportSections.id, sectionId));
}

export async function deleteReport(reportId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(reportSections).where(eq(reportSections.reportId, reportId));
  await db.delete(reports).where(eq(reports.id, reportId));
}

export async function updateReportQualityCheck(reportId: number, results: unknown) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(reports).set({ qualityCheckResults: results }).where(eq(reports.id, reportId));
}

// ==================== Guest Report CRUD ====================

export async function getGuestReportCountByIp(ipAddress: string): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.select().from(guestReports).where(eq(guestReports.ipAddress, ipAddress));
  return result.length;
}

export async function createGuestReport(data: Omit<InsertGuestReport, "id" | "createdAt" | "updatedAt">): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(guestReports).values(data);
  const reportId = result[0].insertId;

  // Create sections based on report mode
  const mode = (data.reportMode || "full") as ReportMode;
  const promptList = mode === "quick" ? QUICK_MODE_PROMPTS : PROMPT_EXECUTION_ORDER;
  const sectionValues: InsertGuestReportSection[] = promptList.map((promptNum) => {
    const meta = PROMPT_META[promptNum];
    return {
      guestReportId: reportId,
      promptNumber: promptNum,
      title: meta.title,
      chapterLabel: meta.chapterLabel,
      status: "pending" as const,
    };
  });

  await db.insert(guestReportSections).values(sectionValues);
  return reportId;
}

export async function getGuestReportById(reportId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.select().from(guestReports).where(eq(guestReports.id, reportId)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function getGuestReportSections(reportId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db.select().from(guestReportSections).where(eq(guestReportSections.guestReportId, reportId));
}

export async function updateGuestReportStatus(reportId: number, status: string, currentPromptIndex?: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const updateData: Record<string, unknown> = { status };
  if (currentPromptIndex !== undefined) {
    updateData.currentPromptIndex = currentPromptIndex;
  }
  await db.update(guestReports).set(updateData).where(eq(guestReports.id, reportId));
}

export async function updateGuestSectionContent(sectionId: number, content: string, status: "completed" | "error", errorMessage?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(guestReportSections).set({
    content,
    status,
    errorMessage: errorMessage || null,
  }).where(eq(guestReportSections.id, sectionId));
}

export async function updateGuestSectionStatus(sectionId: number, status: "pending" | "generating" | "completed" | "error") {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(guestReportSections).set({ status }).where(eq(guestReportSections.id, sectionId));
}

export async function updateGuestReportQualityCheck(reportId: number, results: unknown) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(guestReports).set({ qualityCheckResults: results }).where(eq(guestReports.id, reportId));
}

// ==================== Referral & Credits System ====================

/** Generate a random 8-character alphanumeric referral code */
function generateReferralCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // exclude confusing chars (0,O,1,I)
  let code = "";
  for (let i = 0; i < 8; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

/** Get or create a referral code for a user */
export async function getOrCreateReferralCode(userId: number): Promise<string> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const [user] = await db.select({ referralCode: users.referralCode }).from(users).where(eq(users.id, userId)).limit(1);
  if (user?.referralCode) return user.referralCode;

  // Generate a unique code
  let code = generateReferralCode();
  let attempts = 0;
  while (attempts < 10) {
    const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.referralCode, code)).limit(1);
    if (!existing) break;
    code = generateReferralCode();
    attempts++;
  }

  await db.update(users).set({ referralCode: code }).where(eq(users.id, userId));
  return code;
}

/** Find a user by their referral code */
export async function getUserByReferralCode(code: string) {
  const db = await getDb();
  if (!db) return null;
  const [user] = await db.select({ id: users.id, name: users.name, credits: users.credits }).from(users).where(eq(users.referralCode, code)).limit(1);
  return user ?? null;
}

/** Get a user's current credits balance */
export async function getUserCredits(userId: number): Promise<number> {
  const db = await getDb();
  if (!db) return 0;
  const [user] = await db.select({ credits: users.credits }).from(users).where(eq(users.id, userId)).limit(1);
  return user?.credits ?? 0;
}

/** Add credits to a user */
export async function addUserCredits(userId: number, amount: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(users).set({ credits: sql`${users.credits} + ${amount}` }).where(eq(users.id, userId));
}

/** Deduct 1 credit from a user. Returns true if successful, false if insufficient credits */
export async function deductUserCredit(userId: number): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;
  const [user] = await db.select({ credits: users.credits }).from(users).where(eq(users.id, userId)).limit(1);
  if (!user || user.credits <= 0) return false;
  await db.update(users).set({ credits: sql`${users.credits} - 1` }).where(eq(users.id, userId));
  return true;
}

/** Process a referral: create referral record and reward both parties with 1 credit each */
export async function processReferral(referrerId: number, refereeId: number): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;

  // Check if referee was already referred by someone
  const [existing] = await db.select({ id: referrals.id }).from(referrals).where(eq(referrals.refereeId, refereeId)).limit(1);
  if (existing) return false; // already processed

  // Create referral record
  await db.insert(referrals).values({
    referrerId,
    refereeId,
    referrerRewarded: true,
    refereeRewarded: true,
  });

  // Reward both parties
  await addUserCredits(referrerId, 1);
  await addUserCredits(refereeId, 1);

  return true;
}

/** Get referral history for a user (who they invited) */
export async function getReferralHistory(userId: number) {
  const db = await getDb();
  if (!db) return [];
  const rows = await db
    .select({
      id: referrals.id,
      refereeId: referrals.refereeId,
      refereeName: users.name,
      referrerRewarded: referrals.referrerRewarded,
      createdAt: referrals.createdAt,
    })
    .from(referrals)
    .leftJoin(users, eq(referrals.refereeId, users.id))
    .where(eq(referrals.referrerId, userId))
    .orderBy(desc(referrals.createdAt));
  return rows;
}
