import { trpc } from "@/lib/trpc";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, ArrowRight, BarChart3, Globe, MapPin, Sparkles, ExternalLink } from "lucide-react";
import { useLocation } from "wouter";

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

export default function Showcase() {
  const [, setLocation] = useLocation();
  const { data: reports, isLoading } = trpc.showcase.list.useQuery();

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border/20 bg-background/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              className="gap-2 text-muted-foreground"
              onClick={() => setLocation("/")}
            >
              <ArrowLeft className="h-4 w-4" />
              返回首页
            </Button>
            <div className="h-4 w-px bg-border/40" />
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              <span className="font-semibold text-sm">报告样本展示</span>
            </div>
          </div>
          <Button
            size="sm"
            className="gap-2"
            onClick={() => setLocation("/")}
          >
            <BarChart3 className="h-4 w-4" />
            生成我的报告
          </Button>
        </div>
      </div>

      {/* Hero */}
      <div className="max-w-6xl mx-auto px-4 py-16 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium text-primary mb-6">
          <Sparkles className="h-3 w-3" />
          AI 生成 · 真实样本
        </div>
        <h1 className="text-4xl md:text-5xl font-bold mb-4">
          看看 AI 能生成<br />
          <span className="gradient-text">什么样的报告</span>
        </h1>
        <p className="text-muted-foreground text-lg max-w-2xl mx-auto mb-8">
          以下是由 AI 自动生成的 B2B 行业营销报告样本，涵盖出海营销和国内营销两种场景。
          每份报告包含市场分析、竞争格局、营销策略等核心内容。
        </p>
      </div>

      {/* Reports Grid */}
      <div className="max-w-6xl mx-auto px-4 pb-24">
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map(i => (
              <Card key={i} className="border-border/20">
                <CardHeader>
                  <Skeleton className="h-6 w-32 mb-2" />
                  <Skeleton className="h-4 w-48" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-20 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : !reports || reports.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-6xl mb-4">📊</div>
            <h3 className="text-xl font-semibold mb-2">样本正在准备中</h3>
            <p className="text-muted-foreground text-sm mb-6">
              我们正在生成高质量的行业报告样本，请稍后再来查看
            </p>
            <Button onClick={() => setLocation("/")}>
              先去生成我的报告
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {reports.map(report => {
              const icon = INDUSTRY_ICONS[report.industryNameCn] || "📊";
              const typeLabel = REPORT_TYPE_LABELS[report.reportType] || report.reportType;
              const color = report.accentColor || "#c9993a";

              return (
                <Card
                  key={report.id}
                  className="group border-border/20 hover:border-primary/20 transition-all cursor-pointer overflow-hidden"
                  onClick={() => setLocation(`/showcase/${report.id}`)}
                >
                  {/* Color accent bar */}
                  <div
                    className="h-1 w-full"
                    style={{ background: `linear-gradient(90deg, ${color}, ${color}88)` }}
                  />
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className="h-12 w-12 rounded-xl flex items-center justify-center text-2xl shrink-0"
                          style={{ background: `${color}15`, border: `1px solid ${color}30` }}
                        >
                          {icon}
                        </div>
                        <div>
                          <CardTitle className="text-lg group-hover:text-primary transition-colors">
                            {report.industryNameCn}
                          </CardTitle>
                          <CardDescription className="text-xs mt-0.5">
                            {report.industryNameEn}
                            {report.hsCode && ` · HS ${report.hsCode}`}
                          </CardDescription>
                        </div>
                      </div>
                      <Badge
                        variant="outline"
                        className="shrink-0 text-xs"
                        style={{ borderColor: `${color}40`, color }}
                      >
                        {typeLabel}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="space-y-2 mb-4">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span className="truncate">{report.targetRegion}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Globe className="h-3 w-3 shrink-0" />
                        <span>出品方：{report.companyName}</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex gap-1.5">
                        {["市场分析", "营销策略", "行动路线图"].map(tag => (
                          <span
                            key={tag}
                            className="text-xs px-2 py-0.5 rounded-full bg-muted/50 text-muted-foreground"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="gap-1.5 text-xs h-7 group-hover:text-primary transition-colors"
                      >
                        查看报告
                        <ArrowRight className="h-3 w-3" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {/* CTA */}
        {reports && reports.length > 0 && (
          <div className="mt-16 text-center">
            <div className="glass-card rounded-2xl border border-border/20 p-10 max-w-2xl mx-auto">
              <h2 className="text-2xl font-bold mb-3">为你的行业生成专属报告</h2>
              <p className="text-muted-foreground text-sm mb-6">
                输入你的行业信息，AI 将在几分钟内生成一份完整的 B2B 营销洞察报告
              </p>
              <Button size="lg" className="gap-2" onClick={() => setLocation("/")}>
                <Sparkles className="h-4 w-4" />
                立即生成报告
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
