import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Tag, CheckCircle2, Sparkles, Wrench, Bug, Zap } from "lucide-react";

interface VersionEntry {
  version: string;
  date: string;
  title: string;
  type: "feature" | "improvement" | "fix";
  items: string[];
}

const VERSION_HISTORY: VersionEntry[] = [
  {
    version: "1.14.0",
    date: "2026-03-10",
    title: "产品体验全面优化",
    type: "improvement",
    items: [
      "禁止 LaTeX 语法，表格展示更清晰专业",
      "导出按鈕移至页面顶部，操作更便捷",
      "历史报告卡片新增简版/完整版标识和章节数显示",
      "侧边栏新增「报告样本」入口",
      "HS编码和报告出品方字段新增详细说明",
      "快速填充模板扩充至 6 个行业（新增医疗器械、储能电池、工业自动化）",
    ],
  },
  {
    version: "1.13.0",
    date: "2026-03-10",
    title: "PPT 封面封底集成",
    type: "feature",
    items: [
      "报告 PDF 使用真实品牌封面图片（中企集团研究院风格）",
      "封面动态叠加报告标题、类型、区域、日期、出品方",
      "最后一页自动生成品牌封底",
    ],
  },
  {
    version: "1.11.0",
    date: "2026-03-06",
    title: "报告内容逻辑优化",
    type: "improvement",
    items: [
      "移除内向表述，面向外部客户传播",
      "历史数据使用准确数据替代预估",
      "免责条款新增权威数据来源平台列表",
    ],
  },
  {
    version: "1.10.0",
    date: "2026-03-06",
    title: "报告排版设计升级",
    type: "improvement",
    items: [
      "内容页采用蓝色渐变专业排版",
      "章节标题、表格、代码块样式全面优化",
      "页眉页脚显示公司名称、日期、页码",
    ],
  },
  {
    version: "1.8.0",
    date: "2026-03-06",
    title: "Token 消耗显示",
    type: "feature",
    items: [
      "报告生成前显示预计消耗的用户 API token 数量",
      "简版报告预计消耗 5,000 tokens",
      "完整版报告预计消耗 15,000 tokens",
      "用户 API Key 自主控制成本，消耗来自用户自己的账户",
    ],
  },
  {
    version: "1.7.0",
    date: "2026-03-06",
    title: "多模型 API 支持 & 用户反馈",
    type: "feature",
    items: [
      "新增 DeepSeek、Kimi（月之暗面）、MiniMax、豆包 API 支持",
      "每个 API 提供商均附带详细获取教程（含步骤截图指引）",
      "全站浮动反馈按钮：支持 Bug 报告、功能建议、好评、一般反馈",
      "反馈提交后自动通知 Owner，支持匿名和实名反馈",
    ],
  },
  {
    version: "1.6.0",
    date: "2026-03-05",
    title: "推荐好友 & Credits 额度系统",
    type: "feature",
    items: [
      "推荐好友功能：生成专属邀请链接，双方各获 1 次免费额度",
      "Credits 额度系统：侧边栏实时显示剩余免费次数",
      "邀请记录页：查看所有邀请历史和奖励状态",
      "首页自动处理邀请码，注册后立即发放奖励",
    ],
  },
  {
    version: "1.5.0",
    date: "2026-03-05",
    title: "Showcase 样本展示 & PPT Waitlist",
    type: "feature",
    items: [
      "新增报告样本展示页，展示 4 个行业的 AI 生成样本",
      "首页新增 PPT 功能内测预告区域",
      "Waitlist 邮筱收集，报名即可获取内测资格",
      "首页底部新增开发者署名",
    ],
  },
  {
    version: "1.4.0",
    date: "2026-03-05",
    title: "简版模式 & 并行生成加速",
    type: "feature",
    items: [
      "新增简版报告模式（6个核心章节，约1分钟完成）",
      "章节并行生成引擎，完整版速度提升 3-5 倍",
      "表单新增报告模式选择（简版/完整版）",
      "优化进度提示，显示预估完成时间",
    ],
  },
  {
    version: "1.3.0",
    date: "2026-03-05",
    title: "PDF导出 & 版本历史",
    type: "feature",
    items: [
      "新增 PDF 导出功能（支持浏览器打印保存）",
      "新增版本发布历史查看",
      "新增开发者署名",
    ],
  },
  {
    version: "1.2.0",
    date: "2026-03-04",
    title: "访客免费体验",
    type: "feature",
    items: [
      "新增访客免费体验模式（每IP限1次）",
      "使用内置 LLM 为访客生成报告",
      "访客报告详情页独立展示",
    ],
  },
  {
    version: "1.1.0",
    date: "2026-03-03",
    title: "质量检查 & 导出",
    type: "improvement",
    items: [
      "新增报告质量自动检查",
      "支持 Markdown 完整版/精简版导出",
      "章节内容支持手动编辑",
      "优化报告生成进度展示",
    ],
  },
  {
    version: "1.0.0",
    date: "2026-03-02",
    title: "首次发布",
    type: "feature",
    items: [
      "17章节 B2B 行业营销报告生成",
      "支持国内营销 & 出海营销两种场景",
      "用户自有 Gemini API Key 配置",
      "报告历史管理",
    ],
  },
];

const typeIcon = {
  feature: <Sparkles className="h-3 w-3" />,
  improvement: <Zap className="h-3 w-3" />,
  fix: <Bug className="h-3 w-3" />,
};

const typeBadge = {
  feature: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20",
  improvement: "bg-blue-500/15 text-blue-400 border-blue-500/20",
  fix: "bg-amber-500/15 text-amber-400 border-amber-500/20",
};

const typeLabel = {
  feature: "新功能",
  improvement: "优化",
  fix: "修复",
};

export default function VersionHistory() {
  const latestVersion = VERSION_HISTORY[0]?.version || "1.0.0";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-xs text-muted-foreground/60 hover:text-muted-foreground gap-1.5 font-mono"
        >
          <Tag className="h-3 w-3" />
          v{latestVersion}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-80 max-h-[480px] overflow-y-auto p-0"
      >
        {/* Header */}
        <div className="px-4 py-3 border-b border-border/30 sticky top-0 bg-popover z-10">
          <h3 className="text-sm font-semibold text-foreground">版本发布历史</h3>
          <p className="text-xs text-muted-foreground mt-0.5">当前版本 v{latestVersion}</p>
        </div>

        {/* Version entries */}
        <div className="py-1">
          {VERSION_HISTORY.map((entry, idx) => (
            <div
              key={entry.version}
              className={`px-4 py-3 ${idx < VERSION_HISTORY.length - 1 ? "border-b border-border/10" : ""}`}
            >
              {/* Version header */}
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-mono font-semibold text-foreground">
                    v{entry.version}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium border ${typeBadge[entry.type]}`}
                  >
                    {typeIcon[entry.type]}
                    {typeLabel[entry.type]}
                  </span>
                </div>
                <span className="text-[10px] text-muted-foreground/50 font-mono">
                  {entry.date}
                </span>
              </div>

              {/* Title */}
              <p className="text-xs font-medium text-foreground/80 mb-1.5">{entry.title}</p>

              {/* Change items */}
              <ul className="space-y-1">
                {entry.items.map((item, i) => (
                  <li key={i} className="flex items-start gap-1.5 text-xs text-muted-foreground">
                    <CheckCircle2 className="h-3 w-3 text-primary/50 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
