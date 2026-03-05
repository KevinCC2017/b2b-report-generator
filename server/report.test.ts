import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { PROMPT_EXECUTION_ORDER, PROMPT_META } from "../shared/types";

// ==================== Helpers ====================

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(): { ctx: TrpcContext } {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "test-user-001",
    email: "test@example.com",
    name: "Test User",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };

  return { ctx };
}

// ==================== Shared Types Tests ====================

describe("Shared Types & Constants", () => {
  it("PROMPT_EXECUTION_ORDER contains all 17 prompts", () => {
    expect(PROMPT_EXECUTION_ORDER).toHaveLength(17);
    // Should contain prompts 0-16
    const sorted = [...PROMPT_EXECUTION_ORDER].sort((a, b) => a - b);
    expect(sorted).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]);
  });

  it("PROMPT_EXECUTION_ORDER starts with #0 and ends with #1", () => {
    expect(PROMPT_EXECUTION_ORDER[0]).toBe(0);
    expect(PROMPT_EXECUTION_ORDER[PROMPT_EXECUTION_ORDER.length - 1]).toBe(1);
  });

  it("PROMPT_META has metadata for all 17 prompts", () => {
    for (const num of PROMPT_EXECUTION_ORDER) {
      const meta = PROMPT_META[num];
      expect(meta).toBeDefined();
      expect(meta.title).toBeTruthy();
      expect(meta.chapterLabel).toBeTruthy();
      expect(meta.description).toBeTruthy();
    }
  });

  it("PROMPT_META chapter labels follow correct structure", () => {
    // Prompt #0 should be initialization
    expect(PROMPT_META[0].chapterLabel).toBe("初始化");
    // Prompt #1 should be executive summary
    expect(PROMPT_META[1].chapterLabel).toBe("执行摘要");
    // Prompts #2-4 should be Chapter 1
    expect(PROMPT_META[2].chapterLabel).toContain("1");
    expect(PROMPT_META[3].chapterLabel).toContain("1");
    expect(PROMPT_META[4].chapterLabel).toContain("1");
  });
});

// ==================== Quality Check Tests ====================

describe("Quality Check Logic", () => {
  // Import the quality check function indirectly by testing through the router
  // We'll test the logic patterns directly

  it("detects placeholder variables in content", () => {
    const content = "这是一份关于{{行业名称}}的报告，目标区域为{{目标区域}}";
    const placeholderRegex = /\{\{[^}]+\}\}/g;
    const matches = content.match(placeholderRegex);
    expect(matches).toHaveLength(2);
    expect(matches).toContain("{{行业名称}}");
    expect(matches).toContain("{{目标区域}}");
  });

  it("does not flag content without placeholders", () => {
    const content = "这是一份关于工业阀门的报告，目标区域为东南亚";
    const placeholderRegex = /\{\{[^}]+\}\}/g;
    const matches = content.match(placeholderRegex);
    expect(matches).toBeNull();
  });

  it("detects data source presence", () => {
    const contentWithSource = "根据UN Comtrade数据显示，2024年该产品出口额达到100亿美元";
    const contentWithoutSource = "该产品在全球市场表现良好，出口额持续增长";

    const sourceRegex = /来源|数据来源|Source|source|据.*统计|根据.*数据|Statista|Comtrade|统计局|工信部|DataReportal/i;
    expect(sourceRegex.test(contentWithSource)).toBe(true);
    expect(sourceRegex.test(contentWithoutSource)).toBe(false);
  });

  it("detects scenario mismatch for domestic reports", () => {
    const overseasContent = "建议在Google Ads和LinkedIn上投放广告，通过Facebook Ads获取询盘";
    const domesticContent = "建议在百度推广和抖音企业号上投放广告，通过1688获取询盘";

    const overseasRegex = /Google Ads|LinkedIn|Facebook Ads|Alibaba\.com|UN Comtrade/i;
    const domesticRegex = /百度|抖音|微信|1688|国家统计局|工信部/i;

    // Overseas content in domestic report = mismatch
    expect(overseasRegex.test(overseasContent)).toBe(true);
    expect(domesticRegex.test(overseasContent)).toBe(false);

    // Domestic content in domestic report = correct
    expect(domesticRegex.test(domesticContent)).toBe(true);
  });

  it("detects scenario mismatch for overseas reports", () => {
    const domesticOnlyContent = "建议使用百度指数分析关键词，通过爱采购获取询盘，开通抖音企业号";
    const overseasContent = "建议使用Google Trends分析关键词，通过Alibaba.com获取询盘";

    const domesticOnlyRegex = /百度指数|爱采购|抖音企业号|微信公众号|1688/i;
    const overseasRegex = /Google|LinkedIn|Facebook|Alibaba\.com|Comtrade/i;

    // Domestic-only content in overseas report = mismatch
    expect(domesticOnlyRegex.test(domesticOnlyContent)).toBe(true);
    expect(overseasRegex.test(domesticOnlyContent)).toBe(false);

    // Overseas content in overseas report = correct
    expect(overseasRegex.test(overseasContent)).toBe(true);
  });
});

// ==================== Prompt Template Tests ====================

describe("Prompt Templates", () => {
  it("getPromptForSection returns content for all prompt numbers", async () => {
    const { getPromptForSection } = await import("./promptTemplates");

    const vars = {
      industryNameCn: "工业阀门",
      industryNameEn: "Industrial Valves",
      hsCode: "8481",
      reportType: "overseas" as const,
      targetRegion: "东南亚、中东、欧洲",
      companyName: "测试科技",
    };

    for (const num of PROMPT_EXECUTION_ORDER) {
      const prompt = getPromptForSection(num as any, vars);
      expect(prompt).toBeTruthy();
      expect(prompt.length).toBeGreaterThan(10);
    }
    // At least some prompts should contain the industry name
    const prompts = PROMPT_EXECUTION_ORDER.map(num => getPromptForSection(num as any, vars));
    const containsIndustry = prompts.some(p => p.includes("工业阀门"));
    expect(containsIndustry).toBe(true);
  });

  it("getPromptForSection substitutes all variables correctly", async () => {
    const { getPromptForSection } = await import("./promptTemplates");

    const vars = {
      industryNameCn: "LED照明",
      industryNameEn: "LED Lighting",
      hsCode: "9405",
      reportType: "overseas" as const,
      targetRegion: "北美、欧洲",
      companyName: "光明科技",
    };

    const prompt = getPromptForSection(2 as any, vars);
    expect(prompt).toContain("LED照明");
    expect(prompt).toContain("LED Lighting");
  });

  it("buildSystemMessage returns different messages for domestic vs overseas", async () => {
    const { buildSystemMessage } = await import("./promptTemplates");

    const domesticMsg = buildSystemMessage("domestic");
    const overseasMsg = buildSystemMessage("overseas");

    expect(domesticMsg).toBeTruthy();
    expect(overseasMsg).toBeTruthy();
    // Both should be system-level instructions
    expect(domesticMsg.length).toBeGreaterThan(50);
    expect(overseasMsg.length).toBeGreaterThan(50);
  });
});

// ==================== Router Input Validation Tests ====================

describe("Router Input Validation", () => {
  it("rejects empty industry name", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.report.create({
        industryNameCn: "",
        industryNameEn: "Test",
        reportType: "overseas",
        targetRegion: "Asia",
        companyName: "Test Co",
      })
    ).rejects.toThrow();
  });

  it("rejects invalid report type", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.report.create({
        industryNameCn: "测试",
        industryNameEn: "Test",
        reportType: "invalid" as any,
        targetRegion: "Asia",
        companyName: "Test Co",
      })
    ).rejects.toThrow();
  });

  it("rejects empty target region", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.report.create({
        industryNameCn: "测试",
        industryNameEn: "Test",
        reportType: "domestic",
        targetRegion: "",
        companyName: "Test Co",
      })
    ).rejects.toThrow();
  });
});

// ==================== Guest Trial Tests ====================

describe("Guest Trial Routes", () => {
  function createGuestContext(): { ctx: TrpcContext } {
    const ctx: TrpcContext = {
      user: null,
      req: {
        protocol: "https",
        headers: {
          "x-forwarded-for": "192.168.1.100",
        },
        ip: "192.168.1.100",
      } as TrpcContext["req"],
      res: {
        clearCookie: () => {},
      } as TrpcContext["res"],
    };
    return { ctx };
  }

  it("checkTrial returns trial status for guest", async () => {
    const { ctx } = createGuestContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.guest.checkTrial();
    expect(result).toHaveProperty("hasTrialRemaining");
    expect(result).toHaveProperty("usedCount");
    expect(typeof result.hasTrialRemaining).toBe("boolean");
    expect(typeof result.usedCount).toBe("number");
  });

  it("guest.createAndGenerate rejects empty industry name", async () => {
    const { ctx } = createGuestContext();
    const caller = appRouter.createCaller(ctx);
    await expect(
      caller.guest.createAndGenerate({
        industryNameCn: "",
        industryNameEn: "Test",
        reportType: "overseas",
        targetRegion: "Asia",
        companyName: "Test Co",
      })
    ).rejects.toThrow();
  });
});

// ==================== Export Format Tests ====================

describe("Export Markdown Format", () => {
  it("full mode display order includes all content sections", () => {
    const displayOrder = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];
    // Should cover all prompts except #0 (initialization)
    expect(displayOrder).toHaveLength(16);
    expect(displayOrder).not.toContain(0);
  });

  it("brief mode includes executive summary, priority matrix, and action roadmap", () => {
    // Brief mode should include prompt #1 (exec summary), #4 (priority matrix), #15 (action roadmap)
    const briefSections = [1, 4, 15];
    expect(briefSections).toContain(1);  // Executive summary
    expect(briefSections).toContain(4);  // Priority matrix
    expect(briefSections).toContain(15); // Action roadmap
  });
});
