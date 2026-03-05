import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
import { Copy, FileText, Loader2, Plus, Trash2 } from "lucide-react";
import { useLocation } from "wouter";
import { toast } from "sonner";

const statusMap: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  draft: { label: "草稿", variant: "secondary" },
  generating: { label: "生成中", variant: "default" },
  completed: { label: "已完成", variant: "outline" },
  error: { label: "有错误", variant: "destructive" },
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
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!reports || reports.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <div className="h-16 w-16 rounded-2xl bg-muted flex items-center justify-center">
          <FileText className="h-8 w-8 text-muted-foreground" />
        </div>
        <h2 className="text-lg font-medium">暂无报告</h2>
        <p className="text-muted-foreground text-sm">创建你的第一份行业报告</p>
        <Button onClick={() => setLocation("/")}>
          <Plus className="h-4 w-4 mr-2" />
          新建报告
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">历史报告</h1>
          <p className="text-muted-foreground mt-1">共 {reports.length} 份报告</p>
        </div>
        <Button onClick={() => setLocation("/")}>
          <Plus className="h-4 w-4 mr-2" />
          新建报告
        </Button>
      </div>

      <div className="space-y-3">
        {reports.map((report) => {
          const status = statusMap[report.status] || statusMap.draft;
          return (
            <Card
              key={report.id}
              className="hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => setLocation(`/report/${report.id}`)}
            >
              <CardContent className="flex items-center justify-between py-4">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <FileText className="h-5 w-5 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium truncate">
                        {report.industryNameCn}
                      </h3>
                      <Badge variant={status.variant} className="shrink-0">
                        {status.label}
                      </Badge>
                      <Badge variant="outline" className="shrink-0">
                        {report.reportType === "domestic" ? "国内" : "出海"}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground truncate mt-0.5">
                      {report.targetRegion} · {report.companyName} · {new Date(report.createdAt).toLocaleDateString("zh-CN")}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <Button
                    variant="ghost"
                    size="icon"
                    title="复制变量创建新报告"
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
                    <Copy className="h-4 w-4" />
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>确认删除</AlertDialogTitle>
                        <AlertDialogDescription>
                          确定要删除「{report.industryNameCn}」报告吗？此操作不可撤销。
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>取消</AlertDialogCancel>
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
