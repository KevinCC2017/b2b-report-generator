import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { PROMPT_EXECUTION_ORDER, PROMPT_META } from "../../../shared/types";
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Download,
  Loader2,
  Play,
  RefreshCw,
  AlertTriangle,
  XCircle,
  Save,
  ClipboardCheck,
  Pencil,
  Sparkles,
  FileText,
} from "lucide-react";
import { useState, useEffect } from "react";
import { useLocation, useParams } from "wouter";
import { toast } from "sonner";
import { Streamdown } from "streamdown";

const sectionStatusIcon: Record<string, React.ReactNode> = {
  pending: <Circle className="h-4 w-4 text-muted-foreground/50" />,
  generating: <Loader2 className="h-4 w-4 animate-spin status-generating" />,
  completed: <CheckCircle2 className="h-4 w-4 status-success" />,
  error: <XCircle className="h-4 w-4 status-error" />,
};

export default function ReportDetail() {
  const params = useParams<{ id: string }>();
  const reportId = parseInt(params.id || "0", 10);
  const [, setLocation] = useLocation();
  const [activeSection, setActiveSection] = useState<number | null>(null);
  const [editingSection, setEditingSection] = useState<number | null>(null);
  const [editContent, setEditContent] = useState("");

  const { data, isLoading, refetch } = trpc.report.get.useQuery(
    { reportId },
    {
      enabled: reportId > 0,
      refetchInterval: (query) => {
        const report = query.state.data?.report;
        return report?.status === "generating" ? 3000 : false;
      },
    }
  );

  const generateAll = trpc.report.generateAll.useMutation({
    onSuccess: () => {
      toast.success("开始生成报告，请耐心等待...");
      refetch();
    },
    onError: (err) => toast.error(`生成失败：${err.message}`),
  });

  const generateSection = trpc.report.generateSection.useMutation({
    onSuccess: () => {
      toast.success("章节生成完成");
      refetch();
    },
    onError: (err) => toast.error(`生成失败：${err.message}`),
  });

  const updateSection = trpc.report.updateSection.useMutation({
    onSuccess: () => {
      toast.success("内容已保存");
      setEditingSection(null);
      refetch();
    },
    onError: (err) => toast.error(`保存失败：${err.message}`),
  });

  const qualityCheck = trpc.report.qualityCheck.useMutation({
    onSuccess: (data) => {
      if (data.issues.length === 0) {
        toast.success("质量检查通过，未发现问题");
      } else {
        toast.warning(`发现 ${data.issues.length} 个问题`);
      }
      refetch();
    },
    onError: (err) => toast.error(`检查失败：${err.message}`),
  });

  useEffect(() => {
    if (data?.sections && activeSection === null) {
      const first = data.sections[0];
      if (first) setActiveSection(first.id);
    }
  }, [data?.sections, activeSection]);

  const report = data?.report;
  const sections = data?.sections || [];
  const completedCount = sections.filter((s) => s.status === "completed").length;
  const totalCount = sections.length;
  const progress = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;
  const currentSection = sections.find((s) => s.id === activeSection);
  const qualityIssues = (report?.qualityCheckResults as any[]) || [];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!report) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <p className="text-muted-foreground">报告不存在</p>
        <Button variant="outline" onClick={() => setLocation("/reports")}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          返回列表
        </Button>
      </div>
    );
  }

  const reportTypeLabel = report.reportType === "domestic" ? "国内营销" : "出海营销";

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <Button variant="ghost" size="sm" onClick={() => setLocation("/reports")} className="mb-2 -ml-3 text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4 mr-1" />
            返回列表
          </Button>
          <h1 className="text-2xl font-bold tracking-tight">
            <span className="gradient-text">{report.industryNameCn}</span>
            <span className="text-foreground">行业{reportTypeLabel}报告</span>
          </h1>
          <p className="text-sm text-muted-foreground mt-1.5">
            {report.targetRegion} · {report.companyName} · {report.industryNameEn}
            {report.hsCode ? ` · HS: ${report.hsCode}` : ""}
            <span className={`ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
              (report as any).reportMode === "quick" 
                ? "bg-amber-500/10 text-amber-400 border border-amber-500/20" 
                : "bg-primary/10 text-primary border border-primary/20"
            }`}>
              {(report as any).reportMode === "quick" ? "简版" : "完整版"}
            </span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          {completedCount > 0 && report.status !== "generating" && (
            <>
              <PdfExportButton reportId={reportId} />
              <ExportButton reportId={reportId} mode="full" label="Markdown" />
            </>
          )}
          {report.status !== "generating" && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => qualityCheck.mutate({ reportId })}
              disabled={qualityCheck.isPending || completedCount === 0}
              className="border-border/50"
            >
              {qualityCheck.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <ClipboardCheck className="h-4 w-4 mr-1" />}
              质量检查
            </Button>
          )}
          <Button
            size="sm"
            onClick={() => generateAll.mutate({ reportId })}
            disabled={generateAll.isPending || report.status === "generating"}
            className="btn-gradient border-0"
          >
            {report.status === "generating" ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-1" />
                生成中...
              </>
            ) : completedCount > 0 ? (
              <>
                <RefreshCw className="h-4 w-4 mr-1" />
                继续生成
              </>
            ) : (
              <>
                <Play className="h-4 w-4 mr-1" />
                开始生成
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Progress */}
      <div className="glass-card rounded-xl p-4">
        <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            <span className="text-sm font-medium">
              生成进度：{completedCount} / {totalCount} 章节
            </span>
          </div>
          <span className="text-sm font-mono text-primary">{Math.round(progress)}%</span>
        </div>
        <div className="h-2 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500 ease-out"
            style={{
              width: `${progress}%`,
              background: "linear-gradient(90deg, #a67623, #8c5a1e)",
            }}
          />
        </div>
        {report.status === "generating" && (
          <p className="text-xs text-muted-foreground mt-2">
            {(report as any).reportMode === "quick" 
              ? "简版模式：章节并行生成中，预计约 1 分钟完成..." 
              : "完整版模式：章节分批并行生成中，预计约 3 分钟完成..."}
          </p>
        )}
      </div>

      {/* Main content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Section list */}
        <div className="lg:col-span-4">
          <Card className="glass-card border-border/30">
            <CardHeader className="py-3 px-4">
              <CardTitle className="text-sm text-muted-foreground font-medium">章节目录</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-[calc(100vh-380px)]">
                <div className="space-y-0.5 p-2">
                  {sections.map((section) => {
                    const meta = PROMPT_META[section.promptNumber as keyof typeof PROMPT_META];
                    const isActive = section.id === activeSection;
                    return (
                      <button
                        key={section.id}
                        onClick={() => {
                          setActiveSection(section.id);
                          setEditingSection(null);
                        }}
                        className={`w-full text-left px-3 py-2.5 rounded-lg transition-all flex items-start gap-2.5 ${
                          isActive
                            ? "bg-primary/10 border border-primary/20"
                            : "hover:bg-muted/50 border border-transparent"
                        }`}
                      >
                        <div className="mt-0.5 shrink-0">
                          {sectionStatusIcon[section.status]}
                        </div>
                        <div className="min-w-0">
                          <div className={`text-sm font-medium truncate ${isActive ? "text-primary" : ""}`}>
                            {section.chapterLabel !== "初始化" && section.chapterLabel !== "执行摘要" && section.chapterLabel !== "附录"
                              ? `${section.chapterLabel} `
                              : ""}
                            {section.title}
                          </div>
                          <div className="text-xs text-muted-foreground/70 mt-0.5 truncate">
                            {meta?.description}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        {/* Content area */}
        <div className="lg:col-span-8 space-y-4">
          <Card className="glass-card border-border/30">
            {currentSection ? (
              <>
                <CardHeader className="py-3 px-4 flex-row items-center justify-between border-b border-border/30">
                  <div>
                    <CardTitle className="text-base">
                      {currentSection.chapterLabel !== "初始化" && currentSection.chapterLabel !== "执行摘要" && currentSection.chapterLabel !== "附录"
                        ? `${currentSection.chapterLabel} `
                        : ""}
                      {currentSection.title}
                    </CardTitle>
                  </div>
                  <div className="flex items-center gap-1">
                    {currentSection.status === "completed" && editingSection !== currentSection.id && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setEditingSection(currentSection.id);
                          setEditContent(currentSection.content || "");
                        }}
                        className="text-muted-foreground hover:text-foreground"
                      >
                        <Pencil className="h-3.5 w-3.5 mr-1" />
                        编辑
                      </Button>
                    )}
                    {editingSection === currentSection.id && (
                      <Button
                        size="sm"
                        onClick={() => {
                          updateSection.mutate({
                            reportId,
                            sectionId: currentSection.id,
                            content: editContent,
                          });
                        }}
                        disabled={updateSection.isPending}
                        className="btn-gradient border-0"
                      >
                        {updateSection.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : <Save className="h-3.5 w-3.5 mr-1" />}
                        保存
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        generateSection.mutate({ reportId, sectionId: currentSection.id });
                      }}
                      disabled={generateSection.isPending || report.status === "generating"}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      {generateSection.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : <RefreshCw className="h-3.5 w-3.5 mr-1" />}
                      重新生成
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="p-4">
                  {currentSection.status === "pending" && (
                    <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                      <div className="h-16 w-16 rounded-2xl bg-muted/50 flex items-center justify-center mb-4">
                        <Circle className="h-8 w-8 text-muted-foreground/40" />
                      </div>
                      <p className="text-sm mb-1">等待生成</p>
                      <p className="text-xs text-muted-foreground/60 mb-4">点击下方按钮单独生成此章节</p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => generateSection.mutate({ reportId, sectionId: currentSection.id })}
                        disabled={generateSection.isPending}
                        className="border-border/50"
                      >
                        <Sparkles className="h-3.5 w-3.5 mr-1" />
                        单独生成此章节
                      </Button>
                    </div>
                  )}
                  {currentSection.status === "generating" && (
                    <div className="flex flex-col items-center justify-center py-16">
                      <div className="h-16 w-16 rounded-2xl flex items-center justify-center mb-4 glow-sm"
                        style={{ background: "linear-gradient(135deg, rgba(166,118,35,0.2), rgba(140,90,30,0.2))" }}>
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                      </div>
                      <p className="text-sm text-foreground mb-1">AI 正在撰写中...</p>
                      <p className="text-xs text-muted-foreground/60">预计需要 30-60 秒</p>
                    </div>
                  )}
                  {currentSection.status === "error" && (
                    <div className="flex flex-col items-center justify-center py-16">
                      <div className="h-16 w-16 rounded-2xl bg-destructive/10 flex items-center justify-center mb-4">
                        <XCircle className="h-8 w-8 text-destructive" />
                      </div>
                      <p className="text-sm text-destructive mb-1">生成失败</p>
                      {currentSection.errorMessage && (
                        <p className="text-xs text-muted-foreground max-w-md text-center mb-4">{currentSection.errorMessage}</p>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => generateSection.mutate({ reportId, sectionId: currentSection.id })}
                        disabled={generateSection.isPending}
                        className="border-border/50"
                      >
                        <RefreshCw className="h-3.5 w-3.5 mr-1" />
                        重试
                      </Button>
                    </div>
                  )}
                  {currentSection.status === "completed" && (
                    <>
                      {editingSection === currentSection.id ? (
                        <Textarea
                          value={editContent}
                          onChange={(e) => setEditContent(e.target.value)}
                          className="min-h-[400px] font-mono text-sm bg-muted/30 border-border/30"
                        />
                      ) : (
                        <ScrollArea className="h-[calc(100vh-420px)]">
                          <div className="prose prose-sm prose-invert max-w-none prose-headings:text-foreground prose-p:text-foreground/85 prose-strong:text-foreground prose-a:text-primary">
                            <Streamdown>{currentSection.content || ""}</Streamdown>
                          </div>
                        </ScrollArea>
                      )}
                    </>
                  )}
                </CardContent>
              </>
            ) : (
              <CardContent className="flex items-center justify-center py-20">
                <p className="text-muted-foreground">选择一个章节查看内容</p>
              </CardContent>
            )}
          </Card>

          {/* Export section */}
          {completedCount > 0 && (
            <Card className="glass-card border-border/30">
              <CardHeader className="py-3 px-4">
                <CardTitle className="text-sm text-muted-foreground font-medium">导出报告</CardTitle>
              </CardHeader>
              <CardContent className="py-3 px-4">
                <div className="flex flex-wrap gap-2">
                  <PdfExportButton reportId={reportId} />
                  <ExportButton reportId={reportId} mode="full" label="完整版 Markdown" />
                  <ExportButton reportId={reportId} mode="brief" label="精简版 Markdown" />
                </div>
              </CardContent>
            </Card>
          )}

          {/* Quality check results */}
          {qualityIssues.length > 0 && (
            <Card className="glass-card border-border/30">
              <CardHeader className="py-3 px-4">
                <CardTitle className="text-sm flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 status-warning" />
                  质量检查结果（{qualityIssues.length} 个问题）
                </CardTitle>
              </CardHeader>
              <CardContent className="py-3 px-4">
                <div className="space-y-2">
                  {qualityIssues.map((issue: any, idx: number) => (
                    <div
                      key={idx}
                      className={`flex items-start gap-2 p-3 rounded-lg text-sm ${
                        issue.severity === "error" ? "bg-destructive/10 border border-destructive/20" : "bg-amber-500/10 border border-amber-500/20"
                      }`}
                    >
                      {issue.severity === "error" ? (
                        <XCircle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="h-4 w-4 status-warning shrink-0 mt-0.5" />
                      )}
                      <div>
                        <span className="font-medium text-foreground">[{issue.section}]</span>{" "}
                        <span className="text-foreground/80">{issue.description}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function ExportButton({ reportId, mode, label }: { reportId: number; mode: "full" | "brief"; label: string }) {
  const { data, isLoading, refetch } = trpc.report.exportMarkdown.useQuery(
    { reportId, mode },
    { enabled: false }
  );

  const handleExport = async () => {
    const result = await refetch();
    if (result.data) {
      const blob = new Blob([result.data.markdown], { type: "text/markdown;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = result.data.filename;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("导出成功");
    }
  };

  return (
    <Button variant="outline" size="sm" onClick={handleExport} disabled={isLoading} className="border-border/50">
      {isLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : <Download className="h-3.5 w-3.5 mr-1" />}
      {label}
    </Button>
  );
}

function PdfExportButton({ reportId }: { reportId: number }) {
  const [isExporting, setIsExporting] = useState(false);

  const { refetch } = trpc.report.exportPdfHtml.useQuery(
    { reportId },
    { enabled: false }
  );

  const handleExportPdf = async () => {
    setIsExporting(true);
    try {
      const result = await refetch();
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
    } catch (err: any) {
      toast.error(`导出失败：${err.message || "未知错误"}`);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Button
      size="sm"
      onClick={handleExportPdf}
      disabled={isExporting}
      className="btn-gradient border-0"
    >
      {isExporting ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : <FileText className="h-3.5 w-3.5 mr-1" />}
      导出 PDF
    </Button>
  );
}
