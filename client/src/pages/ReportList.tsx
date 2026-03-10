import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Copy, FileText, Loader2, Plus, Trash2, Globe, MapPin, CheckCircle2, AlertCircle, Sparkles } from "lucide-react";
import { useLocation } from "wouter";
import { toast } from "sonner";

const statusConfig: Record<string, { label: string; icon: React.ReactNode; className: string }> = {
  draft: { label: "草稿", icon: <FileText className="h-3 w-3" />, className: "bg-muted/50 text-muted-foreground border-border/30" },
  generating: { label: "生成中", icon: <Loader2 className="h-3 w-3 animate-spin" />, className: "bg-primary/10 text-primary border-primary/20" },
  completed: { label: "已完成", icon: <CheckCircle2 className="h-3 w-3" />, className: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" },
  error: { label: "有错误", icon: <AlertCircle className="h-3 w-3" />, className: "bg-destructive/10 text-destructive border-destructive/20" },
};

export default function ReportList() {
  const [, setLocation] = useLocation();
  const { data: reports, isLoading, refetch } = trpc.report.list.useQuery();
  const deleteReport = trpc.report.delete.useMutation({
    onSuccess: () => {
      toast.success("报告已删除");
      refetch();
    },
    onError: (err) => {
      toast.error(`删除失败：${err.message}`);
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!reports || reports.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-5">
        <div className="h-20 w-20 rounded-2xl flex items-center justify-center"
          style={{ background: "linear-gradient(135deg, rgba(166,118,35,0.15), rgba(140,90,30,0.15))" }}>
          <FileText className="h-10 w-10 text-primary/60" />
        </div>
        <div className="text-center">
          <h2 className="text-lg font-semibold">暂无报告</h2>
          <p className="text-muted-foreground text-sm mt-1">创建你的第一份行业报告</p>
        </div>
        <Button onClick={() => setLocation("/")} className="btn-gradient border-0">
          <Plus className="h-4 w-4 mr-2" />
          新建报告
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            <span className="gradient-text">历史报告</span>
          </h1>
          <p className="text-sm text-muted-foreground mt-1">共 {reports.length} 份报告</p>
        </div>
        <Button onClick={() => setLocation("/")} className="btn-gradient border-0">
          <Plus className="h-4 w-4 mr-2" />
          新建报告
        </Button>
      </div>

      <div className="space-y-3">
        {reports.map((report) => {
          const status = statusConfig[report.status] || statusConfig.draft;
          return (
            <Card
              key={report.id}
              className="glass-card border-border/30 hover:border-primary/30 transition-all cursor-pointer group"
              onClick={() => setLocation(`/report/${report.id}`)}
            >
              <CardContent className="flex items-center justify-between py-4">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="h-11 w-11 rounded-xl flex items-center justify-center shrink-0 transition-all group-hover:glow-sm"
                    style={{ background: "linear-gradient(135deg, rgba(166,118,35,0.15), rgba(140,90,30,0.15))" }}>
                    {report.reportType === "overseas" ? (
                      <Globe className="h-5 w-5 text-primary" />
                    ) : (
                      <MapPin className="h-5 w-5 text-primary" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h3 className="font-semibold truncate group-hover:text-primary transition-colors">
                        {report.industryNameCn}
                      </h3>
                      <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border ${status.className}`}>
                        {status.icon}
                        {status.label}
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded-full border border-border/30 text-muted-foreground bg-muted/30">
                        {report.reportType === "domestic" ? "国内" : "出海"}
                      </span>
                      <span className={`text-xs px-2 py-0.5 rounded-full border ${
                        (report as any).reportMode === "quick"
                          ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                          : "bg-primary/10 text-primary border-primary/20"
                      }`}>
                        {(report as any).reportMode === "quick" ? "简版 6章" : "完整版 17章"}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground truncate mt-1">
                      {report.targetRegion} · {report.companyName} · {new Date(report.createdAt).toLocaleDateString("zh-CN")}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
                  <Button
                    variant="ghost"
                    size="icon"
                    title="复制变量创建新报告"
                    className="h-8 w-8 text-muted-foreground hover:text-primary"
                    onClick={() => {
                      const params = new URLSearchParams({
                        cn: report.industryNameCn,
                        en: report.industryNameEn,
                        hs: report.hsCode || "",
                        type: report.reportType,
                        region: report.targetRegion,
                        company: report.companyName,
                      });
                      setLocation(`/?${params.toString()}`);
                      toast.info("已复制报告变量，请修改后创建");
                    }}
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive">
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent className="glass-card border-border/30">
                      <AlertDialogHeader>
                        <AlertDialogTitle>确认删除</AlertDialogTitle>
                        <AlertDialogDescription>
                          确定要删除「{report.industryNameCn}」报告吗？此操作不可撤销。
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel className="border-border/30">取消</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => deleteReport.mutate({ reportId: report.id })}
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                          删除
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
