/**
 * Extract showcase data from the generated TypeScript file to JSON
 */
import { readFileSync, writeFileSync } from "fs";

// Read the generated TS file and extract the JSON array
const tsContent = readFileSync("/home/ubuntu/b2b-report-generator/client/src/data/showcaseData.ts.bak", "utf-8");

// Find the JSON array in the file
const match = tsContent.match(/export const SHOWCASE_REPORTS: ShowcaseReport\[\] = (\[[\s\S]*\]);/);
if (!match) {
  console.error("Could not find SHOWCASE_REPORTS in file");
  process.exit(1);
}

const data = JSON.parse(match[1]);
writeFileSync("/home/ubuntu/b2b-report-generator/showcase-data.json", JSON.stringify(data, null, 2));
console.log(`✅ Extracted ${data.length} industries to showcase-data.json`);
