/**
 * Generate showcase report samples and save as JSON
 * Run with: npx tsx generate-showcase-json.mjs
 */
import { invokeLLM } from "./server/_core/llm.js";
import { writeFileSync } from "fs";

const INDUSTRIES = [
  {
    id: "industrial-valves",
    industryNameCn: "工业阀门",
    industryNameEn: "Industrial Valves",
    hsCode: "8481",
    reportType: "overseas",
    targetRegion: "东南亚（越南、印尼、泰国）、中东（沙特、阿联酋）",
    companyName: "华控科技",
    color: "#c9993a",
  },
  {
    id: "energy-storage",
    industryNameCn: "新能源储能",
    industryNameEn: "Energy Storage Systems",
    hsCode: "8507",
    reportType: "overseas",
    targetRegion: "北美（美国、加拿大）、欧洲（德国、英国、荷兰）",
    companyName: "绿能科技",
    color: "#22c55e",
  },
  {
    id: "medical-devices",
    industryNameCn: "医疗器械",
    industryNameEn: "Medical Devices",
    hsCode: "9018",
    reportType: "overseas",
    targetRegion: "东南亚（印尼、菲律宾、越南）、拉美（巴西、墨西哥）",
    companyName: "康瑞医疗",
    color: "#3b82f6",
  },
  {
    id: "cnc-machines",
    industryNameCn: "数控机床",
    industryNameEn: "CNC Machine Tools",
    hsCode: "",
    reportType: "domestic",
    targetRegion: "广东、江苏、浙江、山东",
    companyName: "精工智造",
    color: "#a855f7",
  },
];

const CHAPTERS = [
  { promptNumber: 1, title: "执行摘要", chapterLabel: "执行摘要" },
  { promptNumber: 2, title: "市场规模与增长趋势", chapterLabel: "1.1" },
  { promptNumber: 3, title: "地区需求深度分析", chapterLabel: "1.2" },
  { promptNumber: 4, title: "市场优先级评分矩阵", chapterLabel: "1.3" },
  { promptNumber: 13, title: "线上营销进入策略", chapterLabel: "4.1" },
  { promptNumber: 15, title: "行动路线图与KPI", chapterLabel: "5" },
];

function buildPrompt(industry, chapter) {
  const reportTypeLabel = industry.reportType === "domestic" ? "国内营销" : "出海营销";
  return `你是一位专业的B2B行业分析师。请为以下行业撰写报告的"${chapter.title}"章节。

行业: ${industry.industryNameCn} (${industry.industryNameEn})
报告类型: ${reportTypeLabel}
目标区域: ${industry.targetRegion}
报告出品方: ${industry.companyName}
${industry.hsCode ? `HS编码: ${industry.hsCode}` : ""}

要求:
1. 输出Markdown格式，使用## 作为章节标题
2. 数据尽量用表格呈现，包含具体数字和来源
3. 内容专业但易读，面向企业决策者
4. 长度控制在600-900字
5. 所有数据标注来源（如：来源：Statista 2024）
6. 包含具体的企业案例和数据

请直接输出Markdown内容，不要加任何前言或总结。`;
}

async function generateChapter(industry, chapter) {
  const prompt = buildPrompt(industry, chapter);
  const response = await invokeLLM({
    messages: [
      { role: "system", content: "你是一位专业的B2B行业分析师，擅长市场数据分析和数字营销策略研究。请用Markdown格式输出专业的行业分析内容，控制在600-900字。" },
      { role: "user", content: prompt },
    ],
    maxTokens: 2048,
  });
  return response.choices[0].message.content || "";
}

async function generateIndustryReport(industry) {
  console.log(`\n📊 开始生成: ${industry.industryNameCn}`);
  const sections = [];

  for (const chapter of CHAPTERS) {
    console.log(`  ⏳ ${chapter.title}...`);
    try {
      const content = await generateChapter(industry, chapter);
      const truncated = content.length > 8000 ? content.substring(0, 8000) + "\n\n*（内容已截断）*" : content;
      console.log(`  ✅ ${chapter.title} (${truncated.length} 字)`);
      sections.push({ ...chapter, content: truncated });
    } catch (err) {
      console.error(`  ❌ ${chapter.title}: ${err.message}`);
      sections.push({ ...chapter, content: `## ${chapter.title}\n\n*内容生成失败，请稍后重试*` });
    }
    // Small delay to avoid rate limiting
    await new Promise(r => setTimeout(r, 500));
  }

  return { ...industry, sections };
}

async function main() {
  console.log("🚀 开始生成 Showcase 报告样本数据\n");

  const results = [];
  for (const industry of INDUSTRIES) {
    const report = await generateIndustryReport(industry);
    results.push(report);
  }

  writeFileSync("/home/ubuntu/b2b-report-generator/showcase-data.json", JSON.stringify(results, null, 2));

  console.log(`\n✅ 样本数据已保存到 showcase-data.json`);
  for (const r of results) {
    const totalChars = r.sections.reduce((sum, s) => sum + s.content.length, 0);
    console.log(`  - ${r.industryNameCn}: ${r.sections.length} 章节, ${totalChars} 字`);
  }
}

main().catch(console.error);
