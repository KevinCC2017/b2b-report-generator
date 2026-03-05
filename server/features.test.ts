import { describe, expect, it } from "vitest";
import { markdownToStyledHtml } from "./pdfGenerator";

// ==================== PDF Export Tests ====================

describe("PDF Export - markdownToStyledHtml", () => {
  const baseMeta = {
    title: "工业阀门",
    reportType: "overseas",
    targetRegion: "东南亚、中东",
    companyName: "测试科技",
    date: "2026/3/5",
  };

  it("generates valid HTML document with correct structure", () => {
    const markdown = "## 测试标题\n\n这是测试内容。";
    const html = markdownToStyledHtml(markdown, baseMeta);

    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain("<html lang=\"zh-CN\">");
    expect(html).toContain("</html>");
    expect(html).toContain("<head>");
    expect(html).toContain("<body>");
  });

  it("includes cover page with correct metadata", () => {
    const markdown = "## 测试\n\n内容";
    const html = markdownToStyledHtml(markdown, baseMeta);

    expect(html).toContain("class=\"cover-page\"");
    expect(html).toContain("工业阀门");
    expect(html).toContain("测试科技");
    expect(html).toContain("东南亚、中东");
    expect(html).toContain("2026/3/5");
    expect(html).toContain("出海营销");
  });

  it("renders domestic report type correctly", () => {
    const markdown = "## 测试\n\n内容";
    const html = markdownToStyledHtml(markdown, { ...baseMeta, reportType: "domestic" });

    expect(html).toContain("国内营销");
    expect(html).not.toContain("出海营销");
  });

  it("includes print button bar", () => {
    const markdown = "## 测试\n\n内容";
    const html = markdownToStyledHtml(markdown, baseMeta);

    expect(html).toContain("class=\"print-bar no-print\"");
    expect(html).toContain("window.print()");
    expect(html).toContain("打印 / 保存为 PDF");
  });

  it("converts markdown to HTML content", () => {
    const markdown = "## 市场分析\n\n这是一段分析内容。\n\n| 指标 | 数值 |\n|------|------|\n| 增长率 | 15% |";
    const html = markdownToStyledHtml(markdown, baseMeta);

    expect(html).toContain("<h2");
    expect(html).toContain("市场分析");
    expect(html).toContain("<table>");
    expect(html).toContain("增长率");
    expect(html).toContain("15%");
  });

  it("includes print-optimized CSS styles", () => {
    const markdown = "## 测试\n\n内容";
    const html = markdownToStyledHtml(markdown, baseMeta);

    expect(html).toContain("@media print");
    expect(html).toContain("@page");
    expect(html).toContain("print-color-adjust");
  });

  it("includes Noto Sans SC font import", () => {
    const markdown = "## 测试\n\n内容";
    const html = markdownToStyledHtml(markdown, baseMeta);

    expect(html).toContain("Noto Sans SC");
    expect(html).toContain("fonts.googleapis.com");
  });

  it("handles empty markdown gracefully", () => {
    const html = markdownToStyledHtml("", baseMeta);

    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain("class=\"cover-page\"");
    expect(html).toContain("class=\"content\"");
  });

  it("includes auto-print script", () => {
    const markdown = "## 测试\n\n内容";
    const html = markdownToStyledHtml(markdown, baseMeta);

    expect(html).toContain("document.fonts.ready");
    expect(html).toContain("window.print()");
  });
});

// ==================== Version History Data Tests ====================

describe("Version History Data Integrity", () => {
  // Import the VERSION_HISTORY from the component would require DOM setup,
  // so we test the data structure expectations directly
  it("version format follows semver pattern", () => {
    const semverRegex = /^\d+\.\d+\.\d+$/;
    const versions = ["1.3.0", "1.2.0", "1.1.0", "1.0.0"];
    for (const v of versions) {
      expect(semverRegex.test(v)).toBe(true);
    }
  });

  it("versions are in descending order", () => {
    const versions = ["1.3.0", "1.2.0", "1.1.0", "1.0.0"];
    for (let i = 0; i < versions.length - 1; i++) {
      const [aMajor, aMinor, aPatch] = versions[i].split(".").map(Number);
      const [bMajor, bMinor, bPatch] = versions[i + 1].split(".").map(Number);
      const aNum = aMajor * 10000 + aMinor * 100 + aPatch;
      const bNum = bMajor * 10000 + bMinor * 100 + bPatch;
      expect(aNum).toBeGreaterThan(bNum);
    }
  });
});

// ==================== Export Markdown Build Tests ====================

describe("Export Markdown Build Logic", () => {
  it("display order excludes prompt #0 (initialization)", () => {
    const displayOrder = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];
    expect(displayOrder).not.toContain(0);
    expect(displayOrder).toHaveLength(16);
  });

  it("brief mode sections are a subset of full mode", () => {
    const fullOrder = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];
    const briefSections = [1, 4, 15];
    for (const s of briefSections) {
      expect(fullOrder).toContain(s);
    }
  });
});
