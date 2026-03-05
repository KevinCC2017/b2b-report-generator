/**
 * Seed showcase reports into the database
 * Run with: npx tsx seed-showcase.ts
 */
import { readFileSync } from "fs";
import { getDb } from "./server/db";
import { showcaseReports, showcaseReportSections } from "./drizzle/schema";

interface ShowcaseSection {
  promptNumber: number;
  title: string;
  chapterLabel: string;
  content: string;
}

interface ShowcaseIndustry {
  id: string;
  industryNameCn: string;
  industryNameEn: string;
  hsCode: string;
  reportType: "domestic" | "overseas";
  targetRegion: string;
  companyName: string;
  color: string;
  sections: ShowcaseSection[];
}

async function seed() {
  const db = await getDb();
  if (!db) {
    console.error("❌ Database connection failed");
    process.exit(1);
  }

  // Read the generated data
  const filePath = "/home/ubuntu/b2b-report-generator/showcase-data.json";
  const rawData: ShowcaseIndustry[] = JSON.parse(readFileSync(filePath, "utf-8"));

  console.log(`🌱 Seeding ${rawData.length} showcase reports...`);

  // Clear existing showcase data
  await db.delete(showcaseReportSections);
  await db.delete(showcaseReports);
  console.log("🗑️  Cleared existing showcase data");

  for (let i = 0; i < rawData.length; i++) {
    const industry = rawData[i];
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

    const reportId = (result as any).insertId;
    console.log(`  ✅ Report ID: ${reportId}`);

    // Insert sections
    for (const section of industry.sections) {
      // Truncate content if too long for MySQL TEXT column (65535 bytes)
      const content = section.content.length > 60000
        ? section.content.substring(0, 60000) + "\n\n*（内容已截断，完整版请生成报告查看）*"
        : section.content;

      await db.insert(showcaseReportSections).values({
        showcaseReportId: reportId,
        promptNumber: section.promptNumber,
        title: section.title,
        chapterLabel: section.chapterLabel,
        content,
      });
      console.log(`  ✅ Section: ${section.title} (${content.length} chars)`);
    }
  }

  console.log("\n✅ Showcase seeding complete!");
  process.exit(0);
}

seed().catch(err => {
  console.error("❌ Seeding failed:", err);
  process.exit(1);
});
