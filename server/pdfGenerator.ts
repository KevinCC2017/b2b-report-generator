import { marked } from "marked";

/**
 * Convert Markdown report to a styled HTML string suitable for PDF printing.
 * The HTML includes professional styling with cover page, typography, and print-optimized layout.
 * The frontend opens this HTML in a new window and triggers window.print() for PDF export.
 */
export function markdownToStyledHtml(
  markdown: string,
  meta: {
    title: string;
    reportType: string;
    targetRegion: string;
    companyName: string;
    date: string;
  }
): string {
  const reportTypeLabel = meta.reportType === "domestic" ? "国内营销" : "出海营销";
  const bodyHtml = marked.parse(markdown, { async: false }) as string;

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<title>${meta.title} - ${reportTypeLabel}洞察报告</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@300;400;500;600;700&display=swap');

  * { margin: 0; padding: 0; box-sizing: border-box; }

  @media print {
    @page { size: A4; margin: 2cm 1.8cm 2.5cm 1.8cm; }
    @page :first { margin: 0; }
    body { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    .cover-page { page-break-after: always; }
    .no-print { display: none !important; }
  }

  body {
    font-family: 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif;
    font-size: 11pt;
    line-height: 1.8;
    color: #333;
    background: #fff;
  }

  /* Print button (hidden in print) */
  .print-bar {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    z-index: 1000;
    background: #1a1612;
    padding: 12px 24px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    box-shadow: 0 2px 12px rgba(0,0,0,0.3);
  }
  .print-bar span {
    color: #c9952e;
    font-size: 13px;
    font-weight: 500;
  }
  .print-bar button {
    background: linear-gradient(135deg, #a67623, #8c5a1e);
    color: #fff;
    border: none;
    padding: 8px 24px;
    border-radius: 6px;
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    font-family: inherit;
  }
  .print-bar button:hover { opacity: 0.9; }
  .print-spacer { height: 56px; }

  /* Cover page */
  .cover-page {
    width: 100%;
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    text-align: center;
    background: linear-gradient(135deg, #1a1612 0%, #2a2218 40%, #1a1612 100%);
    color: #f0e6d6;
    padding: 3cm 2cm;
  }

  .cover-badge {
    display: inline-block;
    padding: 6px 20px;
    border: 1px solid rgba(166, 118, 35, 0.5);
    border-radius: 20px;
    font-size: 10pt;
    color: #c9952e;
    letter-spacing: 2px;
    margin-bottom: 40px;
  }

  .cover-title {
    font-size: 28pt;
    font-weight: 700;
    line-height: 1.3;
    margin-bottom: 16px;
    color: #c9952e;
  }

  .cover-subtitle {
    font-size: 14pt;
    color: #a89a88;
    margin-bottom: 60px;
    font-weight: 300;
  }

  .cover-meta {
    font-size: 10pt;
    color: #a89a88;
    line-height: 2.2;
  }

  .cover-meta strong { color: #c9952e; }

  .cover-divider {
    width: 60px;
    height: 2px;
    background: linear-gradient(90deg, transparent, #a67623, transparent);
    margin: 30px auto;
  }

  /* Content area */
  .content { padding: 1cm 0; }

  .content h1 {
    font-size: 20pt;
    font-weight: 700;
    color: #1a1612;
    margin: 1.8em 0 0.8em 0;
    padding-bottom: 0.4em;
    border-bottom: 2px solid #a67623;
    page-break-after: avoid;
  }

  .content h2 {
    font-size: 16pt;
    font-weight: 600;
    color: #2a2218;
    margin: 1.6em 0 0.6em 0;
    padding-bottom: 0.3em;
    border-bottom: 1px solid #e8dcc8;
    page-break-after: avoid;
  }

  .content h3 {
    font-size: 13pt;
    font-weight: 600;
    color: #3d3428;
    margin: 1.4em 0 0.5em 0;
    page-break-after: avoid;
  }

  .content h4 {
    font-size: 11.5pt;
    font-weight: 600;
    color: #555;
    margin: 1.2em 0 0.4em 0;
  }

  .content p { margin: 0.6em 0; text-align: justify; }
  .content strong { color: #1a1612; font-weight: 600; }
  .content em { color: #666; }

  .content blockquote {
    margin: 1em 0;
    padding: 12px 20px;
    border-left: 3px solid #a67623;
    background: #faf6f0;
    color: #555;
    font-size: 10.5pt;
  }

  .content blockquote p { margin: 0.3em 0; }
  .content ul, .content ol { margin: 0.6em 0; padding-left: 2em; }
  .content li { margin: 0.3em 0; }

  .content table {
    width: 100%;
    border-collapse: collapse;
    margin: 1em 0;
    font-size: 10pt;
    page-break-inside: avoid;
  }

  .content thead { background: #f5efe5; }

  .content th {
    padding: 10px 12px;
    text-align: left;
    font-weight: 600;
    color: #1a1612;
    border-bottom: 2px solid #a67623;
  }

  .content td {
    padding: 8px 12px;
    border-bottom: 1px solid #e8dcc8;
    color: #444;
  }

  .content tr:nth-child(even) { background: #faf8f4; }

  .content code {
    font-family: 'JetBrains Mono', monospace;
    font-size: 9.5pt;
    background: #f5f0e8;
    padding: 2px 6px;
    border-radius: 3px;
    color: #a67623;
  }

  .content pre {
    background: #1a1612;
    color: #f0e6d6;
    padding: 16px;
    border-radius: 6px;
    overflow-x: auto;
    font-size: 9pt;
    line-height: 1.6;
    margin: 1em 0;
  }

  .content pre code { background: none; padding: 0; color: inherit; }

  .content hr {
    border: none;
    height: 1px;
    background: linear-gradient(90deg, transparent, #d4c4a8, transparent);
    margin: 2em 0;
  }

  .content a { color: #a67623; text-decoration: none; }
</style>
</head>
<body>

<div class="print-bar no-print">
  <span>${meta.title} · ${reportTypeLabel}洞察报告</span>
  <button onclick="window.print()">打印 / 保存为 PDF</button>
</div>
<div class="print-spacer no-print"></div>

<div class="cover-page">
  <div class="cover-badge">${reportTypeLabel}洞察报告</div>
  <div class="cover-title">${meta.title}</div>
  <div class="cover-subtitle">行业线上营销机会洞察报告</div>
  <div class="cover-divider"></div>
  <div class="cover-meta">
    <strong>出品方</strong>：${meta.companyName}<br>
    <strong>目标区域</strong>：${meta.targetRegion}<br>
    <strong>报告类型</strong>：${reportTypeLabel}<br>
    <strong>生成日期</strong>：${meta.date}
  </div>
</div>

<div class="content">
${bodyHtml}
</div>

<script>
  // Auto-trigger print dialog after fonts load
  document.fonts.ready.then(function() {
    // Small delay to ensure rendering is complete
    setTimeout(function() {
      // Only auto-print if opened as a popup
      if (window.opener) {
        window.print();
      }
    }, 500);
  });
</script>

</body>
</html>`;
}
