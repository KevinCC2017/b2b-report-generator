import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import {
  createReport,
  getReportById,
  getReportsByUserId,
  getReportSections,
  updateReportStatus,
  updateSectionContent,
  updateSectionStatus,
  deleteReport,
  updateReportQualityCheck,
  saveUserApiKey,
  getUserApiKey,
  getUserApiKeyAndProvider,
  getUserLLMProvider,
  deleteUserApiKey,
  hasUserApiKey,
  getGuestReportCountByIp,
  createGuestReport,
  getGuestReportById,
  getGuestReportSections,
  updateGuestReportStatus,
  updateGuestSectionContent,
  updateGuestSectionStatus,
  updateGuestReportQualityCheck,
  getOrCreateReferralCode,
  getUserByReferralCode,
  getUserCredits,
  addUserCredits,
  deductUserCredit,
  processReferral,
  getReferralHistory,
  getDb,
} from "./db";
import { feedbacks } from "../drizzle/schema";
import { notifyOwner } from "./_core/notification";
import { callGemini, validateGeminiKey, type GeminiMessage } from "./gemini";
import { callLLMProvider, validateProviderKey, PROVIDER_CONFIGS, type LLMProvider } from "./llmProviders";
import { invokeLLM, type Message as LLMMessage } from "./_core/llm";
import { getPromptForSection, buildSystemMessage } from "./promptTemplates";
import { PROMPT_EXECUTION_ORDER, PROMPT_META, type ReportVariables, type QualityIssue, type ReportMode, QUICK_MODE_PROMPTS, QUICK_MODE_PARALLEL_BATCH, QUICK_MODE_FINAL, FULL_MODE_BATCH_1, FULL_MODE_BATCH_2, FULL_MODE_BATCH_3, FULL_MODE_BATCH_4, getExecutionOrder } from "../shared/types";
import { TRPCError } from "@trpc/server";
import { markdownToStyledHtml } from "./pdfGenerator";

const reportVariablesSchema = z.object({
  industryNameCn: z.string().min(1, "行业名称不能为空"),
  industryNameEn: z.string().min(1, "英文名称不能为空"),
  hsCode: z.string().optional(),
  reportType: z.enum(["domestic", "overseas"]),
  targetRegion: z.string().min(1, "目标区域不能为空"),
  companyName: z.string().min(1, "公司简称不能为空"),
});

/** Run quality checks on completed report sections */
function runQualityCheck(sections: Array<{ promptNumber: number; title: string; content: string | null; status: string }>, reportType: string): QualityIssue[] {
  const issues: QualityIssue[] = [];

  for (const section of sections) {
    const content = section.content || "";
    const sectionLabel = `${section.title}`;

    if (section.status === "completed" && (!content || content.trim().length < 50)) {
      issues.push({
        type: "empty_section",
        severity: "error",
        section: sectionLabel,
        description: `章节内容为空或过短（当前${content.trim().length}字）`,
      });
      continue;
    }

    if (section.status === "error") {
      issues.push({
        type: "empty_section",
        severity: "error",
        section: sectionLabel,
        description: "章节生成失败，需要重新生成",
      });
      continue;
    }

    if (section.status !== "completed") continue;

    const placeholderRegex = /\{\{[^}]+\}\}/g;
    const placeholders = content.match(placeholderRegex);
    if (placeholders) {
      issues.push({
        type: "placeholder_remaining",
        severity: "error",
        section: sectionLabel,
        description: `发现未替换的变量占位符：${placeholders.join(", ")}`,
      });
    }

    if (section.promptNumber !== 0 && section.promptNumber !== 16) {
      const hasSource = /来源|数据来源|Source|source|据.*统计|根据.*数据|Statista|Comtrade|统计局|工信部|DataReportal/i.test(content);
      if (!hasSource) {
        issues.push({
          type: "missing_source",
          severity: "warning",
          section: sectionLabel,
          description: "未发现明确的数据来源标注，建议补充数据出处",
        });
      }
    }

    if (reportType === "domestic") {
      const overseasOnly = /Google Ads|LinkedIn|Facebook Ads|Alibaba\.com|UN Comtrade/i.test(content);
      const hasDomestic = /百度|抖音|微信|1688|国家统计局|工信部/i.test(content);
      if (overseasOnly && !hasDomestic && section.promptNumber > 1) {
        issues.push({
          type: "scenario_mismatch",
          severity: "warning",
          section: sectionLabel,
          description: "国内营销报告中出现了大量出海营销平台/数据源，可能存在场景混淆",
        });
      }
    } else {
      const domesticOnly = /百度指数|爱采购|抖音企业号|微信公众号|1688/i.test(content);
      const hasOverseas = /Google|LinkedIn|Facebook|Alibaba\.com|Comtrade/i.test(content);
      if (domesticOnly && !hasOverseas && section.promptNumber > 1) {
        issues.push({
          type: "scenario_mismatch",
          severity: "warning",
          section: sectionLabel,
          description: "出海营销报告中出现了大量国内营销平台/数据源，可能存在场景混淆",
        });
      }
    }
  }

  return issues;
}

/** Get user's API key and provider or throw error */
async function requireApiKey(userId: number): Promise<{ apiKey: string; provider: LLMProvider }> {
  const result = await getUserApiKeyAndProvider(userId);
  if (!result) {
    throw new TRPCError({
      code: "PRECONDITION_FAILED",
      message: "请先在设置页面配置你的 API Key",
    });
  }
  return { apiKey: result.apiKey, provider: (result.provider || "gemini") as LLMProvider };
}

/** Extract client IP from request */
function getClientIp(req: any): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (forwarded) {
    const ips = typeof forwarded === "string" ? forwarded : forwarded[0];
    return ips.split(",")[0].trim();
  }
  return req.ip || req.connection?.remoteAddress || "unknown";
}

/** Call built-in LLM (Manus credits) with GeminiMessage format */
async function callBuiltInLLM(messages: GeminiMessage[]): Promise<string> {
  const llmMessages: LLMMessage[] = messages.map(m => ({
    role: m.role as "system" | "user" | "assistant",
    content: m.content,
  }));

  const result = await invokeLLM({ messages: llmMessages, maxTokens: 8192 });

  const content = result.choices?.[0]?.message?.content;
  if (!content) throw new Error("LLM返回内容为空");

  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map(part => {
        if (typeof part === "string") return part;
        if (part.type === "text") return part.text;
        return "";
      })
      .join("");
  }
  return String(content);
}

/** Helper: build markdown from sections for export */
function buildExportMarkdown(
  report: { industryNameCn: string; reportType: string; companyName: string; targetRegion: string; industryNameEn: string; hsCode: string | null },
  sections: Array<{ promptNumber: number; content: string | null; status: string }>
): string {
  const reportTypeLabel = report.reportType === "domestic" ? "国内营销" : "出海营销";
  const orderMap = new Map(PROMPT_EXECUTION_ORDER.map((p, i) => [p as number, i]));
  sections.sort((a, b) => (orderMap.get(a.promptNumber) ?? 99) - (orderMap.get(b.promptNumber) ?? 99));

  let markdown = "";
  const displayOrder = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];
  for (const promptNum of displayOrder) {
    const section = sections.find(s => s.promptNumber === promptNum);
    if (section?.content) {
      const meta = PROMPT_META[promptNum];
      const heading = meta.chapterLabel === "执行摘要" || meta.chapterLabel === "附录"
        ? `## ${meta.title}`
        : `## ${meta.chapterLabel} ${meta.title}`;
      markdown += `${heading}\n\n${section.content}\n\n---\n\n`;
    }
  }
  return markdown;
}

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

   /** API Key management */
  apiKey: router({
    getStatus: protectedProcedure.query(async ({ ctx }) => {
      const has = await hasUserApiKey(ctx.user.id);
      if (!has) {
        return { hasKey: false, maskedKey: null, isValid: null, provider: "gemini" as string };
      }
      const result = await getUserApiKeyAndProvider(ctx.user.id);
      const key = result?.apiKey || null;
      const masked = key ? key.slice(0, 6) + "..." + key.slice(-4) : null;
      return { hasKey: true, maskedKey: masked, isValid: null as boolean | null, provider: result?.provider || "gemini" };
    }),
    save: protectedProcedure
      .input(z.object({ apiKey: z.string().min(1, "API Key不能为空"), provider: z.string().default("gemini") }))
      .mutation(async ({ ctx, input }) => {
        const provider = (input.provider || "gemini") as LLMProvider;
        const validation = await validateProviderKey(provider, input.apiKey);
        if (!validation.valid) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: validation.error || "API Key验证失败",
          });
        }
        await saveUserApiKey(ctx.user.id, input.apiKey, provider);
        return { success: true };
      }),
    test: protectedProcedure.mutation(async ({ ctx }) => {
      const result = await getUserApiKeyAndProvider(ctx.user.id);
      if (!result) {
        return { valid: false, error: "未配置 API Key" };
      }
      const validation = await validateProviderKey(result.provider as LLMProvider, result.apiKey);
      return { valid: validation.valid, error: validation.error || null };
    }),
    remove: protectedProcedure.mutation(async ({ ctx }) => {
      await deleteUserApiKey(ctx.user.id);
      return { success: true };
    }),
    getProviders: publicProcedure.query(() => {
      return Object.values(PROVIDER_CONFIGS).map(p => ({
        id: p.id,
        name: p.name,
        shortName: p.shortName,
        description: p.description,
        freeQuota: p.freeQuota,
        costPerReport: p.costPerReport,
        speed: p.speed,
        badge: p.badge || null,
        color: p.color,
        getKeyUrl: p.getKeyUrl,
        apiKeyPlaceholder: p.apiKeyPlaceholder,
        steps: p.steps,
      }));
    }),
  }),
  /** ==================== Guest (Free Trial) Routes ==================== */
  guest: router({
    /** Check if guest has remaining trial */
    checkTrial: publicProcedure.query(async ({ ctx }) => {
      const ip = getClientIp(ctx.req);
      const count = await getGuestReportCountByIp(ip);
      return { hasTrialRemaining: count === 0, usedCount: count };
    }),

    /** Create guest report and start generation (uses built-in LLM / Manus credits) */
    createAndGenerate: publicProcedure
      .input(reportVariablesSchema.extend({ reportMode: z.enum(["quick", "full"]).optional() }))
      .mutation(async ({ ctx, input }) => {
        const ip = getClientIp(ctx.req);
        const count = await getGuestReportCountByIp(ip);

        if (count >= 1) {
          throw new TRPCError({
            code: "FORBIDDEN",
            message: "免费体验次数已用完，请登录并配置 API Key 继续使用",
          });
        }

        const mode = input.reportMode || "quick";
        const reportId = await createGuestReport({
          ipAddress: ip,
          industryNameCn: input.industryNameCn,
          industryNameEn: input.industryNameEn,
          hsCode: input.hsCode || null,
          reportType: input.reportType,
          targetRegion: input.targetRegion,
          companyName: input.companyName,
          reportMode: mode,
          status: "generating",
          currentPromptIndex: 0,
        });

        // Run generation in background using built-in LLM
        generateGuestAllSections(reportId).catch(err => {
          console.error("[Guest Report Generation Error]", err);
          updateGuestReportStatus(reportId, "error");
        });

        return { reportId };
      }),

    /** Get guest report with sections */
    get: publicProcedure
      .input(z.object({ reportId: z.number() }))
      .query(async ({ ctx, input }) => {
        const report = await getGuestReportById(input.reportId);
        if (!report) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Report not found" });
        }
        const sections = await getGuestReportSections(input.reportId);
        const orderMap = new Map(PROMPT_EXECUTION_ORDER.map((p, i) => [p as number, i]));
        sections.sort((a, b) => (orderMap.get(a.promptNumber) ?? 99) - (orderMap.get(b.promptNumber) ?? 99));
        return { report, sections };
      }),

    /** Export guest report as markdown */
    exportMarkdown: publicProcedure
      .input(z.object({
        reportId: z.number(),
        mode: z.enum(["full", "brief"]),
      }))
      .query(async ({ ctx, input }) => {
        const report = await getGuestReportById(input.reportId);
        if (!report) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Report not found" });
        }
        const sections = await getGuestReportSections(input.reportId);
        const orderMap = new Map(PROMPT_EXECUTION_ORDER.map((p, i) => [p as number, i]));
        sections.sort((a, b) => (orderMap.get(a.promptNumber) ?? 99) - (orderMap.get(b.promptNumber) ?? 99));

        const reportTypeLabel = report.reportType === "domestic" ? "国内营销" : "出海营销";
        let markdown = `# ${report.industryNameCn}行业${reportTypeLabel}线上营销机会洞察报告\n\n`;
        markdown += `> 出品方：${report.companyName} | 目标区域：${report.targetRegion} | 生成日期：${new Date().toLocaleDateString("zh-CN")}\n\n`;
        markdown += `---\n\n`;

        if (input.mode === "brief") {
          const execSummary = sections.find(s => s.promptNumber === 1);
          const priorityMatrix = sections.find(s => s.promptNumber === 4);
          const actionRoadmap = sections.find(s => s.promptNumber === 15);

          if (execSummary?.content) markdown += `## 执行摘要\n\n${execSummary.content}\n\n---\n\n`;
          if (priorityMatrix?.content) markdown += `## 市场优先级矩阵\n\n${priorityMatrix.content}\n\n---\n\n`;
          if (actionRoadmap?.content) markdown += `## 行动路线图\n\n${actionRoadmap.content}\n\n`;
        } else {
          const displayOrder = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];
          for (const promptNum of displayOrder) {
            const section = sections.find(s => s.promptNumber === promptNum);
            if (section?.content) {
              const meta = PROMPT_META[promptNum];
              const heading = meta.chapterLabel === "执行摘要" || meta.chapterLabel === "附录"
                ? `## ${meta.title}`
                : `## ${meta.chapterLabel} ${meta.title}`;
              markdown += `${heading}\n\n${section.content}\n\n---\n\n`;
            }
          }
        }

        return { markdown, filename: `${report.industryNameCn}_${reportTypeLabel}_报告_${input.mode === "brief" ? "精简版" : "完整版"}.md` };
      }),

    /** Export guest report as styled HTML for PDF printing */
    exportPdfHtml: publicProcedure
      .input(z.object({ reportId: z.number() }))
      .query(async ({ ctx, input }) => {
        const report = await getGuestReportById(input.reportId);
        if (!report) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Report not found" });
        }
        const sections = await getGuestReportSections(input.reportId);
        const markdown = buildExportMarkdown(report, sections);
        const reportTypeLabel = report.reportType === "domestic" ? "国内营销" : "出海营销";

        const html = markdownToStyledHtml(markdown, {
          title: report.industryNameCn,
          reportType: report.reportType,
          targetRegion: report.targetRegion,
          companyName: report.companyName,
          date: new Date().toLocaleDateString("zh-CN"),
        });

        return { html, filename: `${report.industryNameCn}_${reportTypeLabel}_洞察报告.pdf` };
      }),
  }),

  /** ==================== Authenticated Report Routes ==================== */
  report: router({
    create: protectedProcedure
      .input(reportVariablesSchema.extend({ reportMode: z.enum(["quick", "full"]).optional() }))
      .mutation(async ({ ctx, input }) => {
        await requireApiKey(ctx.user.id);

        const mode = input.reportMode || "full";
        const reportId = await createReport({
          userId: ctx.user.id,
          industryNameCn: input.industryNameCn,
          industryNameEn: input.industryNameEn,
          hsCode: input.hsCode || null,
          reportType: input.reportType,
          targetRegion: input.targetRegion,
          companyName: input.companyName,
          reportMode: mode,
          status: "draft",
          currentPromptIndex: 0,
        });
        return { reportId };
      }),

    list: protectedProcedure.query(async ({ ctx }) => {
      return getReportsByUserId(ctx.user.id);
    }),

    get: protectedProcedure
      .input(z.object({ reportId: z.number() }))
      .query(async ({ ctx, input }) => {
        const report = await getReportById(input.reportId);
        if (!report || report.userId !== ctx.user.id) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Report not found" });
        }
        const sections = await getReportSections(input.reportId);
        const orderMap = new Map(PROMPT_EXECUTION_ORDER.map((p, i) => [p as number, i]));
        sections.sort((a, b) => (orderMap.get(a.promptNumber) ?? 99) - (orderMap.get(b.promptNumber) ?? 99));
        return { report, sections };
      }),

    calculateTokenEstimate: protectedProcedure
      .input(z.object({ reportMode: z.enum(["quick", "full"]).optional() }))
      .query(async ({ input }) => {
        const mode = input.reportMode || "full";
        const estimatedTokens = mode === "quick" ? 5000 : 15000;
        return { estimatedTokens, mode };
      }),

    delete: protectedProcedure
      .input(z.object({ reportId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const report = await getReportById(input.reportId);
        if (!report || report.userId !== ctx.user.id) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Report not found" });
        }
        await deleteReport(input.reportId);
        return { success: true };
      }),

    generateSection: protectedProcedure
      .input(z.object({ reportId: z.number(), sectionId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const apiKey = await requireApiKey(ctx.user.id);

        const report = await getReportById(input.reportId);
        if (!report || report.userId !== ctx.user.id) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Report not found" });
        }

        const sections = await getReportSections(input.reportId);
        const section = sections.find(s => s.id === input.sectionId);
        if (!section) throw new TRPCError({ code: "NOT_FOUND", message: "Section not found" });

        const vars: ReportVariables = {
          industryNameCn: report.industryNameCn,
          industryNameEn: report.industryNameEn,
          hsCode: report.hsCode || undefined,
          reportType: report.reportType as "domestic" | "overseas",
          targetRegion: report.targetRegion,
          companyName: report.companyName,
        };

        await updateSectionStatus(section.id, "generating");

        try {
          const messages = buildGeminiMessages(vars, section, sections);
          const llmMessages = messages.map((m: GeminiMessage) => ({ role: m.role as "system" | "user" | "assistant", content: m.content }));
          const content = await callLLMProvider({ provider: apiKey.provider, apiKey: apiKey.apiKey, messages: llmMessages, maxTokens: 8192 });

          await updateSectionContent(section.id, content, "completed");
          return { success: true, content };
        } catch (error: any) {
          await updateSectionContent(section.id, "", "error", error.message || "Generation failed");
          throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message });
        }
      }),

    generateAll: protectedProcedure
      .input(z.object({ reportId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const apiKey = await requireApiKey(ctx.user.id);

        const report = await getReportById(input.reportId);
        if (!report || report.userId !== ctx.user.id) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Report not found" });
        }

        await updateReportStatus(input.reportId, "generating", 0);

        generateAllSections(input.reportId, apiKey as { apiKey: string; provider: LLMProvider }).catch(err => {
          console.error("[Report Generation Error]", err);
          updateReportStatus(input.reportId, "error");
        });

        return { started: true };
      }),

    updateSection: protectedProcedure
      .input(z.object({
        reportId: z.number(),
        sectionId: z.number(),
        content: z.string(),
      }))
      .mutation(async ({ ctx, input }) => {
        const report = await getReportById(input.reportId);
        if (!report || report.userId !== ctx.user.id) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Report not found" });
        }
        await updateSectionContent(input.sectionId, input.content, "completed");
        return { success: true };
      }),

    qualityCheck: protectedProcedure
      .input(z.object({ reportId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const report = await getReportById(input.reportId);
        if (!report || report.userId !== ctx.user.id) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Report not found" });
        }
        const sections = await getReportSections(input.reportId);
        const issues = runQualityCheck(sections, report.reportType);
        await updateReportQualityCheck(input.reportId, issues);
        return { issues };
      }),

    exportMarkdown: protectedProcedure
      .input(z.object({
        reportId: z.number(),
        mode: z.enum(["full", "brief"]),
      }))
      .query(async ({ ctx, input }) => {
        const report = await getReportById(input.reportId);
        if (!report || report.userId !== ctx.user.id) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Report not found" });
        }
        const sections = await getReportSections(input.reportId);
        const orderMap = new Map(PROMPT_EXECUTION_ORDER.map((p, i) => [p as number, i]));
        sections.sort((a, b) => (orderMap.get(a.promptNumber) ?? 99) - (orderMap.get(b.promptNumber) ?? 99));

        const reportTypeLabel = report.reportType === "domestic" ? "国内营销" : "出海营销";
        let markdown = `# ${report.industryNameCn}行业${reportTypeLabel}线上营销机会洞察报告\n\n`;
        markdown += `> 出品方：${report.companyName} | 目标区域：${report.targetRegion} | 生成日期：${new Date().toLocaleDateString("zh-CN")}\n\n`;
        markdown += `---\n\n`;

        if (input.mode === "brief") {
          const execSummary = sections.find(s => s.promptNumber === 1);
          const priorityMatrix = sections.find(s => s.promptNumber === 4);
          const actionRoadmap = sections.find(s => s.promptNumber === 15);

          if (execSummary?.content) markdown += `## 执行摘要\n\n${execSummary.content}\n\n---\n\n`;
          if (priorityMatrix?.content) markdown += `## 市场优先级矩阵\n\n${priorityMatrix.content}\n\n---\n\n`;
          if (actionRoadmap?.content) markdown += `## 行动路线图\n\n${actionRoadmap.content}\n\n`;
        } else {
          const displayOrder = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];
          for (const promptNum of displayOrder) {
            const section = sections.find(s => s.promptNumber === promptNum);
            if (section?.content) {
              const meta = PROMPT_META[promptNum];
              const heading = meta.chapterLabel === "执行摘要" || meta.chapterLabel === "附录"
                ? `## ${meta.title}`
                : `## ${meta.chapterLabel} ${meta.title}`;
              markdown += `${heading}\n\n${section.content}\n\n---\n\n`;
            }
          }
        }

        return { markdown, filename: `${report.industryNameCn}_${reportTypeLabel}_报告_${input.mode === "brief" ? "精简版" : "完整版"}.md` };
      }),

    /** Export authenticated report as styled HTML for PDF printing */
    exportPdfHtml: protectedProcedure
      .input(z.object({ reportId: z.number() }))
      .query(async ({ ctx, input }) => {
        const report = await getReportById(input.reportId);
        if (!report || report.userId !== ctx.user.id) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Report not found" });
        }
        const sections = await getReportSections(input.reportId);
        const markdown = buildExportMarkdown(report, sections);
        const reportTypeLabel = report.reportType === "domestic" ? "国内营销" : "出海营销";

        const html = markdownToStyledHtml(markdown, {
          title: report.industryNameCn,
          reportType: report.reportType,
          targetRegion: report.targetRegion,
          companyName: report.companyName,
          date: new Date().toLocaleDateString("zh-CN"),
        });

        return { html, filename: `${report.industryNameCn}_${reportTypeLabel}_洞察报告.pdf` };
      }),
  }),

  /** PPT feature waitlist */
  waitlist: router({
    /** Join the PPT waitlist */
    join: publicProcedure
      .input(z.object({
        email: z.string().email("请输入有效的邮筱地址"),
        name: z.string().optional(),
        source: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const { getDb } = await import("./db");
        const { pptWaitlist } = await import("../drizzle/schema");
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "数据库连接失败" });
        try {
          await db.insert(pptWaitlist).values({
            email: input.email.toLowerCase().trim(),
            name: input.name || null,
            source: input.source || "homepage",
          });
          // Notify owner
          const { notifyOwner } = await import("./_core/notification");
          await notifyOwner({
            title: "📧 新用户加入 PPT 内测 Waitlist",
            content: `邮筱: ${input.email}${input.name ? `\n姓名: ${input.name}` : ""}\n来源: ${input.source || "homepage"}`,
          });
          return { success: true, alreadyJoined: false };
        } catch (err: any) {
          // Duplicate email - already joined
          if (err?.code === "ER_DUP_ENTRY" || err?.message?.includes("Duplicate")) {
            return { success: true, alreadyJoined: true };
          }
          throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "加入失败，请稍后重试" });
        }
      }),

    /** Get waitlist count (public) */
    count: publicProcedure.query(async () => {
      const { getDb } = await import("./db");
      const { pptWaitlist } = await import("../drizzle/schema");
      const { sql } = await import("drizzle-orm");
      const db = await getDb();
      if (!db) return { count: 0 };
      const result = await db.select({ count: sql<number>`count(*)` }).from(pptWaitlist);
      return { count: Number(result[0]?.count ?? 0) };
    }),

    /** Admin: list all waitlist entries */
    list: protectedProcedure.query(async ({ ctx }) => {
      if (ctx.user.role !== "admin") {
        throw new TRPCError({ code: "FORBIDDEN", message: "无权限访问" });
      }
      const { getDb } = await import("./db");
      const { pptWaitlist } = await import("../drizzle/schema");
      const { desc } = await import("drizzle-orm");
      const db = await getDb();
      if (!db) return [];
      return db.select().from(pptWaitlist).orderBy(desc(pptWaitlist.createdAt));
    }),
  }),

  /** Showcase - public sample reports */
  showcase: router({
    /** List all published showcase reports */
    list: publicProcedure.query(async () => {
      const { getDb } = await import("./db");
      const { showcaseReports } = await import("../drizzle/schema");
      const { asc, eq: eqFn } = await import("drizzle-orm");
      const db = await getDb();
      if (!db) return [];
      return db
        .select()
        .from(showcaseReports)
        .where(eqFn(showcaseReports.isPublished, true))
        .orderBy(asc(showcaseReports.sortOrder));
    }),

    /** Get a showcase report with all its sections */
    get: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const { getDb } = await import("./db");
        const { showcaseReports, showcaseReportSections } = await import("../drizzle/schema");
        const { asc, eq: eqFn } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) return null;
        const [report] = await db
          .select()
          .from(showcaseReports)
          .where(eqFn(showcaseReports.id, input.id))
          .limit(1);
        if (!report) return null;
        const sections = await db
          .select()
          .from(showcaseReportSections)
          .where(eqFn(showcaseReportSections.showcaseReportId, input.id))
          .orderBy(asc(showcaseReportSections.promptNumber));
        return { ...report, sections };
      }),
  }),

  /** Referral & Credits system */
  referral: router({
    /** Get current user's referral code and credits balance */
    getMyInfo: protectedProcedure.query(async ({ ctx }) => {
      const code = await getOrCreateReferralCode(ctx.user.id);
      const credits = await getUserCredits(ctx.user.id);
      const history = await getReferralHistory(ctx.user.id);
      return { referralCode: code, credits, history };
    }),

    /** Get referral code info (public - for landing page preview) */
    getCodeInfo: publicProcedure
      .input(z.object({ code: z.string() }))
      .query(async ({ input }) => {
        const user = await getUserByReferralCode(input.code.toUpperCase());
        if (!user) return null;
        return { referrerName: user.name || "一位用户" };
      }),

    /** Claim a referral reward after registration */
    claimReferral: protectedProcedure
      .input(z.object({ referralCode: z.string() }))
      .mutation(async ({ ctx, input }) => {
        const referrer = await getUserByReferralCode(input.referralCode.toUpperCase());
        if (!referrer) return { success: false, message: "邀请码无效" };
        if (referrer.id === ctx.user.id) return { success: false, message: "不能使用自己的邀请码" };
        const success = await processReferral(referrer.id, ctx.user.id);
        if (!success) return { success: false, message: "邀请码已使用或已被邀请过" };
        return { success: true, message: "邀请奖励已发放！双方各获得 1 次免费生成机会" };
      }),

    /** Get credits balance only */
    getCredits: protectedProcedure.query(async ({ ctx }) => {
      return { credits: await getUserCredits(ctx.user.id) };
    }),
  }),
  /** ==================== Feedback Routes ==================== */
  feedback: router({
    /** Submit feedback (public - works for both guests and authenticated users) */
    submit: publicProcedure
      .input(z.object({
        type: z.enum(["bug", "feature", "general", "praise"]),
        content: z.string().min(5).max(2000),
        email: z.string().email().optional(),
        pageUrl: z.string().max(500).optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const db = await getDb();
        const userId = ctx.user?.id ?? null;
        await db!.insert(feedbacks).values({
          userId,
          type: input.type,
          content: input.content,
          email: input.email || null,
          pageUrl: input.pageUrl || null,
        });
        // Notify owner
        await notifyOwner({
          title: `新用户反馈：${input.type === "bug" ? "🐛 Bug报告" : input.type === "feature" ? "✨ 功能建议" : input.type === "praise" ? "🌟 好评" : "💬 一般反馈"}`,
          content: `${input.content}${input.email ? `\n\n联系邮箱：${input.email}` : ""}${input.pageUrl ? `\n页面：${input.pageUrl}` : ""}`,
        });
        return { success: true };
      }),
  }),
});
/** Build Gemini messagess for a section with context from prior sections */
function buildGeminiMessages(
  vars: ReportVariables,
  section: { id: number; promptNumber: number; chapterLabel: string; title: string },
  allSections: Array<{ id: number; promptNumber: number; chapterLabel: string; title: string; content: string | null; status: string }>
): GeminiMessage[] {
  const systemMsg = buildSystemMessage(vars);
  const userPrompt = getPromptForSection(section.promptNumber, vars);

  const orderMap = new Map(PROMPT_EXECUTION_ORDER.map((p, i) => [p as number, i]));
  const completedSections = allSections
    .filter(s => s.status === "completed" && s.id !== section.id && s.content)
    .sort((a, b) => (orderMap.get(a.promptNumber) ?? 99) - (orderMap.get(b.promptNumber) ?? 99));

  const messages: GeminiMessage[] = [
    { role: "system", content: systemMsg },
  ];

  if (completedSections.length > 0) {
    const contextSummary = completedSections
      .map(s => `### ${s.chapterLabel} ${s.title}\n${(s.content || "").slice(0, 800)}...`)
      .join("\n\n");
    messages.push({
      role: "user",
      content: `以下是已完成的报告章节摘要，请在此基础上继续分析，保持数据和结论的一致性：\n\n${contextSummary}`,
    });
    messages.push({
      role: "assistant",
      content: "好的，我已经了解了之前章节的分析内容，将在此基础上保持一致性继续撰写。",
    });
  }

  messages.push({ role: "user", content: userPrompt });
  return messages;
}

/** Get parallel batches for a given report mode */
function getParallelBatches(mode: ReportMode): readonly number[][] {
  if (mode === "quick") {
    return [QUICK_MODE_PARALLEL_BATCH as unknown as number[], QUICK_MODE_FINAL as unknown as number[]];
  }
  return [
    FULL_MODE_BATCH_1 as unknown as number[],
    FULL_MODE_BATCH_2 as unknown as number[],
    FULL_MODE_BATCH_3 as unknown as number[],
    FULL_MODE_BATCH_4 as unknown as number[],
  ];
}

/** Get maxTokens based on mode - quick mode uses smaller token limit for speed */
function getMaxTokens(mode: ReportMode, promptNum: number): number {
  if (mode === "quick") {
    // Quick mode: shorter output for speed
    return promptNum === 1 ? 2048 : 3072;
  }
  // Full mode: standard output
  return 6144;
}

/** Build lighter context for parallel generation - only include brief summaries */
function buildLightContext(
  vars: ReportVariables,
  section: { id: number; promptNumber: number; chapterLabel: string; title: string },
  allSections: Array<{ id: number; promptNumber: number; chapterLabel: string; title: string; content: string | null; status: string }>,
  mode: ReportMode
): GeminiMessage[] {
  const systemMsg = buildSystemMessage(vars);
  const userPrompt = getPromptForSection(section.promptNumber, vars);

  const messages: GeminiMessage[] = [
    { role: "system", content: systemMsg },
  ];

  // For quick mode, skip context entirely for parallel batch (no prior sections)
  // For full mode, include brief context from completed sections
  const completedSections = allSections
    .filter(s => s.status === "completed" && s.id !== section.id && s.content)
    .sort((a, b) => a.promptNumber - b.promptNumber);

  if (completedSections.length > 0) {
    const maxContextChars = mode === "quick" ? 300 : 500;
    const contextSummary = completedSections
      .map(s => `### ${s.chapterLabel} ${s.title}\n${(s.content || "").slice(0, maxContextChars)}...`)
      .join("\n\n");
    messages.push({
      role: "user",
      content: `以下是已完成的报告章节摘要，请保持数据和结论的一致性：\n\n${contextSummary}`,
    });
    messages.push({
      role: "assistant",
      content: "好的，我将保持一致性继续撰写。",
    });
  }

  // Add speed instruction for quick mode
  if (mode === "quick") {
    messages.push({
      role: "user",
      content: `${userPrompt}\n\n注意：请精炼输出，控制篇幅在800-1200字以内，重点突出核心数据和结论，减少冗余描述。`,
    });
  } else {
    messages.push({ role: "user", content: userPrompt });
  }

  return messages;
}

/** Generate a batch of sections in parallel */
async function generateBatchParallel(
  sections: Array<{ id: number; promptNumber: number; chapterLabel: string; title: string; content: string | null; status: string }>,
  batchPromptNums: number[],
  allSections: Array<{ id: number; promptNumber: number; chapterLabel: string; title: string; content: string | null; status: string }>,
  vars: ReportVariables,
  mode: ReportMode,
  callLLM: (messages: GeminiMessage[], maxTokens: number) => Promise<string>,
  updateStatus: (sectionId: number, status: string) => Promise<void>,
  updateContent: (sectionId: number, content: string, status: string, errorMessage?: string) => Promise<void>,
) {
  const batchSections = batchPromptNums
    .map(pn => sections.find(s => s.promptNumber === pn))
    .filter((s): s is NonNullable<typeof s> => !!s && !(s.status === "completed" && s.content));

  if (batchSections.length === 0) return;

  // Mark all as generating
  await Promise.all(batchSections.map(s => updateStatus(s.id, "generating")));

  // Generate all in parallel
  const results = await Promise.allSettled(
    batchSections.map(async (section) => {
      const messages = buildLightContext(vars, section, allSections, mode);
      const maxTokens = getMaxTokens(mode, section.promptNumber);
      const content = await callLLM(messages, maxTokens);
      return { section, content };
    })
  );

  // Process results
  for (const result of results) {
    if (result.status === "fulfilled") {
      const { section, content } = result.value;
      await updateContent(section.id, content, "completed");
      section.content = content;
      section.status = "completed";
    } else {
      // Find which section failed
      const idx = results.indexOf(result);
      const section = batchSections[idx];
      if (section) {
        const errMsg = result.reason?.message || "Generation failed";
        console.error(`[Section ${section.promptNumber} Error]`, errMsg);
        await updateContent(section.id, "", "error", errMsg);
        section.status = "error";
      }
    }
  }
}

/** Background function to generate all sections with parallel batches (authenticated, multi-provider) */
async function generateAllSections(reportId: number, apiKeyInfo: { apiKey: string; provider: LLMProvider }) {
  const report = await getReportById(reportId);
  if (!report) throw new Error("Report not found");

  const mode = (report.reportMode || "full") as ReportMode;
  const vars: ReportVariables = {
    industryNameCn: report.industryNameCn,
    industryNameEn: report.industryNameEn,
    hsCode: report.hsCode || undefined,
    reportType: report.reportType as "domestic" | "overseas",
    targetRegion: report.targetRegion,
    companyName: report.companyName,
  };

  const allSections = await getReportSections(reportId);
  const batches = getParallelBatches(mode);
  let completedSoFar = 0;

  const callLLM = async (messages: GeminiMessage[], maxTokens: number) => {
    const llmMessages = messages.map(m => ({ role: m.role as "system" | "user" | "assistant", content: m.content }));
    return callLLMProvider({ provider: apiKeyInfo.provider, apiKey: apiKeyInfo.apiKey, messages: llmMessages, maxTokens });
  };

  for (const batch of batches) {
    await updateReportStatus(reportId, "generating", completedSoFar);
    await generateBatchParallel(
      allSections, batch as number[], allSections, vars, mode,
      callLLM,
      (id, status) => updateSectionStatus(id, status as "pending" | "generating" | "completed" | "error"),
      (id, content, status, err) => updateSectionContent(id, content, status as "completed" | "error", err),
    );
    completedSoFar += batch.length;
  }

  const finalSections = await getReportSections(reportId);
  const issues = runQualityCheck(finalSections, report.reportType);
  await updateReportQualityCheck(reportId, issues);

  const hasErrors = finalSections.some(s => s.status === "error");
  const execOrder = getExecutionOrder(mode);
  await updateReportStatus(reportId, hasErrors ? "error" : "completed", execOrder.length);
}

/** Background function to generate all guest sections with parallel batches (uses built-in LLM / Manus credits) */
async function generateGuestAllSections(reportId: number) {
  const report = await getGuestReportById(reportId);
  if (!report) throw new Error("Guest report not found");

  const mode = (report.reportMode || "quick") as ReportMode;
  const vars: ReportVariables = {
    industryNameCn: report.industryNameCn,
    industryNameEn: report.industryNameEn,
    hsCode: report.hsCode || undefined,
    reportType: report.reportType as "domestic" | "overseas",
    targetRegion: report.targetRegion,
    companyName: report.companyName,
  };

  const allSections = await getGuestReportSections(reportId);
  const batches = getParallelBatches(mode);
  let completedSoFar = 0;

  const callLLM = async (messages: GeminiMessage[], maxTokens: number) => {
    // Override maxTokens for built-in LLM
    const llmMessages: LLMMessage[] = messages.map(m => ({
      role: m.role as "system" | "user" | "assistant",
      content: m.content,
    }));
    const result = await invokeLLM({ messages: llmMessages, maxTokens });
    const content = result.choices?.[0]?.message?.content;
    if (!content) throw new Error("LLM返回内容为空");
    if (typeof content === "string") return content;
    if (Array.isArray(content)) {
      return content.map(part => {
        if (typeof part === "string") return part;
        if (part.type === "text") return part.text;
        return "";
      }).join("");
    }
    return String(content);
  };

  for (const batch of batches) {
    await updateGuestReportStatus(reportId, "generating", completedSoFar);
    await generateBatchParallel(
      allSections, batch as number[], allSections, vars, mode,
      callLLM,
      (id, status) => updateGuestSectionStatus(id, status as "pending" | "generating" | "completed" | "error"),
      (id, content, status, err) => updateGuestSectionContent(id, content, status as "completed" | "error", err),
    );
    completedSoFar += batch.length;
  }

  const finalSections = await getGuestReportSections(reportId);
  const issues = runQualityCheck(finalSections, report.reportType);
  await updateGuestReportQualityCheck(reportId, issues);

  const hasErrors = finalSections.some(s => s.status === "error");
  const execOrder = getExecutionOrder(mode);
  await updateGuestReportStatus(reportId, hasErrors ? "error" : "completed", execOrder.length);
}

export type AppRouter = typeof appRouter;
