import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";
import { Streamdown } from "streamdown";

const sectionStatusIcon: Record<string, React.ReactNode> = {
  pending: <Circle className="h-4 w-4 text-muted-foreground" />,
  generating: <Loader2 className="h-4 w-4 animate-spin text-primary" />,
  completed: <CheckCircle2 className="h-4 w-4 text-green-600" />,
  error: <XCircle className="h-4 w-4 text-destructive" />,
};

interface ReportDetailProps {
  reportId: number;
}

export default function ReportDetail({ reportId }: ReportDetailProps) {
  const [, setLocation] = useLocation();
  const [activeSection, setActiveSection] = useState<number | null>(null);
  const [editingSection, setEditingSection] = useState<number | null>(null);
  const [editContent, setEditContent] = useState("");
  const [showQualityDialog, setShowQualityDialog] = useState(false);
  const [expandedSections, setExpandedSections] = useState<Set<number>>(new Set());

  const { data, isLoading, refetch } = trpc.report.get.useQuery(
    { reportId },
    { refetchInterval: (query) => {
      const report = query.state.data?.report;
      return report?.status === "generating" ? 3000 : false;
    }}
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
      setShowQualityDialog(true);
      refetch();
    },
    onError: (err) => toast.error(`检查失败：${err.message}`),
  });

  // Auto-select first section
  useEffect(() => {
    if (data?.sections && activeSection === null) {
      const first = data.sections[0];
      if (first) setActiveSection(first.id);
    }
  }, [data?.sections, activeSection]);

  const report = data?.report;
  const sections = data?.sections || [];

  const completedCount = sections.filter(s => s.status === "completed").length;
  const totalCount = sections.length;
  const progress = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

  const currentSection = sections.find(s => s.id === activeSection);
  const qualityIssues = (report?.qualityCheckResults as any[]) || [];

  const toggleSectionExpand = useCallback((sectionId: number) => {
    setExpandedSections(prev => {
      const next = new Set(prev);
      if (next.has(sectionId)) {
        next.delete(sectionId);
      } else {
        next.add(sectionId);
      }
      return next;
    });
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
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
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <Button variant="ghost" size="sm" onClick={() => setLocation("/reports")} className="mb-2 -ml-2">
            <ArrowLeft className="h-4 w-4 mr-1" />
            返回列表
          </Button>
          <h1 className="text-xl font-bold tracking-tight">
            {report.industryNameCn}行业{reportTypeLabel}报告
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {report.targetRegion} · {report.companyName} · {report.industryNameEn}
            {report.hsCode ? ` · HS: ${report.hsCode}` : ""}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {report.status !== "generating" && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => qualityCheck.mutate({ reportId })}
              disabled={qualityCheck.isPending || completedCount === 0}
            >
              {qualityCheck.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <ClipboardCheck className="h-4 w-4 mr-1" />}
              质量检查
            </Button>
          )}
          <Button
            size="sm"
            onClick={() => generateAll.mutate({ reportId })}
            disabled={generateAll.isPending || report.status === "generating"}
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
      <Card className="mb-6">
        <CardContent className="py-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">
              生成进度：{completedCount} / {totalCount} 章节
            </span>
            <span className="text-sm text-muted-foreground">{Math.round(progress)}%</span>
          </div>
          <Progress value={progress} className="h-2" />
          {report.status === "generating" && (
            <p className="text-xs text-muted-foreground mt-2">
              正在生成中，每个章节约需30-60秒，请耐心等待...
            </p>
          )}
        </CardContent>
      </Card>

      {/* Main content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Section list */}
        <div className="lg:col-span-4">
          <Card>
            <CardHeader className="py-3 px-4">
              <CardTitle className="text-sm">章节目录</CardTitle>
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
                        className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors flex items-start gap-2.5 ${
                          isActive
                            ? "bg-primary/10 text-primary"
                            : "hover:bg-muted"
                        }`}
                      >
                        <div className="mt-0.5 shrink-0">
                          {sectionStatusIcon[section.status]}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-medium truncate">
                            {section.chapterLabel !== "初始化" && section.chapterLabel !== "执行摘要" && section.chapterLabel !== "附录"
                              ? `${section.chapterLabel} `
                              : ""}
                            {section.title}
                          </div>
                          <div className="text-xs text-muted-foreground mt-0.5 truncate">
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
        <div className="lg:col-span-8">
          <Card>
            {currentSection ? (
              <>
                <CardHeader className="py-3 px-4 flex-row items-center justify-between">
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
                      >
                        <Pencil className="h-3.5 w-3.5 mr-1" />
                        编辑
                      </Button>
                    )}
                    {editingSection === currentSection.id && (
                      <Button
                        variant="default"
                        size="sm"
                        onClick={() => {
                          updateSection.mutate({
                            reportId,
                            sectionId: currentSection.id,
                            content: editContent,
                          });
                        }}
                        disabled={updateSection.isPending}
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
                    >
                      {generateSection.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : <RefreshCw className="h-3.5 w-3.5 mr-1" />}
                      重新生成
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="p-4">
                  {currentSection.status === "pending" && (
                    <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                      <Circle className="h-8 w-8 mb-3" />
                      <p>等待生成</p>
                      <Button
                        variant="outline"
                        size="sm"
                        className="mt-3"
                        onClick={() => generateSection.mutate({ reportId, sectionId: currentSection.id })}
                        disabled={generateSection.isPending}
                      >
                        单独生成此章节
                      </Button>
                    </div>
                  )}
                  {currentSection.status === "generating" && (
                    <div className="flex flex-col items-center justify-center py-12">
                      <Loader2 className="h-8 w-8 animate-spin text-primary mb-3" />
                      <p className="text-muted-foreground">正在生成中...</p>
                    </div>
                  )}
                  {currentSection.status === "error" && (
                    <div className="flex flex-col items-center justify-center py-12 text-destructive">
                      <XCircle className="h-8 w-8 mb-3" />
                      <p>生成失败</p>
                      {currentSection.errorMessage && (
                        <p className="text-sm text-muted-foreground mt-1">{currentSection.errorMessage}</p>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        className="mt-3"
                        onClick={() => generateSection.mutate({ reportId, sectionId: currentSection.id })}
                        disabled={generateSection.isPending}
                      >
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
                          className="min-h-[400px] font-mono text-sm"
                        />
                      ) : (
                        <ScrollArea className="h-[calc(100vh-420px)]">
                          <div className="prose prose-sm max-w-none">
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
            <Card className="mt-4">
              <CardHeader className="py-3 px-4">
                <CardTitle className="text-sm">导出报告</CardTitle>
              </CardHeader>
              <CardContent className="py-3 px-4">
                <div className="flex gap-2">
                  <ExportButton reportId={reportId} mode="full" label="完整版 Markdown" />
                  <ExportButton reportId={reportId} mode="brief" label="精简版 Markdown" />
                </div>
              </CardContent>
            </Card>
          )}

          {/* Quality check results */}
          {qualityIssues.length > 0 && (
            <Card className="mt-4">
              <CardHeader className="py-3 px-4">
                <CardTitle className="text-sm flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                  质量检查结果（{qualityIssues.length} 个问题）
                </CardTitle>
              </CardHeader>
              <CardContent className="py-3 px-4">
                <div className="space-y-2">
                  {qualityIssues.map((issue: any, idx: number) => (
                    <div
                      key={idx}
                      className={`flex items-start gap-2 p-2 rounded text-sm ${
                        issue.severity === "error" ? "bg-destructive/10" : "bg-amber-50"
                      }`}
                    >
                      {issue.severity === "error" ? (
                        <XCircle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <span className="font-medium">[{issue.section}]</span>{" "}
                        {issue.description}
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
    <Button variant="outline" size="sm" onClick={handleExport} disabled={isLoading}>
      {isLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : <Download className="h-3.5 w-3.5 mr-1" />}
      {label}
    </Button>
  );
}
