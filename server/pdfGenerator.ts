import { marked } from "marked";

/**
 * Convert Markdown report to a styled HTML string suitable for PDF printing.
 * Design inspired by the PPT cover: blue gradient, professional logistics theme.
 * The HTML includes cover page, typography, and print-optimized layout.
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
    background: linear-gradient(90deg, #003d99 0%, #0066cc 50%, #004da6 100%);
    padding: 12px 24px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    box-shadow: 0 2px 12px rgba(0, 102, 204, 0.3);
  }
  .print-bar span {
    color: #fff;
    font-size: 13px;
    font-weight: 500;
  }
  .print-bar button {
    background: linear-gradient(135deg, #0066cc, #004da6);
    color: #fff;
    border: 1px solid rgba(255, 255, 255, 0.3);
    padding: 8px 24px;
    border-radius: 6px;
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    font-family: inherit;
    transition: all 0.3s ease;
  }
  .print-bar button:hover { 
    background: linear-gradient(135deg, #0052a3, #003d80);
    box-shadow: 0 2px 8px rgba(0, 102, 204, 0.4);
  }
  .print-spacer { height: 56px; }

  /* Cover page - inspired by PPT design */
  .cover-page {
    width: 100%;
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    text-align: center;
    background: linear-gradient(135deg, #ff6b35 0%, #ff8c42 15%, #ffa500 25%, #87ceeb 50%, #0066cc 75%, #004da6 100%);
    color: #fff;
    padding: 3cm 2cm;
    position: relative;
    overflow: hidden;
  }

  .cover-page::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 102, 204, 0.15);
    pointer-events: none;
  }

  .cover-content {
    position: relative;
    z-index: 1;
    max-width: 800px;
  }

  .cover-badge {
    display: inline-block;
    padding: 8px 24px;
    border: 2px solid rgba(255, 255, 255, 0.6);
    border-radius: 24px;
    font-size: 11pt;
    color: #fff;
    letter-spacing: 1px;
    margin-bottom: 40px;
    font-weight: 500;
    background: rgba(255, 255, 255, 0.1);
    backdrop-filter: blur(10px);
  }

  .cover-title {
    font-size: 32pt;
    font-weight: 700;
    line-height: 1.4;
    margin-bottom: 20px;
    color: #fff;
    text-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
  }

  .cover-subtitle {
    font-size: 16pt;
    color: rgba(255, 255, 255, 0.95);
    margin-bottom: 50px;
    font-weight: 400;
    text-shadow: 0 1px 4px rgba(0, 0, 0, 0.15);
  }

  .cover-divider {
    width: 80px;
    height: 3px;
    background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.8), transparent);
    margin: 30px auto;
  }

  .cover-meta {
    font-size: 11pt;
    color: rgba(255, 255, 255, 0.9);
    line-height: 2.4;
    background: rgba(255, 255, 255, 0.08);
    padding: 24px 32px;
    border-radius: 8px;
    backdrop-filter: blur(10px);
  }

  .cover-meta strong { 
    color: #fff;
    font-weight: 600;
  }

  /* Content area */
  .content { 
    padding: 1cm 0;
    background: #fff;
  }

  .content h1 {
    font-size: 20pt;
    font-weight: 700;
    color: #0066cc;
    margin: 1.8em 0 0.8em 0;
    padding: 0.4em 0;
    padding-bottom: 0.6em;
    border-bottom: 3px solid #0066cc;
    page-break-after: avoid;
    position: relative;
  }

  .content h1::before {
    content: '';
    position: absolute;
    left: 0;
    bottom: -3px;
    width: 60px;
    height: 3px;
    background: linear-gradient(90deg, #0066cc, #004da6);
  }

  .content h2 {
    font-size: 16pt;
    font-weight: 600;
    color: #0052a3;
    margin: 1.6em 0 0.6em 0;
    padding-left: 12px;
    border-left: 4px solid #0066cc;
    page-break-after: avoid;
  }

  .content h3 {
    font-size: 13pt;
    font-weight: 600;
    color: #0066cc;
    margin: 1.4em 0 0.5em 0;
    page-break-after: avoid;
  }

  .content h4 {
    font-size: 11.5pt;
    font-weight: 600;
    color: #0052a3;
    margin: 1.2em 0 0.4em 0;
  }

  .content p { 
    margin: 0.6em 0; 
    text-align: justify;
    color: #333;
  }
  
  .content strong { 
    color: #0052a3; 
    font-weight: 600; 
  }
  
  .content em { 
    color: #666;
    font-style: italic;
  }

  .content blockquote {
    margin: 1em 0;
    padding: 16px 20px;
    border-left: 4px solid #0066cc;
    background: linear-gradient(90deg, rgba(0, 102, 204, 0.05), transparent);
    color: #444;
    font-size: 10.5pt;
    border-radius: 4px;
  }

  .content blockquote p { 
    margin: 0.3em 0;
    color: #555;
  }

  .content ul, .content ol { 
    margin: 0.8em 0; 
    padding-left: 2.2em;
  }

  .content li { 
    margin: 0.4em 0;
    color: #333;
  }

  .content table {
    width: 100%;
    border-collapse: collapse;
    margin: 1.2em 0;
    font-size: 10pt;
    page-break-inside: avoid;
    border: 1px solid #ddd;
  }

  .content thead { 
    background: linear-gradient(90deg, #0066cc, #0052a3);
  }

  .content th {
    padding: 12px 14px;
    text-align: left;
    font-weight: 600;
    color: #fff;
    border-bottom: 2px solid #0052a3;
  }

  .content td {
    padding: 10px 14px;
    border-bottom: 1px solid #e8e8e8;
    color: #444;
  }

  .content tr:nth-child(even) { 
    background: #f8f9fb;
  }

  .content tr:hover {
    background: #f0f4fb;
  }

  .content code {
    font-family: 'JetBrains Mono', 'Courier New', monospace;
    font-size: 9.5pt;
    background: #f0f4fb;
    padding: 3px 8px;
    border-radius: 4px;
    color: #0066cc;
    border: 1px solid #dde8f5;
  }

  .content pre {
    background: #1a1a2e;
    color: #e0e0e0;
    padding: 16px;
    border-radius: 6px;
    overflow-x: auto;
    font-size: 9pt;
    line-height: 1.6;
    margin: 1em 0;
    border: 1px solid #0066cc;
    border-left: 4px solid #0066cc;
  }

  .content pre code { 
    background: none; 
    padding: 0; 
    color: inherit;
    border: none;
  }

  .content hr {
    border: none;
    height: 2px;
    background: linear-gradient(90deg, transparent, #0066cc, transparent);
    margin: 2em 0;
    opacity: 0.6;
  }

  .content a { 
    color: #0066cc; 
    text-decoration: none;
    border-bottom: 1px solid #0066cc;
  }

  .content a:hover {
    color: #0052a3;
    border-bottom-color: #0052a3;
  }

  /* Page footer */
  .page-footer {
    position: fixed;
    bottom: 1.8cm;
    left: 1.8cm;
    right: 1.8cm;
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 9pt;
    color: #999;
    border-top: 1px solid #ddd;
    padding-top: 0.5cm;
  }

  .page-footer-left {
    flex: 1;
  }

  .page-footer-right {
    text-align: right;
  }

  @media print {
    .page-footer {
      display: block;
    }
  }
</style>
</head>
<body>

<div class="print-bar no-print">
  <span>${meta.title} · ${reportTypeLabel}洞察报告</span>
  <button onclick="window.print()">打印 / 保存为 PDF</button>
</div>
<div class="print-spacer no-print"></div>

<div class="cover-page">
  <div class="cover-content">
    <div class="cover-badge">行业洞察报告</div>
    <div class="cover-title">${meta.title}</div>
    <div class="cover-subtitle">线上营销机会洞察报告</div>
    <div class="cover-divider"></div>
    <div class="cover-meta">
      <strong>报告类型</strong>：${reportTypeLabel}<br>
      <strong>目标区域</strong>：${meta.targetRegion}<br>
      <strong>出品方</strong>：${meta.companyName}<br>
      <strong>生成日期</strong>：${meta.date}
    </div>
  </div>
</div>

<div class="content">
${bodyHtml}
</div>

<div class="page-footer no-print" style="display: none;">
  <div class="page-footer-left">${meta.companyName} · 行业白皮书</div>
  <div class="page-footer-right">${meta.date}</div>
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
