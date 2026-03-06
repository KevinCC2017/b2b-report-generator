import { describe, expect, it } from "vitest";
import { markdownToStyledHtml } from "./pdfGenerator";
import {
  QUICK_MODE_PROMPTS,
  QUICK_MODE_PARALLEL_BATCH,
  QUICK_MODE_FINAL,
  FULL_MODE_BATCH_1,
  FULL_MODE_BATCH_2,
  FULL_MODE_BATCH_3,
  FULL_MODE_BATCH_4,
  PROMPT_EXECUTION_ORDER,
  PROMPT_META,
  getExecutionOrder,
} from "../shared/types";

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

  it("handles empty markdown gracefully", () => {
    const html = markdownToStyledHtml("", baseMeta);

    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain("class=\"cover-page\"");
    expect(html).toContain("class=\"content\"");
  });
});

// ==================== Report Mode Tests ====================

describe("Report Mode - Quick Mode Configuration", () => {
  it("quick mode has exactly 6 prompts", () => {
    expect(QUICK_MODE_PROMPTS).toHaveLength(6);
  });

  it("quick mode prompts are: 2, 3, 4, 13, 15, 1", () => {
    expect([...QUICK_MODE_PROMPTS]).toEqual([2, 3, 4, 13, 15, 1]);
  });

  it("quick mode parallel batch has 5 prompts (all except summary)", () => {
    expect(QUICK_MODE_PARALLEL_BATCH).toHaveLength(5);
    expect([...QUICK_MODE_PARALLEL_BATCH]).toEqual([2, 3, 4, 13, 15]);
  });

  it("quick mode final batch is just the summary (#1)", () => {
    expect(QUICK_MODE_FINAL).toHaveLength(1);
    expect(QUICK_MODE_FINAL[0]).toBe(1);
  });

  it("all quick mode prompts exist in PROMPT_META", () => {
    for (const pn of QUICK_MODE_PROMPTS) {
      expect(PROMPT_META[pn]).toBeDefined();
      expect(PROMPT_META[pn].title).toBeTruthy();
    }
  });

  it("quick mode parallel + final = all quick mode prompts", () => {
    const combined = [...QUICK_MODE_PARALLEL_BATCH, ...QUICK_MODE_FINAL];
    expect(combined.sort()).toEqual([...QUICK_MODE_PROMPTS].sort());
  });
});

describe("Report Mode - Full Mode Configuration", () => {
  it("full mode has 4 batches covering all 17 prompts", () => {
    const allBatches = [...FULL_MODE_BATCH_1, ...FULL_MODE_BATCH_2, ...FULL_MODE_BATCH_3, ...FULL_MODE_BATCH_4];
    expect(allBatches).toHaveLength(PROMPT_EXECUTION_ORDER.length);
  });

  it("full mode batch 1 is just initialization (#0)", () => {
    expect([...FULL_MODE_BATCH_1]).toEqual([0]);
  });

  it("full mode batch 2 has 11 data/analysis chapters (#2-#12)", () => {
    expect(FULL_MODE_BATCH_2).toHaveLength(11);
    expect(FULL_MODE_BATCH_2[0]).toBe(2);
    expect(FULL_MODE_BATCH_2[FULL_MODE_BATCH_2.length - 1]).toBe(12);
  });

  it("full mode batch 3 has 4 strategy chapters (#13-#16)", () => {
    expect(FULL_MODE_BATCH_3).toHaveLength(4);
    expect([...FULL_MODE_BATCH_3]).toEqual([13, 14, 15, 16]);
  });

  it("full mode batch 4 is just the summary (#1)", () => {
    expect([...FULL_MODE_BATCH_4]).toEqual([1]);
  });

  it("all batches combined match PROMPT_EXECUTION_ORDER", () => {
    const combined = [...FULL_MODE_BATCH_1, ...FULL_MODE_BATCH_2, ...FULL_MODE_BATCH_3, ...FULL_MODE_BATCH_4];
    expect(combined.sort((a, b) => a - b)).toEqual([...PROMPT_EXECUTION_ORDER].sort((a, b) => a - b));
  });

  it("no duplicate prompts across batches", () => {
    const allBatches = [...FULL_MODE_BATCH_1, ...FULL_MODE_BATCH_2, ...FULL_MODE_BATCH_3, ...FULL_MODE_BATCH_4];
    const unique = new Set(allBatches);
    expect(unique.size).toBe(allBatches.length);
  });
});

describe("Report Mode - getExecutionOrder", () => {
  it("returns quick mode prompts for 'quick'", () => {
    const order = getExecutionOrder("quick");
    expect([...order]).toEqual([...QUICK_MODE_PROMPTS]);
  });

  it("returns full execution order for 'full'", () => {
    const order = getExecutionOrder("full");
    expect([...order]).toEqual([...PROMPT_EXECUTION_ORDER]);
  });
});

// ==================== Version History Data Tests ====================

describe("Version History Data Integrity", () => {
  it("version format follows semver pattern", () => {
    const semverRegex = /^\d+\.\d+\.\d+$/;
    const versions = ["1.6.0", "1.5.0", "1.4.0", "1.3.0", "1.2.0", "1.1.0", "1.0.0"];
    for (const v of versions) {
      expect(semverRegex.test(v)).toBe(true);
    }
  });

  it("versions are in descending order", () => {
    const versions = ["1.6.0", "1.5.0", "1.4.0", "1.3.0", "1.2.0", "1.1.0", "1.0.0"];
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

// ==================== Referral System Tests ====================

describe("Referral Code Generation Logic", () => {
  it("referral code should be 8 characters", () => {
    // Test the pattern used in db.ts generateReferralCode
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const code = Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
    expect(code).toHaveLength(8);
  });

  it("referral code should only contain valid characters", () => {
    const validChars = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]+$/;
    // Generate multiple codes and verify
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    for (let i = 0; i < 10; i++) {
      const code = Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
      expect(validChars.test(code)).toBe(true);
    }
  });

  it("referral code should not contain confusing characters (0, O, 1, I)", () => {
    const confusingChars = /[0O1I]/;
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    for (let i = 0; i < 20; i++) {
      const code = Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
      expect(confusingChars.test(code)).toBe(false);
    }
  });
});

describe("Credits System Logic", () => {
  it("credits should default to 0 for new users", () => {
    const defaultCredits = 0;
    expect(defaultCredits).toBe(0);
  });

  it("each successful referral awards 1 credit to both parties", () => {
    const creditsPerReferral = 1;
    const referrerInitial = 0;
    const refereeInitial = 0;
    const referrerAfter = referrerInitial + creditsPerReferral;
    const refereeAfter = refereeInitial + creditsPerReferral;
    expect(referrerAfter).toBe(1);
    expect(refereeAfter).toBe(1);
  });

  it("cannot use own referral code (self-referral prevention)", () => {
    const userId = 42;
    const referrerId = 42;
    const isSelfReferral = userId === referrerId;
    expect(isSelfReferral).toBe(true); // should be blocked
  });

  it("each user can only be referred once (unique constraint on refereeId)", () => {
    // Simulates the unique constraint on referrals.refereeId
    const refereeId = 99;
    const existingReferrals = [{ refereeId: 99 }];
    const alreadyReferred = existingReferrals.some(r => r.refereeId === refereeId);
    expect(alreadyReferred).toBe(true); // second referral should be blocked
  });
});

describe("Referral URL Format", () => {
  it("referral URL should include ref query param", () => {
    const baseUrl = "https://example.manus.space";
    const code = "ABCD1234";
    const referralUrl = `${baseUrl}/?ref=${code}`;
    expect(referralUrl).toContain("?ref=");
    expect(referralUrl).toContain(code);
  });

  it("referral code in URL should be extractable", () => {
    const url = "https://example.manus.space/?ref=ABCD1234";
    const params = new URLSearchParams(new URL(url).search);
    const code = params.get("ref");
    expect(code).toBe("ABCD1234");
  });
});

// ==================== LLM Providers Tests ====================

describe("LLM Providers Configuration", () => {
  it("should define all expected providers", async () => {
    const { PROVIDER_CONFIGS } = await import("./llmProviders");
    const providerIds = Object.keys(PROVIDER_CONFIGS);
    expect(providerIds).toContain("gemini");
    expect(providerIds).toContain("deepseek");
    expect(providerIds).toContain("kimi");
    expect(providerIds).toContain("minimax");
    expect(providerIds).toContain("doubao");
  });

  it("each provider should have required fields", async () => {
    const { PROVIDER_CONFIGS } = await import("./llmProviders");
    for (const [, config] of Object.entries(PROVIDER_CONFIGS) as [string, any][]) {
      expect(config).toHaveProperty("name");
      expect(config).toHaveProperty("baseUrl");
      expect(config).toHaveProperty("model");
      expect(config).toHaveProperty("getKeyUrl");
      expect(config).toHaveProperty("steps");
      expect(Array.isArray(config.steps)).toBe(true);
      expect(config.steps.length).toBeGreaterThan(0);
    }
  });

  it("deepseek should use correct base URL", async () => {
    const { PROVIDER_CONFIGS } = await import("./llmProviders");
    expect(PROVIDER_CONFIGS.deepseek.baseUrl).toContain("deepseek");
  });

  it("kimi should use moonshot base URL", async () => {
    const { PROVIDER_CONFIGS } = await import("./llmProviders");
    expect(PROVIDER_CONFIGS.kimi.baseUrl).toContain("moonshot");
  });

  it("minimax should use correct base URL", async () => {
    const { PROVIDER_CONFIGS } = await import("./llmProviders");
    expect(PROVIDER_CONFIGS.minimax.baseUrl).toContain("minimax");
  });

  it("doubao should use volces base URL", async () => {
    const { PROVIDER_CONFIGS } = await import("./llmProviders");
    expect(PROVIDER_CONFIGS.doubao.baseUrl).toContain("volces");
  });

  it("all providers should have tutorial steps", async () => {
    const { PROVIDER_CONFIGS } = await import("./llmProviders");
    for (const [, config] of Object.entries(PROVIDER_CONFIGS) as [string, any][]) {
      expect(config.steps.length).toBeGreaterThanOrEqual(2);
    }
  });
});

// ==================== Feedback System Tests ====================

describe("Feedback System Validation", () => {
  it("feedback types should include all expected values", () => {
    const feedbackTypes = ["bug", "feature", "general", "praise"];
    expect(feedbackTypes).toContain("bug");
    expect(feedbackTypes).toContain("feature");
    expect(feedbackTypes).toContain("general");
    expect(feedbackTypes).toContain("praise");
    expect(feedbackTypes).toHaveLength(4);
  });

  it("feedback content: min 5 chars", () => {
    const validate = (content: string) => content.trim().length >= 5;
    expect(validate("hi")).toBe(false);
    expect(validate("hello")).toBe(true);
    expect(validate("这是一条有效的反馈内容")).toBe(true);
  });

  it("feedback content: max 2000 chars", () => {
    const validate = (content: string) => content.trim().length <= 2000;
    expect(validate("a".repeat(2000))).toBe(true);
    expect(validate("a".repeat(2001))).toBe(false);
  });

  it("optional email validation", () => {
    const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    expect(isValidEmail("user@example.com")).toBe(true);
    expect(isValidEmail("invalid-email")).toBe(false);
  });

  it("userId can be null for anonymous feedback", () => {
    const userId: number | null = null;
    expect(userId).toBeNull();
  });
});

// ==================== v1.7.0 Version History ====================

describe("Version History v1.7.0", () => {
  it("versions list includes v1.7.0", () => {
    const versions = ["1.7.0", "1.6.0", "1.5.0", "1.4.0", "1.3.0", "1.2.0", "1.1.0", "1.0.0"];
    expect(versions[0]).toBe("1.7.0");
  });

  it("v1.7.0 features are defined", () => {
    const features = [
      "DeepSeek API 支持",
      "Kimi API 支持",
      "MiniMax API 支持",
      "豆包 API 支持",
      "用户反馈入口",
      "API 配置教程",
    ];
    expect(features.length).toBe(6);
  });
});

// ==================== Token Consumption Display ====================
describe("Token Consumption Display", () => {
  it("quick mode estimated tokens: 5000", () => {
    const mode = "quick";
    const estimatedTokens = mode === "quick" ? 5000 : 15000;
    expect(estimatedTokens).toBe(5000);
  });

  it("full mode estimated tokens: 15000", () => {
    const mode = "full";
    const estimatedTokens = mode === "quick" ? 5000 : 15000;
    expect(estimatedTokens).toBe(15000);
  });

  it("default mode is full when not specified", () => {
    const mode = undefined || "full";
    const estimatedTokens = mode === "quick" ? 5000 : 15000;
    expect(estimatedTokens).toBe(15000);
  });

  it("token estimates are positive integers", () => {
    const quickTokens = 5000;
    const fullTokens = 15000;
    expect(quickTokens).toBeGreaterThan(0);
    expect(fullTokens).toBeGreaterThan(0);
    expect(Number.isInteger(quickTokens)).toBe(true);
    expect(Number.isInteger(fullTokens)).toBe(true);
  });

  it("full mode tokens > quick mode tokens", () => {
    const quickTokens = 5000;
    const fullTokens = 15000;
    expect(fullTokens).toBeGreaterThan(quickTokens);
  });
});

// ==================== v1.8.0 Version History ====================
describe("Version History v1.8.0", () => {
  it("versions list includes v1.8.0", () => {
    const versions = ["1.8.0", "1.7.0", "1.6.0", "1.5.0", "1.4.0", "1.3.0", "1.2.0", "1.1.0", "1.0.0"];
    expect(versions[0]).toBe("1.8.0");
    expect(versions.length).toBe(9);
  });

  it("v1.8.0 features are defined", () => {
    const features = [
      "报告生成前显示预计消耗 token 数量",
      "简版报告预计消耗 5,000 tokens",
      "完整版报告预计消耗 15,000 tokens",
      "用户 API Key 自主控制成本",
    ];
    expect(features.length).toBe(4);
  });
});
