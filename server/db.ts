import { eq, desc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, reports, reportSections, type Report, type InsertReport, type InsertReportSection } from "../drizzle/schema";
import { ENV } from './_core/env';
import { PROMPT_EXECUTION_ORDER, PROMPT_META } from "../shared/types";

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

// ==================== Report CRUD ====================

export async function createReport(data: Omit<InsertReport, "id" | "createdAt" | "updatedAt">): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(reports).values(data);
  const reportId = result[0].insertId;

  // Create all 17 sections in pending state
  const sectionValues: InsertReportSection[] = PROMPT_EXECUTION_ORDER.map((promptNum) => {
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
