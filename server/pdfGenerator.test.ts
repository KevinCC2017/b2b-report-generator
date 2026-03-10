import { describe, it, expect } from "vitest";
import { markdownToStyledHtml } from "./pdfGenerator";

describe("PDF Generator - Styling & Layout", () => {
  const mockMeta = {
    title: "工业阀门行业",
    reportType: "overseas",
    targetRegion: "东南亚、中东、欧洲",
    companyName: "中企集团",
    date: "2026-03-06",
  };

  const sampleMarkdown = `
# 第一章 市场需求分析

## 1.1 市场规模与增长趋势

工业阀门市场在过去五年保持稳定增长。根据行业数据统计，2021-2025年市场复合增长率约为5.2%。

### 关键数据点

- 全球市场规模：约500亿美元
- 亚太地区占比：45%
- 增长驱动力：工业4.0、能源转型

## 1.2 竞争格局分析

| 企业名称 | 市场占有率 | 主要产品 |
|--------|---------|--------|
| 企业A | 15% | 球阀、蝶阀 |
| 企业B | 12% | 截止阀、调节阀 |
| 企业C | 10% | 特种阀门 |

# 第二章 数字营销生态

本章探讨数字营销的各个环节和最佳实践。

\`\`\`
// 示例代码
const marketingStrategy = {
  channels: ["SEO", "SEM", "社交媒体"],
  budget: 100000,
  roi: 3.5
};
\`\`\`

> 重要提示：数字营销需要持续优化和数据驱动决策。

---

## 总结

本报告提供了全面的行业洞察。[了解更多](https://example.com)
`;

  it("generates valid HTML document structure", () => {
    const html = markdownToStyledHtml(sampleMarkdown, mockMeta);
    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain("<html lang=\"zh-CN\">");
    expect(html).toContain("</html>");
  });

  it("includes meta information in cover page", () => {
    const html = markdownToStyledHtml(sampleMarkdown, mockMeta);
    expect(html).toContain(mockMeta.title);
    expect(html).toContain(mockMeta.companyName);
    expect(html).toContain(mockMeta.date);
    expect(html).toContain(mockMeta.targetRegion);
  });

  it("correctly labels report type as 出海营销 for overseas", () => {
    const html = markdownToStyledHtml(sampleMarkdown, mockMeta);
    expect(html).toContain("出海营销");
  });

  it("correctly labels report type as 国内营销 for domestic", () => {
    const domesticMeta = { ...mockMeta, reportType: "domestic" };
    const html = markdownToStyledHtml(sampleMarkdown, domesticMeta);
    expect(html).toContain("国内营销");
  });

  it("includes blue gradient color scheme in styles", () => {
    const html = markdownToStyledHtml(sampleMarkdown, mockMeta);
    // Check for blue color codes
    expect(html).toContain("#0066cc");
    expect(html).toContain("#0052a3");
    expect(html).toContain("#004da6");
  });

  it("includes print styles for A4 page", () => {
    const html = markdownToStyledHtml(sampleMarkdown, mockMeta);
    expect(html).toContain("@media print");
    expect(html).toContain("size: A4");
    expect(html).toContain("page-break-after");
  });

  it("includes cover page with PPT image", () => {
    const html = markdownToStyledHtml(sampleMarkdown, mockMeta);
    expect(html).toContain(".cover-page");
    expect(html).toContain(".cover-title");
    expect(html).toContain(".cover-overlay");
    // Should use CDN image URL for cover
    expect(html).toContain("report_cover_new_b13ca16c.png");
    expect(html).toContain("cloudfront.net");
  });

  it("includes back cover page with PPT image", () => {
    const html = markdownToStyledHtml(sampleMarkdown, mockMeta);
    expect(html).toContain(".back-cover-page");
    // Should use CDN image URL for back cover (same as cover for visual consistency)
    expect(html).toContain("report_cover_new_b13ca16c.png");
  });

  it("includes content area styling for headings", () => {
    const html = markdownToStyledHtml(sampleMarkdown, mockMeta);
    expect(html).toContain(".content h1");
    expect(html).toContain(".content h2");
    expect(html).toContain(".content h3");
    // Check for blue border styling
    expect(html).toContain("border-bottom: 3px solid #0066cc");
    expect(html).toContain("border-left: 4px solid #0066cc");
  });

  it("includes table styling with blue header", () => {
    const html = markdownToStyledHtml(sampleMarkdown, mockMeta);
    expect(html).toContain(".content table");
    expect(html).toContain(".content thead");
    expect(html).toContain(".content th");
    expect(html).toContain(".content td");
    // Check for blue gradient in table header
    expect(html).toContain("background: linear-gradient(90deg, #0066cc, #0052a3)");
  });

  it("includes blockquote styling", () => {
    const html = markdownToStyledHtml(sampleMarkdown, mockMeta);
    expect(html).toContain(".content blockquote");
    expect(html).toContain("border-left: 4px solid #0066cc");
  });

  it("includes code and pre styling", () => {
    const html = markdownToStyledHtml(sampleMarkdown, mockMeta);
    expect(html).toContain(".content code");
    expect(html).toContain(".content pre");
    // Check for dark background in pre
    expect(html).toContain("background: #1a1a2e");
  });

  it("includes print button bar", () => {
    const html = markdownToStyledHtml(sampleMarkdown, mockMeta);
    expect(html).toContain(".print-bar");
    expect(html).toContain("打印 / 保存为 PDF");
  });

  it("includes no-print class for elements hidden during printing", () => {
    const html = markdownToStyledHtml(sampleMarkdown, mockMeta);
    expect(html).toContain(".no-print");
    expect(html).toContain("display: none !important");
  });

  it("includes auto-print script for popup windows", () => {
    const html = markdownToStyledHtml(sampleMarkdown, mockMeta);
    expect(html).toContain("document.fonts.ready");
    expect(html).toContain("window.print()");
    expect(html).toContain("window.opener");
  });

  it("renders markdown content in body", () => {
    const html = markdownToStyledHtml(sampleMarkdown, mockMeta);
    // Check that markdown was parsed to HTML
    expect(html).toContain("<h1>");
    expect(html).toContain("<h2>");
    expect(html).toContain("<table>");
    expect(html).toContain("<pre>");
    expect(html).toContain("<blockquote>");
  });

  it("includes proper font imports", () => {
    const html = markdownToStyledHtml(sampleMarkdown, mockMeta);
    expect(html).toContain("@import url");
    expect(html).toContain("Noto+Sans+SC");
  });

  it("includes responsive and accessible styling", () => {
    const html = markdownToStyledHtml(sampleMarkdown, mockMeta);
    // Check for text alignment and readability
    expect(html).toContain("text-align: justify");
    expect(html).toContain("line-height: 1.8");
    // Check for proper contrast
    expect(html).toContain("color: #333");
    expect(html).toContain("color: #fff");
  });

  it("includes cover overlay with report title and metadata", () => {
    const html = markdownToStyledHtml(sampleMarkdown, mockMeta);
    // Cover overlay should contain the dynamic title
    expect(html).toContain(mockMeta.title);
    // Cover overlay should contain region info
    expect(html).toContain(mockMeta.targetRegion);
    // Cover overlay should contain date
    expect(html).toContain(mockMeta.date);
  });

  it("includes link styling", () => {
    const html = markdownToStyledHtml(sampleMarkdown, mockMeta);
    expect(html).toContain(".content a");
    expect(html).toContain("color: #0066cc");
    expect(html).toContain("border-bottom: 1px solid #0066cc");
  });

  it("includes hover effects for interactive elements", () => {
    const html = markdownToStyledHtml(sampleMarkdown, mockMeta);
    expect(html).toContain(":hover");
    expect(html).toContain(".print-bar button:hover");
    expect(html).toContain(".content a:hover");
  });

  it("includes page footer styling", () => {
    const html = markdownToStyledHtml(sampleMarkdown, mockMeta);
    expect(html).toContain(".page-footer");
    expect(html).toContain(".page-footer-left");
    expect(html).toContain(".page-footer-right");
  });

  it("handles special characters and Chinese text correctly", () => {
    const specialMarkdown = "# 测试标题 with 中文 and English";
    const html = markdownToStyledHtml(specialMarkdown, mockMeta);
    expect(html).toContain("测试标题");
    expect(html).toContain("中文");
    expect(html).toContain("English");
  });

  it("preserves markdown structure for complex documents", () => {
    const complexMarkdown = `
# 一级标题

## 二级标题

### 三级标题

#### 四级标题

- 列表项1
- 列表项2
  - 嵌套项

1. 有序项1
2. 有序项2

**粗体** 和 *斜体* 文本

[链接文本](https://example.com)

\`\`\`
代码块
\`\`\`

| 列 1 | 列 2 |
|-----|-----|
| 值 1 | 值 2 |
`;
    const html = markdownToStyledHtml(complexMarkdown, mockMeta);
    expect(html).toContain("<h1>");
    expect(html).toContain("<h2>");
    expect(html).toContain("<h3>");
    expect(html).toContain("<h4>");
    expect(html).toContain("<ul>");
    expect(html).toContain("<ol>");
    expect(html).toContain("<strong>");
    expect(html).toContain("<em>");
    expect(html).toContain("<a href");
    expect(html).toContain("<pre>");
    expect(html).toContain("<table>");
  });
});
