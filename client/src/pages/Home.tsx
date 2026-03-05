import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { FileText, Loader2, Sparkles } from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";

export default function Home() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [form, setForm] = useState({
    industryNameCn: "",
    industryNameEn: "",
    hsCode: "",
    reportType: "" as "domestic" | "overseas" | "",
    targetRegion: "",
    companyName: "",
  });

  const createReport = trpc.report.create.useMutation({
    onSuccess: (data) => {
      toast.success("报告创建成功");
      setLocation(`/report/${data.reportId}`);
    },
    onError: (err) => {
      toast.error(`创建失败：${err.message}`);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.reportType) {
      toast.error("请选择报告类型");
      return;
    }
    if (form.reportType === "overseas" && !form.hsCode) {
      toast.error("出海营销报告需要填写HS编码");
      return;
    }
    createReport.mutate({
      industryNameCn: form.industryNameCn,
      industryNameEn: form.industryNameEn,
      hsCode: form.hsCode || undefined,
      reportType: form.reportType as "domestic" | "overseas",
      targetRegion: form.targetRegion,
      companyName: form.companyName,
    });
  };

  const presets = [
    {
      label: "工业阀门（出海）",
      data: { industryNameCn: "工业阀门", industryNameEn: "Industrial Valves", hsCode: "8481", reportType: "overseas" as const, targetRegion: "东南亚、中东、欧洲", companyName: "" },
    },
    {
      label: "LED照明（出海）",
      data: { industryNameCn: "LED照明", industryNameEn: "LED Lighting", hsCode: "9405", reportType: "overseas" as const, targetRegion: "北美、欧洲、东南亚", companyName: "" },
    },
    {
      label: "数控机床（国内）",
      data: { industryNameCn: "数控机床", industryNameEn: "CNC Machine Tools", hsCode: "", reportType: "domestic" as const, targetRegion: "广东、江苏、浙江、山东", companyName: "" },
    },
  ];

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <FileText className="h-6 w-6 text-primary" />
          新建行业报告
        </h1>
        <p className="text-muted-foreground mt-1">
          填写以下变量信息，系统将自动生成完整的行业线上营销机会洞察报告
        </p>
      </div>

      {/* Quick presets */}
      <div className="mb-6">
        <p className="text-sm text-muted-foreground mb-2">快速填充模板：</p>
        <div className="flex flex-wrap gap-2">
          {presets.map((preset) => (
            <Button
              key={preset.label}
              variant="outline"
              size="sm"
              onClick={() => setForm({ ...form, ...preset.data, companyName: form.companyName })}
            >
              {preset.label}
            </Button>
          ))}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>报告变量配置</CardTitle>
          <CardDescription>
            这些变量将贯穿整份报告的17个章节，确保内容一致性
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Industry Name */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="industryNameCn">行业名称（中文）<span className="text-destructive">*</span></Label>
                <Input
                  id="industryNameCn"
                  placeholder="如：工业阀门"
                  value={form.industryNameCn}
                  onChange={(e) => setForm({ ...form, industryNameCn: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="industryNameEn">行业名称（英文）<span className="text-destructive">*</span></Label>
                <Input
                  id="industryNameEn"
                  placeholder="如：Industrial Valves"
                  value={form.industryNameEn}
                  onChange={(e) => setForm({ ...form, industryNameEn: e.target.value })}
                  required
                />
              </div>
            </div>

            {/* Report Type */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>报告类型 <span className="text-destructive">*</span></Label>
                <Select
                  value={form.reportType}
                  onValueChange={(val) => setForm({ ...form, reportType: val as "domestic" | "overseas" })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="选择报告类型" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="domestic">国内营销</SelectItem>
                    <SelectItem value="overseas">出海营销</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="hsCode">
                  HS编码
                  {form.reportType === "overseas" && <span className="text-destructive">*</span>}
                  {form.reportType !== "overseas" && <span className="text-muted-foreground text-xs ml-1">（出海必填）</span>}
                </Label>
                <Input
                  id="hsCode"
                  placeholder="如：8481"
                  value={form.hsCode}
                  onChange={(e) => setForm({ ...form, hsCode: e.target.value })}
                />
              </div>
            </div>

            {/* Target Region */}
            <div className="space-y-2">
              <Label htmlFor="targetRegion">目标区域 <span className="text-destructive">*</span></Label>
              <Textarea
                id="targetRegion"
                placeholder={form.reportType === "domestic"
                  ? "如：广东、江苏、浙江、山东（国内具体到省）"
                  : "如：东南亚、中东、欧洲（国外具体到国家或区域）"}
                value={form.targetRegion}
                onChange={(e) => setForm({ ...form, targetRegion: e.target.value })}
                required
                rows={2}
              />
              <p className="text-xs text-muted-foreground">
                {form.reportType === "domestic"
                  ? "国内营销：建议具体到省份或重点城市"
                  : "出海营销：建议具体到国家或区域"}
              </p>
            </div>

            {/* Company Name */}
            <div className="space-y-2">
              <Label htmlFor="companyName">报告出品方（公司简称）<span className="text-destructive">*</span></Label>
              <Input
                id="companyName"
                placeholder="如：XX科技"
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                required
              />
            </div>

            {/* Submit */}
            <div className="flex justify-end pt-4 border-t">
              <Button
                type="submit"
                size="lg"
                disabled={createReport.isPending}
                className="min-w-[160px]"
              >
                {createReport.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    创建中...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 mr-2" />
                    创建报告
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
