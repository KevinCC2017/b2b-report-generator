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
    {
      label: "医疗器械（出海）",
      icon: <Globe className="h-3.5 w-3.5" />,
      data: { industryNameCn: "医疗器械", industryNameEn: "Medical Devices", hsCode: "9018", reportType: "overseas" as const, targetRegion: "东南亚、中东、拉丁美洲", companyName: "" },
    },
    {
      label: "储能电池（出海）",
      icon: <Globe className="h-3.5 w-3.5" />,
      data: { industryNameCn: "储能电池", industryNameEn: "Energy Storage Battery", hsCode: "8507", reportType: "overseas" as const, targetRegion: "欧洲、北美、澳大利亚", companyName: "" },
    },
    {
      label: "工业自动化（国内）",
      icon: <MapPin className="h-3.5 w-3.5" />,
      data: { industryNameCn: "工业自动化设备", industryNameEn: "Industrial Automation Equipment", hsCode: "", reportType: "domestic" as const, targetRegion: "长三角、珠三角、成渝双城群", companyName: "" },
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
                  placeholder="如：8481（阀门类）、9405（灯具类）"
                  value={form.hsCode}
                  onChange={(e) => setForm({ ...form, hsCode: e.target.value })}
                  className="bg-muted/30 border-border/30 focus:border-primary/50"
                />
                <p className="text-xs text-muted-foreground/50">
                  海关商品编码，用于定位出口商品类目和全球贸易数据。可在 <a href="https://www.hscode.com" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">hscode.com</a> 查询
                </p>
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
                placeholder="如：XX科技、中企集团研究院"
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                required
                className="bg-muted/30 border-border/30 focus:border-primary/50"
              />
              <p className="text-xs text-muted-foreground/50">
                作为报告封面和免责条款中显示的发布机构名称，建议使用公司或研究机构的官方简称
              </p>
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
                  <div className="mt-2 pt-2 border-t border-border/20">
                    <p className="text-xs text-amber-600 dark:text-amber-400 font-medium">预计消耗: 5,000 tokens</p>
                  </div>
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
                  <div className="mt-2 pt-2 border-t border-border/20">
                    <p className="text-xs text-amber-600 dark:text-amber-400 font-medium">预计消耗: 15,000 tokens</p>
                  </div>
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

/** PPT Feature Waitlist Section */
function PptWaitlistSection() {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [alreadyJoined, setAlreadyJoined] = useState(false);

  const { data: countData } = trpc.waitlist.count.useQuery();
  const joinWaitlist = trpc.waitlist.join.useMutation({
    onSuccess: (data) => {
      if (data.alreadyJoined) {
        setAlreadyJoined(true);
      }
      setSubmitted(true);
    },
    onError: (err) => {
      toast.error(err.message || "加入失败，请稍后重试");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      toast.error("请输入邮筱地址");
      return;
    }
    joinWaitlist.mutate({ email: email.trim(), name: name.trim() || undefined, source: "homepage" });
  };

  return (
    <section className="max-w-5xl mx-auto px-4 pb-24">
      <div className="relative overflow-hidden rounded-2xl border border-amber-500/20 bg-gradient-to-br from-amber-950/30 via-background to-orange-950/20 p-8 md:p-12">
        {/* Decorative glow */}
        <div className="absolute -top-20 -right-20 h-64 w-64 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 -left-10 h-48 w-48 rounded-full bg-orange-500/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row gap-8 items-start md:items-center">
          {/* Left: copy */}
          <div className="flex-1">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-400 mb-4">
              <Sparkles className="h-3 w-3" />
              即将上线 · 内测招募中
            </div>
            <h2 className="text-2xl md:text-3xl font-bold mb-3">
              报告一键生成 <span className="gradient-text">PPT</span>
            </h2>
            <p className="text-muted-foreground text-sm leading-relaxed mb-4">
              即将推出的新功能：将 AI 生成的 B2B 行业报告自动转化为专业商务 PPT。
              一键导出，包含图表、数据可视化和品牌封面。
            </p>
            <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
              {["自动布局设计", "数据图表内嵌", "品牌定制封面", "支持 PPTX 导出"].map(tag => (
                <span key={tag} className="flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3 text-amber-500/70" />
                  {tag}
                </span>
              ))}
            </div>
            {countData && countData.count > 0 && (
              <p className="mt-4 text-xs text-amber-400/70">
                已有 <span className="font-bold text-amber-400">{countData.count}</span> 人加入内测候表
              </p>
            )}
          </div>

          {/* Right: form */}
          <div className="w-full md:w-80 shrink-0">
            {submitted ? (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-6 text-center">
                <CheckCircle2 className="h-10 w-10 text-amber-400 mx-auto mb-3" />
                <h3 className="font-semibold mb-1">
                  {alreadyJoined ? "您已在内测列表中" : "报名成功！"}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {alreadyJoined
                    ? "该邮筱已经报名，我们会第一时间通知您"
                    : "PPT 功能开放内测时，我们会第一时间发送邮件通知您"}
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                <div>
                  <Label htmlFor="waitlist-name" className="text-xs text-muted-foreground mb-1.5 block">姓名（可选）</Label>
                  <Input
                    id="waitlist-name"
                    placeholder="您的姓名"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    className="bg-background/50 border-border/40 text-sm h-9"
                  />
                </div>
                <div>
                  <Label htmlFor="waitlist-email" className="text-xs text-muted-foreground mb-1.5 block">工作邮筱 *</Label>
                  <Input
                    id="waitlist-email"
                    type="email"
                    placeholder="your@company.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
                    className="bg-background/50 border-border/40 text-sm h-9"
                  />
                </div>
                <Button
                  type="submit"
                  className="w-full h-9 text-sm"
                  disabled={joinWaitlist.isPending}
                >
                  {joinWaitlist.isPending ? (
                    <><Loader2 className="h-4 w-4 mr-2 animate-spin" />正在提交...</>
                  ) : (
                    <><Sparkles className="h-4 w-4 mr-2" />加入内测候表</>
                  )}
                </Button>
                <p className="text-xs text-muted-foreground/50 text-center">
                  免费加入 · 不展示个人信息 · 随时可退订
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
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
            <Button
              variant="ghost"
              size="lg"
              onClick={() => setLocation("/showcase")}
              className="h-12 px-6 text-base rounded-xl text-muted-foreground hover:text-foreground"
            >
              <FileText className="h-4 w-4 mr-2" />
              查看报告样本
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

      {/* PPT Feature Waitlist Section */}
      <PptWaitlistSection />

      {/* Footer */}
      <footer className="border-t border-border/20 py-10">
        <div className="max-w-6xl mx-auto px-4 flex flex-col items-center gap-3">
          <div className="text-xs text-muted-foreground/50">
            B2B 行业报告生成器 · AI 驱动的线上营销洞察
          </div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground/40">
            <span>Built by</span>
            <span className="font-semibold text-muted-foreground/60 tracking-tight">Kevin Zhu</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

/** Authenticated new report page */
function AuthenticatedHome() {
  const [, setLocation] = useLocation();
  const search = useSearch();
  const claimReferral = trpc.referral.claimReferral.useMutation({
    onSuccess: (data) => {
      if (data.success) {
        toast.success("🎉 " + data.message, { duration: 5000 });
      }
    },
  });

  // Auto-claim referral code from URL on first load
  useEffect(() => {
    const params = new URLSearchParams(search);
    const refCode = params.get("ref");
    if (refCode) {
      // Store in sessionStorage to avoid re-claiming on navigation
      const claimedKey = `ref_claimed_${refCode}`;
      if (!sessionStorage.getItem(claimedKey)) {
        sessionStorage.setItem(claimedKey, "1");
        claimReferral.mutate({ referralCode: refCode });
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
