/**
 * Unified type exports
 * Import shared types from this single entry point.
 */

export type * from "../drizzle/schema";
export * from "./_core/errors";

/** Report variables that user fills in */
export interface ReportVariables {
  industryNameCn: string;
  industryNameEn: string;
  hsCode?: string;
  reportType: "domestic" | "overseas";
  targetRegion: string;
  companyName: string;
}

/** Report generation mode */
export type ReportMode = "quick" | "full";

/** Prompt execution order: #0 init → #2-#16 chapters → #1 summary (last) */
export const PROMPT_EXECUTION_ORDER = [0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 1] as const;

/**
 * Quick mode: 6 core chapters only, all parallel except summary last
 * Batch 1 (parallel): #2 市场规模, #3 地区需求, #4 优先级矩阵, #13 营销策略, #15 行动路线图
 * Batch 2 (sequential): #1 执行摘要 (needs context from batch 1)
 */
export const QUICK_MODE_PROMPTS = [2, 3, 4, 13, 15, 1] as const;
export const QUICK_MODE_PARALLEL_BATCH: readonly number[] = [2, 3, 4, 13, 15];
export const QUICK_MODE_FINAL: readonly number[] = [1];

/**
 * Full mode: all 17 chapters, parallelized in batches
 * Batch 1 (sequential): #0 初始化
 * Batch 2 (parallel): #2-#12 (11 chapters, data & analysis)
 * Batch 3 (parallel): #13-#16 (4 chapters, strategy & appendix, depend on batch 2)
 * Batch 4 (sequential): #1 执行摘要 (needs all context)
 */
export const FULL_MODE_BATCH_1: readonly number[] = [0];
export const FULL_MODE_BATCH_2: readonly number[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
export const FULL_MODE_BATCH_3: readonly number[] = [13, 14, 15, 16];
export const FULL_MODE_BATCH_4: readonly number[] = [1];

/** Get execution order for a given mode */
export function getExecutionOrder(mode: ReportMode): readonly number[] {
  if (mode === "quick") return QUICK_MODE_PROMPTS;
  return PROMPT_EXECUTION_ORDER;
}

/** Prompt metadata for display */
export const PROMPT_META: Record<number, { title: string; chapterLabel: string; description: string }> = {
  0:  { title: "报告初始化", chapterLabel: "初始化", description: "建立行业上下文与分析框架" },
  1:  { title: "执行摘要", chapterLabel: "执行摘要", description: "全报告核心发现与行动建议（最后生成）" },
  2:  { title: "市场规模与增长趋势", chapterLabel: "1.1", description: "行业整体市场规模、CAGR与预测" },
  3:  { title: "地区需求深度分析", chapterLabel: "1.2", description: "Top 10需求地区排名与深度拆解" },
  4:  { title: "市场优先级评分矩阵", chapterLabel: "1.3", description: "量化评分确定高/中/低优先级市场" },
  5:  { title: "数字基础设施概况", chapterLabel: "2.1", description: "目标市场互联网与数字化水平" },
  6:  { title: "搜索引擎与B2B平台生态", chapterLabel: "2.2", description: "搜索引擎份额与B2B采购平台分析" },
  7:  { title: "社交媒体与内容平台习惯", chapterLabel: "2.3", description: "B2B决策者的社媒使用行为" },
  8:  { title: "B2B买家线上采购画像", chapterLabel: "2.4", description: "买家角色、决策链路与内容偏好" },
  9:  { title: "数字营销成本基准", chapterLabel: "2.5", description: "各渠道CPC/CPM与获客成本参考" },
  10: { title: "行业线上营销现状扫描", chapterLabel: "3.1", description: "行业整体线上营销成熟度分级" },
  11: { title: "标杆企业案例拆解", chapterLabel: "3.2", description: "3-5家线上营销优秀企业深度分析" },
  12: { title: "竞争差距与机会分析", chapterLabel: "3.3-3.4", description: "与竞争对手的线上营销能力对比" },
  13: { title: "线上营销进入策略", chapterLabel: "4.1", description: "渠道组合、内容策略与预算规划" },
  14: { title: "合规风险与常见误区", chapterLabel: "4.2-4.4", description: "法规、文化禁忌与Top 10避坑指南" },
  15: { title: "行动路线图与KPI", chapterLabel: "5", description: "分阶段执行计划与考核指标" },
  16: { title: "附录", chapterLabel: "附录", description: "数据来源、术语表与工具清单" },
};

/** Quality check issue types */
export interface QualityIssue {
  type: "missing_source" | "placeholder_remaining" | "empty_section" | "data_stale" | "scenario_mismatch" | "case_unverifiable";
  severity: "error" | "warning";
  section: string;
  description: string;
}
