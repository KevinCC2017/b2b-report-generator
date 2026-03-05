/**
 * Seed showcase reports into the database
 * Run with: npx tsx seed-showcase-db.ts
 */
import { readFileSync } from "fs";
import { getDb } from "./server/db";
import { showcaseReports, showcaseReportSections } from "./drizzle/schema";

interface SectionData {
  promptNumber: number;
  title: string;
  chapterLabel: string;
  content: string;
}

interface IndustryData {
  id: string;
  industryNameCn: string;
  industryNameEn: string;
  hsCode: string;
  reportType: "overseas" | "domestic";
  targetRegion: string;
  companyName: string;
  color: string;
  sections: SectionData[];
}

async function main() {
  console.log("🌱 Seeding showcase reports into database...\n");

  const raw = readFileSync("/home/ubuntu/b2b-report-generator/showcase-data.json", "utf-8");
  const industries: IndustryData[] = JSON.parse(raw);

  const db = await getDb();
  if (!db) {
    console.error("❌ Database connection failed");
    process.exit(1);
  }

  // Clear existing showcase data
  console.log("🗑️  Clearing existing showcase data...");
  await db.delete(showcaseReportSections);
  await db.delete(showcaseReports);

  for (let i = 0; i < industries.length; i++) {
    const industry = industries[i];
    console.log(`\n📊 Inserting: ${industry.industryNameCn}`);

    // Insert report
    const [result] = await db.insert(showcaseReports).values({
      industryNameCn: industry.industryNameCn,
      industryNameEn: industry.industryNameEn,
      hsCode: industry.hsCode || null,
      reportType: industry.reportType,
      targetRegion: industry.targetRegion,
      companyName: industry.companyName,
      accentColor: industry.color,
      sortOrder: i,
      isPublished: true,
    });

    const reportId = (result as any).insertId as number;
    console.log(`  ✅ Report inserted with ID: ${reportId}`);

    // Insert sections
    for (const section of industry.sections) {
      await db.insert(showcaseReportSections).values({
        showcaseReportId: reportId,
        promptNumber: section.promptNumber,
        title: section.title,
        chapterLabel: section.chapterLabel,
        content: section.content,
      });
    }
    console.log(`  ✅ ${industry.sections.length} sections inserted`);
  }

  console.log(`\n✅ Showcase seeding complete! ${industries.length} reports inserted.`);
  process.exit(0);
}

main().catch(err => {
  console.error("❌ Seeding failed:", err);
  process.exit(1);
});
