/**
 * Seed showcase reports from generated data file into the database
 * Run with: node seed-showcase.mjs
 */
import { readFileSync } from "fs";
import { drizzle } from "drizzle-orm/mysql2";
import { showcaseReports, showcaseReportSections } from "./drizzle/schema.js";

// Load the generated data
const rawData = JSON.parse(readFileSync("/home/ubuntu/b2b-report-generator/generate-showcase-output.json", "utf-8"));

const db = drizzle(process.env.DATABASE_URL);

async function seed() {
  console.log("🌱 Seeding showcase reports...");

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

    const reportId = result.insertId;
    console.log(`  ✅ Report ID: ${reportId}`);

    // Insert sections
    for (const section of industry.sections) {
      // Truncate content if too long for text column (65535 bytes)
      const content = section.content.length > 60000
        ? section.content.substring(0, 60000) + "\n\n*（内容已截断）*"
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
}

seed().catch(console.error);
