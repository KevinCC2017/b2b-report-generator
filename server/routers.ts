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
} from "./db";
import { invokeLLM } from "./_core/llm";
import { getPromptForSection, buildSystemMessage } from "./promptTemplates";
import { PROMPT_EXECUTION_ORDER, PROMPT_META, type ReportVariables, type QualityIssue } from "../shared/types";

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

    // Check empty sections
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

    // Check for remaining placeholders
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

    // Check for missing data sources (skip for init and appendix)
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

    // Check scenario mismatch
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

  report: router({
    /** Create a new report with variables */
    create: protectedProcedure
      .input(reportVariablesSchema)
      .mutation(async ({ ctx, input }) => {
        const reportId = await createReport({
          userId: ctx.user.id,
          industryNameCn: input.industryNameCn,
          industryNameEn: input.industryNameEn,
          hsCode: input.hsCode || null,
          reportType: input.reportType,
          targetRegion: input.targetRegion,
          companyName: input.companyName,
          status: "draft",
          currentPromptIndex: 0,
        });
        return { reportId };
      }),

    /** List user's reports */
    list: protectedProcedure.query(async ({ ctx }) => {
      return getReportsByUserId(ctx.user.id);
    }),

    /** Get single report with sections */
    get: protectedProcedure
      .input(z.object({ reportId: z.number() }))
      .query(async ({ ctx, input }) => {
        const report = await getReportById(input.reportId);
        if (!report || report.userId !== ctx.user.id) {
          throw new Error("Report not found");
        }
        const sections = await getReportSections(input.reportId);
        // Sort sections by execution order
        const orderMap = new Map(PROMPT_EXECUTION_ORDER.map((p, i) => [p as number, i]));
        sections.sort((a, b) => (orderMap.get(a.promptNumber) ?? 99) - (orderMap.get(b.promptNumber) ?? 99));
        return { report, sections };
      }),

    /** Delete a report */
    delete: protectedProcedure
      .input(z.object({ reportId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const report = await getReportById(input.reportId);
        if (!report || report.userId !== ctx.user.id) {
          throw new Error("Report not found");
        }
        await deleteReport(input.reportId);
        return { success: true };
      }),

    /** Generate a single section */
    generateSection: protectedProcedure
      .input(z.object({ reportId: z.number(), sectionId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const report = await getReportById(input.reportId);
        if (!report || report.userId !== ctx.user.id) {
          throw new Error("Report not found");
        }

        const sections = await getReportSections(input.reportId);
        const section = sections.find(s => s.id === input.sectionId);
        if (!section) throw new Error("Section not found");

        const vars: ReportVariables = {
          industryNameCn: report.industryNameCn,
          industryNameEn: report.industryNameEn,
          hsCode: report.hsCode || undefined,
          reportType: report.reportType as "domestic" | "overseas",
          targetRegion: report.targetRegion,
          companyName: report.companyName,
        };

        // Mark section as generating
        await updateSectionStatus(section.id, "generating");

        try {
          const systemMsg = buildSystemMessage(vars);
          const userPrompt = getPromptForSection(section.promptNumber, vars);

          // Build context from previously completed sections
          const completedSections = sections
            .filter(s => s.status === "completed" && s.id !== section.id && s.content)
            .sort((a, b) => {
              const orderMap = new Map(PROMPT_EXECUTION_ORDER.map((p, i) => [p as number, i]));
              return (orderMap.get(a.promptNumber) ?? 99) - (orderMap.get(b.promptNumber) ?? 99);
            });

          const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
            { role: "system", content: systemMsg },
          ];

          // Add context from prior sections (summarized to save tokens)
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

          const response = await invokeLLM({ messages });
          const rawContent = response.choices?.[0]?.message?.content;
          const content = typeof rawContent === "string" ? rawContent : (rawContent?.map((c: any) => c.text || "").join("") || "");

          await updateSectionContent(section.id, content, "completed");
          return { success: true, content };
        } catch (error: any) {
          await updateSectionContent(section.id, "", "error", error.message || "Generation failed");
          throw error;
        }
      }),

    /** Generate all sections sequentially */
    generateAll: protectedProcedure
      .input(z.object({ reportId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const report = await getReportById(input.reportId);
        if (!report || report.userId !== ctx.user.id) {
          throw new Error("Report not found");
        }

        await updateReportStatus(input.reportId, "generating", 0);

        // Run generation in background (non-blocking)
        generateAllSections(input.reportId).catch(err => {
          console.error("[Report Generation Error]", err);
          updateReportStatus(input.reportId, "error");
        });

        return { success: true, message: "Generation started" };
      }),

    /** Update section content manually */
    updateSection: protectedProcedure
      .input(z.object({
        reportId: z.number(),
        sectionId: z.number(),
        content: z.string(),
      }))
      .mutation(async ({ ctx, input }) => {
        const report = await getReportById(input.reportId);
        if (!report || report.userId !== ctx.user.id) {
          throw new Error("Report not found");
        }
        await updateSectionContent(input.sectionId, input.content, "completed");
        return { success: true };
      }),

    /** Run quality check */
    qualityCheck: protectedProcedure
      .input(z.object({ reportId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const report = await getReportById(input.reportId);
        if (!report || report.userId !== ctx.user.id) {
          throw new Error("Report not found");
        }
        const sections = await getReportSections(input.reportId);
        const issues = runQualityCheck(sections, report.reportType);
        await updateReportQualityCheck(input.reportId, issues);
        return { issues };
      }),

    /** Export report as markdown */
    exportMarkdown: protectedProcedure
      .input(z.object({
        reportId: z.number(),
        mode: z.enum(["full", "brief"]),
      }))
      .query(async ({ ctx, input }) => {
        const report = await getReportById(input.reportId);
        if (!report || report.userId !== ctx.user.id) {
          throw new Error("Report not found");
        }
        const sections = await getReportSections(input.reportId);
        const orderMap = new Map(PROMPT_EXECUTION_ORDER.map((p, i) => [p as number, i]));
        sections.sort((a, b) => (orderMap.get(a.promptNumber) ?? 99) - (orderMap.get(b.promptNumber) ?? 99));

        const reportTypeLabel = report.reportType === "domestic" ? "国内营销" : "出海营销";
        let markdown = `# ${report.industryNameCn}行业${reportTypeLabel}线上营销机会洞察报告\n\n`;
        markdown += `> 出品方：${report.companyName} | 目标区域：${report.targetRegion} | 生成日期：${new Date().toLocaleDateString("zh-CN")}\n\n`;
        markdown += `---\n\n`;

        if (input.mode === "brief") {
          // Brief mode: executive summary + key tables + conclusions
          const execSummary = sections.find(s => s.promptNumber === 1);
          const priorityMatrix = sections.find(s => s.promptNumber === 4);
          const actionRoadmap = sections.find(s => s.promptNumber === 15);

          if (execSummary?.content) {
            markdown += `## 执行摘要\n\n${execSummary.content}\n\n---\n\n`;
          }
          if (priorityMatrix?.content) {
            markdown += `## 市场优先级矩阵\n\n${priorityMatrix.content}\n\n---\n\n`;
          }
          if (actionRoadmap?.content) {
            markdown += `## 行动路线图\n\n${actionRoadmap.content}\n\n`;
          }
        } else {
          // Full mode: all sections in report order
          // Reorder for report display: exec summary first, then chapters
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
  }),
});

/** Background function to generate all sections sequentially */
async function generateAllSections(reportId: number) {
  const report = await getReportById(reportId);
  if (!report) throw new Error("Report not found");

  const vars: ReportVariables = {
    industryNameCn: report.industryNameCn,
    industryNameEn: report.industryNameEn,
    hsCode: report.hsCode || undefined,
    reportType: report.reportType as "domestic" | "overseas",
    targetRegion: report.targetRegion,
    companyName: report.companyName,
  };

  const allSections = await getReportSections(reportId);
  const orderMap = new Map(PROMPT_EXECUTION_ORDER.map((p, i) => [p as number, i]));

  for (let i = 0; i < PROMPT_EXECUTION_ORDER.length; i++) {
    const promptNum = PROMPT_EXECUTION_ORDER[i];
    const section = allSections.find(s => s.promptNumber === promptNum);
    if (!section) continue;

    // Skip already completed sections
    if (section.status === "completed" && section.content) continue;

    await updateReportStatus(reportId, "generating", i);
    await updateSectionStatus(section.id, "generating");

    try {
      const systemMsg = buildSystemMessage(vars);
      const userPrompt = getPromptForSection(promptNum, vars);

      // Build context from completed sections
      const completedSections = allSections
        .filter(s => s.status === "completed" && s.content)
        .sort((a, b) => (orderMap.get(a.promptNumber) ?? 99) - (orderMap.get(b.promptNumber) ?? 99));

      const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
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

      const response = await invokeLLM({ messages });
      const rawContent = response.choices?.[0]?.message?.content;
      const content = typeof rawContent === "string" ? rawContent : (rawContent?.map((c: any) => c.text || "").join("") || "");

      await updateSectionContent(section.id, content, "completed");
      // Update in-memory reference for subsequent context
      section.content = content;
      section.status = "completed";
    } catch (error: any) {
      console.error(`[Section ${promptNum} Error]`, error.message);
      await updateSectionContent(section.id, "", "error", error.message || "Generation failed");
      section.status = "error";
      // Continue to next section even if one fails
    }
  }

  // Run quality check after all sections are done
  const finalSections = await getReportSections(reportId);
  const issues = runQualityCheck(finalSections, report.reportType);
  await updateReportQualityCheck(reportId, issues);

  const hasErrors = finalSections.some(s => s.status === "error");
  await updateReportStatus(reportId, hasErrors ? "error" : "completed", PROMPT_EXECUTION_ORDER.length);
}

export type AppRouter = typeof appRouter;
