import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { getLoginUrl } from "@/const";
import {
  Loader2, Sparkles, Zap, Globe, MapPin, ArrowRight, FileText,
  BarChart3, Shield, Clock, CheckCircle2, LogIn, ChevronRight,
} from "lucide-react";
import { useState, useEffect } from "react";
import { useLocation, useSearch } from "wouter";
import { toast } from "sonner";

/** Report form used by both guest and authenticated flows */
function ReportForm({
  onSubmit,
  isPending,
  submitLabel,
  submitIcon,
  defaultMode = "full",
}: {
  onSubmit: (form: {
    industryNameCn: string;
    industryNameEn: string;
    hsCode: string;
    reportType: "domestic" | "overseas";
    targetRegion: string;
    companyName: string;
    reportMode: "quick" | "full";
  }) => void;
  isPending: boolean;
  submitLabel: string;
  submitIcon: React.ReactNode;
  defaultMode?: "quick" | "full";
}) {
  const search = useSearch();
  const params = new URLSearchParams(search);

  const [form, setForm] = useState({
    industryNameCn: params.get("cn") || "",
    industryNameEn: params.get("en") || "",
    hsCode: params.get("hs") || "",
    reportType: (params.get("type") || "") as "domestic" | "overseas" | "",
    targetRegion: params.get("region") || "",
    companyName: params.get("company") || "",
    reportMode: defaultMode as "quick" | "full",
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
    onSubmit(form as any);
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
    <>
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
            填写报告变量并选择生成模式，确保内容一致性
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-6">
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

            {/* Report mode selection */}
            <div className="space-y-3">
              <Label className="text-sm text-muted-foreground">报告模式</Label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, reportMode: "quick" })}
                  className={`relative p-4 rounded-xl border text-left transition-all ${
                    form.reportMode === "quick"
                      ? "border-primary/50 bg-primary/5 ring-1 ring-primary/20"
                      : "border-border/30 bg-muted/20 hover:border-border/50"
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <Zap className={`h-4 w-4 ${form.reportMode === "quick" ? "text-primary" : "text-muted-foreground"}`} />
                    <span className={`text-sm font-semibold ${form.reportMode === "quick" ? "text-primary" : ""}`}>简版报告</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    6 个核心章节 · 约 1 分钟<br />适合快速了解市场概况
                  </p>
                  {form.reportMode === "quick" && (
                    <div className="absolute top-2 right-2">
                      <CheckCircle2 className="h-4 w-4 text-primary" />
                    </div>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, reportMode: "full" })}
                  className={`relative p-4 rounded-xl border text-left transition-all ${
                    form.reportMode === "full"
                      ? "border-primary/50 bg-primary/5 ring-1 ring-primary/20"
                      : "border-border/30 bg-muted/20 hover:border-border/50"
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <FileText className={`h-4 w-4 ${form.reportMode === "full" ? "text-primary" : "text-muted-foreground"}`} />
                    <span className={`text-sm font-semibold ${form.reportMode === "full" ? "text-primary" : ""}`}>完整版报告</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    17 个章节 · 约 3 分钟<br />深度分析，全面决策支撑
                  </p>
                  {form.reportMode === "full" && (
                    <div className="absolute top-2 right-2">
                      <CheckCircle2 className="h-4 w-4 text-primary" />
                    </div>
                  )}
                </button>
              </div>
            </div>

            <div className="flex justify-end pt-6 border-t border-border/20">
              <Button
                type="submit"
                size="lg"
                disabled={isPending}
                className="min-w-[180px] btn-gradient border-0 h-11 text-base font-medium rounded-xl"
              >
                {isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    创建中...
                  </>
                ) : (
                  <>
                    {submitIcon}
                    {submitLabel}
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </>
  );
}

/** Landing page for unauthenticated users */
function LandingPage() {
  const [, setLocation] = useLocation();
  const [showForm, setShowForm] = useState(false);

  const { data: trialStatus } = trpc.guest.checkTrial.useQuery();
  const createGuest = trpc.guest.createAndGenerate.useMutation({
    onSuccess: (data) => {
      toast.success("报告开始生成，请耐心等待...");
      setLocation(`/guest-report/${data.reportId}`);
    },
    onError: (err) => {
      toast.error(err.message);
    },
  });

  const hasTrialRemaining = trialStatus?.hasTrialRemaining ?? true;

  const features = [
    { icon: <BarChart3 className="h-5 w-5" />, title: "17 章节深度分析", desc: "从市场需求到行动路线图，覆盖完整决策链" },
    { icon: <Globe className="h-5 w-5" />, title: "国内 + 出海双线", desc: "同时支持国内营销和出海营销两种场景" },
    { icon: <Shield className="h-5 w-5" />, title: "质量检查系统", desc: "自动检测数据来源缺失、变量未替换等问题" },
    { icon: <Clock className="h-5 w-5" />, title: "10 分钟出报告", desc: "AI 自动撰写，支持逐章编辑和重新生成" },
  ];

  if (showForm) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
          {/* Back to landing */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowForm(false)}
            className="text-muted-foreground hover:text-foreground -ml-2"
          >
            <ChevronRight className="h-4 w-4 mr-1 rotate-180" />
            返回首页
          </Button>

          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg flex items-center justify-center"
                style={{ background: "linear-gradient(135deg, #a67623, #8c5a1e)" }}>
                <Sparkles className="h-4 w-4 text-white" />
              </div>
              <span className="gradient-text">免费体验</span>
            </h1>
            <p className="text-sm text-muted-foreground mt-2">
              无需注册，填写变量即可生成一份完整的行业报告（限 1 次）
            </p>
          </div>

          <ReportForm
            onSubmit={(form) => createGuest.mutate(form)}
            isPending={createGuest.isPending}
            submitLabel="免费生成报告"
            submitIcon={<Sparkles className="h-4 w-4 mr-2" />}
            defaultMode="quick"
          />

          <p className="text-xs text-center text-muted-foreground/50">
            免费体验使用系统积分，每个IP限 1 次 · 登录后可使用自己的 API Key 无限生成
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Top nav */}
      <nav className="border-b border-border/30 bg-background/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-5 w-5 text-primary" />
            <span className="font-semibold tracking-tight gradient-text">B2B 行业报告生成器</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.location.href = getLoginUrl()}
            className="border-primary/30 text-primary hover:bg-primary/10"
          >
            <LogIn className="h-3.5 w-3.5 mr-1.5" />
            登录
          </Button>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden">
        {/* Background glow */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[400px] rounded-full opacity-[0.08]"
            style={{ background: "radial-gradient(circle, #c9993a, transparent 70%)" }} />
        </div>

        <div className="max-w-4xl mx-auto px-4 pt-20 pb-16 text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-primary/20 bg-primary/5 mb-6">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            <span className="text-xs text-primary font-medium">AI 驱动 · 17 章节 · 10 分钟出报告</span>
          </div>

          <h1 className="text-4xl md:text-5xl font-bold tracking-tight leading-tight mb-5">
            <span className="text-foreground">一键生成</span>
            <br />
            <span className="gradient-text">垂直行业线上营销洞察报告</span>
          </h1>

          <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
            帮助 B2B 企业快速了解目标市场的线上营销机会，<br className="hidden md:block" />
            从需求分析到行动路线图，用数据驱动决策。
          </p>

          <div className="flex items-center justify-center gap-3 flex-wrap">
            {hasTrialRemaining ? (
              <Button
                size="lg"
                onClick={() => setShowForm(true)}
                className="btn-gradient border-0 h-12 px-8 text-base font-medium rounded-xl"
              >
                <Sparkles className="h-4 w-4 mr-2" />
                免费体验一次
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            ) : (
              <Button
                size="lg"
                onClick={() => window.location.href = getLoginUrl()}
                className="btn-gradient border-0 h-12 px-8 text-base font-medium rounded-xl"
              >
                <LogIn className="h-4 w-4 mr-2" />
                登录后继续使用
              </Button>
            )}
            <Button
              variant="outline"
              size="lg"
              onClick={() => window.location.href = getLoginUrl()}
              className="h-12 px-8 text-base rounded-xl border-border/50"
            >
              <LogIn className="h-4 w-4 mr-2" />
              登录
            </Button>
          </div>

          {!hasTrialRemaining && (
            <p className="text-xs text-muted-foreground/60 mt-3">
              免费体验次数已用完，登录后配置自己的 API Key 可无限生成
            </p>
          )}
        </div>
      </section>

      {/* Features */}
      <section className="max-w-5xl mx-auto px-4 pb-20">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {features.map((f, i) => (
            <div key={i} className="glass-card rounded-xl p-5 border border-border/20 hover:border-primary/20 transition-all group">
              <div className="h-10 w-10 rounded-lg flex items-center justify-center mb-3 group-hover:glow-sm transition-all"
                style={{ background: "linear-gradient(135deg, rgba(166,118,35,0.15), rgba(140,90,30,0.15))" }}>
                <div className="text-primary">{f.icon}</div>
              </div>
              <h3 className="font-semibold text-sm mb-1.5">{f.title}</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Report structure preview */}
      <section className="max-w-5xl mx-auto px-4 pb-20">
        <div className="text-center mb-10">
          <h2 className="text-2xl font-bold gradient-text mb-2">报告包含什么？</h2>
          <p className="text-muted-foreground text-sm">5 大章节 · 17 个分析模块 · 完整的决策支撑体系</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          {[
            { ch: "第一章", title: "需求地图", items: ["市场规模", "地区深度分析", "优先级矩阵"] },
            { ch: "第二章", title: "数字营销生态", items: ["基础设施", "平台生态", "买家画像"] },
            { ch: "第三章", title: "竞争格局", items: ["现状扫描", "标杆案例", "差距分析"] },
            { ch: "第四章", title: "进入策略", items: ["渠道组合", "合规风险", "避坑指南"] },
            { ch: "第五章", title: "行动路线图", items: ["分阶段计划", "KPI指标", "预算规划"] },
          ].map((ch, i) => (
            <div key={i} className="glass-card rounded-xl p-4 border border-border/20">
              <div className="text-xs text-primary font-medium mb-1">{ch.ch}</div>
              <div className="font-semibold text-sm mb-3">{ch.title}</div>
              <div className="space-y-1.5">
                {ch.items.map((item, j) => (
                  <div key={j} className="flex items-center gap-2 text-xs text-muted-foreground">
                    <CheckCircle2 className="h-3 w-3 text-primary/60 shrink-0" />
                    {item}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/20 py-8">
        <div className="max-w-6xl mx-auto px-4 text-center text-xs text-muted-foreground/50">
          B2B 行业报告生成器 · AI 驱动的线上营销洞察
        </div>
      </footer>
    </div>
  );
}

/** Authenticated new report page */
function AuthenticatedHome() {
  const [, setLocation] = useLocation();

  const createReport = trpc.report.create.useMutation({
    onSuccess: (data) => {
      toast.success("报告创建成功");
      setLocation(`/report/${data.reportId}`);
    },
    onError: (err) => {
      toast.error(`创建失败：${err.message}`);
    },
  });

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg flex items-center justify-center"
            style={{ background: "linear-gradient(135deg, #a67623, #8c5a1e)" }}>
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <span className="gradient-text">新建行业报告</span>
        </h1>
        <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
          填写变量信息并选择报告模式，系统将自动生成行业线上营销机会洞察报告
        </p>
      </div>

      <ReportForm
        onSubmit={(form) => createReport.mutate(form)}
        isPending={createReport.isPending}
        submitLabel="创建报告"
        submitIcon={<Sparkles className="h-4 w-4 mr-2" />}
        defaultMode="full"
      />
    </div>
  );
}

export default function Home() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <LandingPage />;
  }

  return <AuthenticatedHome />;
}
