import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { trpc } from "@/lib/trpc";
import { getLoginUrl } from "@/const";
import { PROMPT_EXECUTION_ORDER, PROMPT_META } from "@shared/types";
import { Streamdown } from "streamdown";
import {
  Loader2, CheckCircle2, XCircle, Clock, FileText, LogIn,
  Sparkles, ChevronDown, ChevronRight, Download, ArrowLeft,
} from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";

export default function GuestReportDetail({ params }: { params: { id: string } }) {
  const reportId = parseInt(params.id, 10);
  const [, setLocation] = useLocation();
  const [expandedSections, setExpandedSections] = useState<Set<number>>(new Set());
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const { data, isLoading, error } = trpc.guest.get.useQuery(
    { reportId },
    { refetchInterval: (query: any) => {
      const status = query.state.data?.report?.status;
      return status === "generating" || status === "draft" ? 3000 : false;
    }}
  );

  const exportMd = trpc.guest.exportMarkdown.useQuery(
    { reportId, mode: "full" },
    { enabled: false }
  );

  const exportPdfHtml = trpc.guest.exportPdfHtml.useQuery(
    { reportId },
    { enabled: false }
  );

  const toggleSection = (id: number) => {
    setExpandedSections(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleExport = async () => {
    try {
      const result = await exportMd.refetch();
      if (result.data) {
        const blob = new Blob([result.data.markdown], { type: "text/markdown;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = result.data.filename;
        a.click();
        URL.revokeObjectURL(url);
        toast.success("报告已导出");
      }
    } catch {
      toast.error("导出失败");
    }
  };

  const handleExportPdf = async () => {
    setIsExportingPdf(true);
    try {
      const result = await exportPdfHtml.refetch();
      if (result.data) {
        const printWindow = window.open("", "_blank");
        if (printWindow) {
          printWindow.document.write(result.data.html);
          printWindow.document.close();
          toast.success("PDF 预览已打开，请使用浏览器打印功能保存为 PDF");
        } else {
          toast.error("无法打开新窗口，请检查浏览器弹窗设置");
        }
      }
    } catch {
      toast.error("导出失败");
    } finally {
      setIsExportingPdf(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="glass-card border-border/30 max-w-md">
          <CardContent className="p-8 text-center">
            <XCircle className="h-10 w-10 text-destructive mx-auto mb-4" />
            <h2 className="text-lg font-semibold mb-2">报告不存在</h2>
            <p className="text-sm text-muted-foreground mb-6">{error?.message || "未找到该报告"}</p>
            <Button onClick={() => setLocation("/")} variant="outline">返回首页</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { report, sections } = data;
  const completedCount = sections.filter((s: any) => s.status === "completed").length;
  const totalCount = sections.length;
  const progress = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const isQuickMode = (report as any).reportMode === "quick";
  const isGenerating = report.status === "generating";
  const isCompleted = report.status === "completed";
  const reportTypeLabel = report.reportType === "domestic" ? "国内营销" : "出海营销";

  const statusIcon = (status: string) => {
    switch (status) {
      case "completed": return <CheckCircle2 className="h-4 w-4 text-green-500" />;
      case "generating": return <Loader2 className="h-4 w-4 animate-spin text-primary" />;
      case "error": return <XCircle className="h-4 w-4 text-destructive" />;
      default: return <Clock className="h-4 w-4 text-muted-foreground/40" />;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Top nav */}
      <nav className="border-b border-border/30 bg-background/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => setLocation("/")} className="text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-4 w-4 mr-1" />
              首页
            </Button>
            <div className="h-4 w-px bg-border/30" />
            <span className="text-sm font-medium gradient-text">{report.industryNameCn} · {reportTypeLabel}</span>
            <span className={`ml-1 inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-medium ${
              isQuickMode 
                ? "bg-amber-500/10 text-amber-400 border border-amber-500/20" 
                : "bg-primary/10 text-primary border border-primary/20"
            }`}>
              {isQuickMode ? "简版" : "完整版"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {isCompleted && (
              <>
                <Button
                  size="sm"
                  onClick={handleExportPdf}
                  disabled={isExportingPdf}
                  className="btn-gradient border-0"
                >
                  {isExportingPdf ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" /> : <FileText className="h-3.5 w-3.5 mr-1.5" />}
                  导出 PDF
                </Button>
                <Button variant="outline" size="sm" onClick={handleExport}
                  className="border-border/30 text-muted-foreground hover:text-foreground">
                  <Download className="h-3.5 w-3.5 mr-1.5" />
                  导出 Markdown
                </Button>
              </>
            )}
            <Button
              size="sm"
              onClick={() => window.location.href = getLoginUrl()}
              className="btn-gradient border-0"
            >
              <LogIn className="h-3.5 w-3.5 mr-1.5" />
              登录保存报告
            </Button>
          </div>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        {/* Progress card */}
        <Card className="glass-card border-border/30">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                {isGenerating ? (
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                ) : isCompleted ? (
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                ) : (
                  <FileText className="h-4 w-4 text-muted-foreground" />
                )}
                <span className="text-sm font-medium">
                  {isGenerating ? "正在生成中..." : isCompleted ? "报告生成完成" : "报告状态"}
                </span>
              </div>
              <span className="text-xs text-muted-foreground">{completedCount} / {totalCount} 章节</span>
            </div>
            <Progress value={progress} className="h-2" />
            {isGenerating && (
              <p className="text-xs text-muted-foreground/60 mt-2">
                {isQuickMode 
                  ? "简版模式：章节并行生成中，预计约 1 分钟完成 · 请勿关闭页面" 
                  : `完整版模式：预计剩余 ${Math.max(1, Math.round((totalCount - completedCount) * 0.3))} 分钟 · 请勿关闭页面`}
              </p>
            )}
          </CardContent>
        </Card>

        {/* CTA for login */}
        {isCompleted && (
          <Card className="border-primary/20 bg-primary/5">
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">想要编辑报告、重新生成章节或无限使用？</p>
                <p className="text-xs text-muted-foreground mt-1">登录后配置自己的 Gemini API Key，即可无限生成报告</p>
              </div>
              <Button
                onClick={() => window.location.href = getLoginUrl()}
                className="btn-gradient border-0 shrink-0"
              >
                <LogIn className="h-4 w-4 mr-1.5" />
                立即登录
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Sections list */}
        <div className="space-y-2">
          {sections.map((section: any) => {
            const meta = PROMPT_META[section.promptNumber];
            const isExpanded = expandedSections.has(section.id);
            const hasContent = section.status === "completed" && section.content;

            return (
              <Card key={section.id} className="glass-card border-border/20 overflow-hidden">
                <button
                  onClick={() => hasContent && toggleSection(section.id)}
                  className="w-full p-4 flex items-center gap-3 text-left hover:bg-muted/10 transition-colors"
                  disabled={!hasContent}
                >
                  {statusIcon(section.status)}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-primary/70 font-mono">{meta?.chapterLabel}</span>
                      <span className="text-sm font-medium truncate">{meta?.title || section.title}</span>
                    </div>
                  </div>
                  {hasContent && (
                    isExpanded
                      ? <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
                      : <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                  )}
                  {section.status === "error" && (
                    <span className="text-xs text-destructive">生成失败</span>
                  )}
                </button>
                {isExpanded && hasContent && (
                  <div className="px-4 pb-4 border-t border-border/10">
                    <div className="prose prose-sm prose-invert max-w-none mt-3 text-sm leading-relaxed text-muted-foreground">
                      <Streamdown>{section.content!}</Streamdown>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
