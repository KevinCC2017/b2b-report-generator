import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, MapPin, Globe, Sparkles, ArrowRight, ChevronDown, ChevronUp } from "lucide-react";
import { useLocation, useParams } from "wouter";
import { useState } from "react";
import { Streamdown } from "streamdown";

const REPORT_TYPE_LABELS: Record<string, string> = {
  overseas: "出海营销",
  domestic: "国内营销",
};

const INDUSTRY_ICONS: Record<string, string> = {
  "工业阀门": "🔧",
  "新能源储能": "⚡",
  "医疗器械": "🏥",
  "数控机床": "⚙️",
};

function SectionCard({
  section,
  accentColor,
  defaultOpen = false,
}: {
  section: { promptNumber: number; title: string; chapterLabel: string; content: string | null };
  accentColor: string;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border border-border/20 rounded-xl overflow-hidden">
      <button
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-muted/30 transition-colors text-left"
        onClick={() => setOpen(!open)}
      >
        <div className="flex items-center gap-3">
          <span
            className="text-xs font-mono px-2 py-0.5 rounded-md"
            style={{ background: `${accentColor}15`, color: accentColor }}
          >
            {section.chapterLabel}
          </span>
          <span className="font-semibold text-sm">{section.title}</span>
        </div>
        {open ? (
          <ChevronUp className="h-4 w-4 text-muted-foreground shrink-0" />
        ) : (
          <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
        )}
      </button>
      {open && (
        <div className="px-5 pb-5 border-t border-border/10">
          <div className="pt-4 prose prose-sm prose-invert max-w-none">
            <Streamdown>{section.content || "*内容暂无*"}</Streamdown>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ShowcaseDetail() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const reportId = parseInt(params.id || "0");

  const { data: report, isLoading } = trpc.showcase.get.useQuery(
    { id: reportId },
    { enabled: !!reportId }
  );

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <Skeleton className="h-8 w-32 mb-8" />
          <Skeleton className="h-12 w-64 mb-4" />
          <Skeleton className="h-6 w-48 mb-8" />
          <div className="space-y-4">
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-16 w-full" />)}
          </div>
        </div>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">📭</div>
          <h3 className="text-xl font-semibold mb-2">报告不存在</h3>
          <Button onClick={() => setLocation("/showcase")}>返回样本列表</Button>
        </div>
      </div>
    );
  }

  const icon = INDUSTRY_ICONS[report.industryNameCn] || "📊";
  const typeLabel = REPORT_TYPE_LABELS[report.reportType] || report.reportType;
  const color = report.accentColor || "#c9993a";

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border/20 bg-background/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            className="gap-2 text-muted-foreground"
            onClick={() => setLocation("/showcase")}
          >
            <ArrowLeft className="h-4 w-4" />
            返回样本列表
          </Button>
          <Button size="sm" className="gap-2" onClick={() => setLocation("/")}>
            <Sparkles className="h-4 w-4" />
            生成我的报告
          </Button>
        </div>
      </div>

      {/* Report header */}
      <div className="max-w-4xl mx-auto px-4 pt-10 pb-8">
        {/* Accent bar */}
        <div
          className="h-1 w-24 rounded-full mb-6"
          style={{ background: `linear-gradient(90deg, ${color}, ${color}44)` }}
        />

        <div className="flex items-start gap-4 mb-6">
          <div
            className="h-16 w-16 rounded-2xl flex items-center justify-center text-3xl shrink-0"
            style={{ background: `${color}15`, border: `1px solid ${color}30` }}
          >
            {icon}
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h1 className="text-3xl font-bold">{report.industryNameCn}</h1>
              <Badge
                variant="outline"
                className="text-xs"
                style={{ borderColor: `${color}40`, color }}
              >
                {typeLabel}
              </Badge>
            </div>
            <p className="text-muted-foreground text-sm">{report.industryNameEn}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-4 text-sm text-muted-foreground mb-8">
          <div className="flex items-center gap-1.5">
            <MapPin className="h-4 w-4" />
            <span>{report.targetRegion}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Globe className="h-4 w-4" />
            <span>出品方：{report.companyName}</span>
          </div>
          {report.hsCode && (
            <div className="flex items-center gap-1.5">
              <span className="text-xs bg-muted/50 px-2 py-0.5 rounded font-mono">HS {report.hsCode}</span>
            </div>
          )}
        </div>

        {/* Disclaimer */}
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 px-4 py-3 text-xs text-amber-400/80 mb-8">
          <strong>样本说明：</strong>本报告由 AI 自动生成，仅供展示参考。数据和分析内容可能存在偏差，请以实际调研为准。
          <Button
            variant="link"
            size="sm"
            className="h-auto p-0 ml-2 text-xs text-amber-400 underline"
            onClick={() => setLocation("/")}
          >
            生成你自己行业的专属报告 →
          </Button>
        </div>

        {/* Sections */}
        {report.sections && report.sections.length > 0 ? (
          <div className="space-y-3">
            {report.sections.map((section, index) => (
              <SectionCard
                key={section.id}
                section={section}
                accentColor={color}
                defaultOpen={index === 0}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-16 text-muted-foreground">
            <div className="text-4xl mb-3">📄</div>
            <p>报告内容正在准备中...</p>
          </div>
        )}

        {/* Bottom CTA */}
        <div className="mt-12 text-center">
          <div className="glass-card rounded-2xl border border-border/20 p-8">
            <h2 className="text-xl font-bold mb-2">为你的行业生成专属报告</h2>
            <p className="text-muted-foreground text-sm mb-5">
              输入你的行业信息，AI 将生成一份完整的 B2B 营销洞察报告
            </p>
            <Button className="gap-2" onClick={() => setLocation("/")}>
              <Sparkles className="h-4 w-4" />
              立即生成
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
