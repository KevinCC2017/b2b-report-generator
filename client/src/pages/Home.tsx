import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { Loader2, Sparkles, Zap, Globe, MapPin } from "lucide-react";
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
      icon: <Globe className="h-3.5 w-3.5" />,
      data: { industryNameCn: "工业阀门", industryNameEn: "Industrial Valves", hsCode: "8481", reportType: "overseas" as const, targetRegion: "东南亚、中东、欧洲", companyName: "" },
    },
    {
      label: "LED照明（出海）",
      icon: <Globe className="h-3.5 w-3.5" />,
      data: { industryNameCn: "LED照明", industryNameEn: "LED Lighting", hsCode: "9405", reportType: "overseas" as const, targetRegion: "北美、欧洲、东南亚", companyName: "" },
    },
    {
      label: "数控机床（国内）",
      icon: <MapPin className="h-3.5 w-3.5" />,
      data: { industryNameCn: "数控机床", industryNameEn: "CNC Machine Tools", hsCode: "", reportType: "domestic" as const, targetRegion: "广东、江苏、浙江、山东", companyName: "" },
    },
  ];

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg flex items-center justify-center"
            style={{ background: "linear-gradient(135deg, oklch(0.62 0.14 65), oklch(0.55 0.15 50))" }}>
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <span className="gradient-text">新建行业报告</span>
        </h1>
        <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
          填写以下变量信息，系统将自动生成完整的行业线上营销机会洞察报告（共 17 个章节）
        </p>
      </div>

      {/* Quick presets */}
      <div className="glass-card rounded-xl p-4">
        <div className="flex items-center gap-2 mb-3">
          <Zap className="h-4 w-4 text-primary" />
          <span className="text-sm font-medium">快速填充模板</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {presets.map((preset) => (
            <Button
              key={preset.label}
              variant="outline"
              size="sm"
              onClick={() => setForm({ ...form, ...preset.data, companyName: form.companyName })}
              className="border-border/30 bg-muted/20 hover:bg-primary/10 hover:border-primary/30 hover:text-primary transition-all"
            >
              {preset.icon}
              <span className="ml-1">{preset.label}</span>
            </Button>
          ))}
        </div>
      </div>

      {/* Form Card */}
      <Card className="glass-card border-border/30">
        <CardHeader className="border-b border-border/20 pb-4">
          <CardTitle className="text-lg">报告变量配置</CardTitle>
          <CardDescription className="text-xs">
            这些变量将贯穿整份报告的 17 个章节，确保内容一致性
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Industry Name */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="industryNameCn" className="text-sm text-muted-foreground">
                  行业名称（中文）<span className="text-primary">*</span>
                </Label>
                <Input
                  id="industryNameCn"
                  placeholder="如：工业阀门"
                  value={form.industryNameCn}
                  onChange={(e) => setForm({ ...form, industryNameCn: e.target.value })}
                  required
                  className="bg-muted/30 border-border/30 focus:border-primary/50"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="industryNameEn" className="text-sm text-muted-foreground">
                  行业名称（英文）<span className="text-primary">*</span>
                </Label>
                <Input
                  id="industryNameEn"
                  placeholder="如：Industrial Valves"
                  value={form.industryNameEn}
                  onChange={(e) => setForm({ ...form, industryNameEn: e.target.value })}
                  required
                  className="bg-muted/30 border-border/30 focus:border-primary/50"
                />
              </div>
            </div>

            {/* Report Type */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">
                  报告类型 <span className="text-primary">*</span>
                </Label>
                <Select
                  value={form.reportType}
                  onValueChange={(val) => setForm({ ...form, reportType: val as "domestic" | "overseas" })}
                >
                  <SelectTrigger className="bg-muted/30 border-border/30">
                    <SelectValue placeholder="选择报告类型" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="domestic">
                      <span className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5" />
                        国内营销
                      </span>
                    </SelectItem>
                    <SelectItem value="overseas">
                      <span className="flex items-center gap-2">
                        <Globe className="h-3.5 w-3.5" />
                        出海营销
                      </span>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="hsCode" className="text-sm text-muted-foreground">
                  HS编码
                  {form.reportType === "overseas" && <span className="text-primary">*</span>}
                  {form.reportType !== "overseas" && <span className="text-muted-foreground/50 text-xs ml-1">（出海必填）</span>}
                </Label>
                <Input
                  id="hsCode"
                  placeholder="如：8481"
                  value={form.hsCode}
                  onChange={(e) => setForm({ ...form, hsCode: e.target.value })}
                  className="bg-muted/30 border-border/30 focus:border-primary/50"
                />
              </div>
            </div>

            {/* Target Region */}
            <div className="space-y-2">
              <Label htmlFor="targetRegion" className="text-sm text-muted-foreground">
                目标区域 <span className="text-primary">*</span>
              </Label>
              <Textarea
                id="targetRegion"
                placeholder={form.reportType === "domestic"
                  ? "如：广东、江苏、浙江、山东（国内具体到省）"
                  : "如：东南亚、中东、欧洲（国外具体到国家或区域）"}
                value={form.targetRegion}
                onChange={(e) => setForm({ ...form, targetRegion: e.target.value })}
                required
                rows={2}
                className="bg-muted/30 border-border/30 focus:border-primary/50 resize-none"
              />
              <p className="text-xs text-muted-foreground/50">
                {form.reportType === "domestic"
                  ? "国内营销：建议具体到省份或重点城市"
                  : "出海营销：建议具体到国家或区域"}
              </p>
            </div>

            {/* Company Name */}
            <div className="space-y-2">
              <Label htmlFor="companyName" className="text-sm text-muted-foreground">
                报告出品方（公司简称）<span className="text-primary">*</span>
              </Label>
              <Input
                id="companyName"
                placeholder="如：XX科技"
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                required
                className="bg-muted/30 border-border/30 focus:border-primary/50"
              />
            </div>

            {/* Submit */}
            <div className="flex justify-end pt-6 border-t border-border/20">
              <Button
                type="submit"
                size="lg"
                disabled={createReport.isPending}
                className="min-w-[180px] btn-gradient border-0 h-11 text-base font-medium rounded-xl"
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
