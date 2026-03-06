import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { trpc } from "@/lib/trpc";
import {
  Key, Loader2, CheckCircle2, AlertCircle, ExternalLink, Eye, EyeOff,
  Sparkles, ArrowRight, ChevronDown, ChevronUp, Zap, DollarSign, Clock
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

type ProviderInfo = {
  id: string;
  name: string;
  shortName: string;
  description: string;
  freeQuota: string;
  costPerReport: string;
  speed: string;
  badge: string | null;
  color: string;
  getKeyUrl: string;
  apiKeyPlaceholder: string;
  steps: string[];
};

export default function Settings() {
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<string | null>(null);
  const [showTutorial, setShowTutorial] = useState(false);

  const { data: keyStatus, isLoading, refetch } = trpc.apiKey.getStatus.useQuery();
  const { data: providers = [] } = trpc.apiKey.getProviders.useQuery();

  const currentProvider = selectedProvider || keyStatus?.provider || "gemini";
  const currentProviderInfo = providers.find((p: ProviderInfo) => p.id === currentProvider);

  const saveKey = trpc.apiKey.save.useMutation({
    onSuccess: () => {
      toast.success("API Key 已保存并验证通过");
      setApiKey("");
      setShowKey(false);
      refetch();
    },
    onError: (err) => toast.error(`保存失败：${err.message}`),
  });

  const removeKey = trpc.apiKey.remove.useMutation({
    onSuccess: () => {
      toast.success("API Key 已删除");
      refetch();
    },
    onError: (err) => toast.error(`删除失败：${err.message}`),
  });

  const testKey = trpc.apiKey.test.useMutation({
    onSuccess: (data) => {
      if (data.valid) toast.success("API Key 验证通过");
      else toast.error(`验证失败：${data.error}`);
      refetch();
    },
    onError: (err) => toast.error(`验证失败：${err.message}`),
  });

  const hasKey = keyStatus?.hasKey;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          <span className="gradient-text">设置</span>
        </h1>
        <p className="text-sm text-muted-foreground mt-1">选择 AI 提供商，配置 API Key 后即可开始生成报告</p>
      </div>

      {/* Provider Selection */}
      <div className="space-y-3">
        <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">选择 AI 提供商</h2>
        {isLoading || providers.length === 0 ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground py-4">
            <Loader2 className="h-4 w-4 animate-spin" />
            加载中...
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {providers.map((p: ProviderInfo) => {
              const isSelected = currentProvider === p.id;
              const isConfigured = hasKey && keyStatus?.provider === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => {
                    setSelectedProvider(p.id);
                    setShowTutorial(true);
                  }}
                  className={`relative text-left p-4 rounded-xl border transition-all duration-200 ${
                    isSelected
                      ? "border-primary/60 bg-primary/5 shadow-sm"
                      : "border-border/30 bg-card/50 hover:border-primary/30 hover:bg-primary/[0.02]"
                  }`}
                >
                  {/* Badge */}
                  {p.badge && (
                    <span
                      className="absolute top-2 right-2 text-[10px] font-bold px-1.5 py-0.5 rounded-full text-white"
                      style={{ background: p.color }}
                    >
                      {p.badge}
                    </span>
                  )}
                  {isConfigured && (
                    <CheckCircle2 className="absolute top-2 right-2 h-4 w-4 text-green-500" />
                  )}

                  {/* Provider dot + name */}
                  <div className="flex items-center gap-2 mb-2">
                    <div className="h-3 w-3 rounded-full shrink-0" style={{ background: p.color }} />
                    <span className="font-semibold text-sm text-foreground">{p.name}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mb-3 leading-relaxed">{p.description}</p>

                  {/* Stats */}
                  <div className="flex items-center gap-3 text-xs text-muted-foreground/70">
                    <span className="flex items-center gap-1">
                      <Zap className="h-3 w-3" />
                      {p.speed}
                    </span>
                    <span className="flex items-center gap-1">
                      <DollarSign className="h-3 w-3" />
                      {p.costPerReport}/份
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {p.freeQuota}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* API Key Configuration Card */}
      {currentProviderInfo && (
        <Card className="glass-card border-border/30 overflow-hidden">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-3">
              <div
                className="h-10 w-10 rounded-xl flex items-center justify-center"
                style={{ background: `${currentProviderInfo.color}22` }}
              >
                <Key className="h-5 w-5" style={{ color: currentProviderInfo.color }} />
              </div>
              <div>
                <CardTitle className="text-base">{currentProviderInfo.name} API Key</CardTitle>
                <CardDescription className="text-xs mt-0.5">
                  {currentProviderInfo.freeQuota} · 每份报告约 {currentProviderInfo.costPerReport}
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-5">
            {/* Status banner when key exists */}
            {!isLoading && hasKey && keyStatus?.provider === currentProvider && (
              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border/30">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  <span className="text-sm text-muted-foreground">已配置（未验证）</span>
                  <span className="text-xs text-muted-foreground/60 font-mono">{keyStatus.maskedKey}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost" size="sm"
                    onClick={() => testKey.mutate()}
                    disabled={testKey.isPending}
                    className="text-muted-foreground hover:text-foreground h-8"
                  >
                    {testKey.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : <Sparkles className="h-3.5 w-3.5 mr-1" />}
                    验证
                  </Button>
                  <Button
                    variant="ghost" size="sm"
                    onClick={() => removeKey.mutate()}
                    disabled={removeKey.isPending}
                    className="text-destructive hover:text-destructive h-8"
                  >
                    删除
                  </Button>
                </div>
              </div>
            )}

            {/* Tutorial toggle */}
            <button
              onClick={() => setShowTutorial(!showTutorial)}
              className="w-full flex items-center justify-between p-3 rounded-lg border border-border/20 bg-muted/20 hover:bg-muted/30 transition-colors text-sm"
            >
              <span className="font-medium text-foreground">
                📖 如何获取 {currentProviderInfo.shortName} API Key？
              </span>
              {showTutorial ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
            </button>

            {/* Step-by-step tutorial */}
            {showTutorial && (
              <div className="rounded-xl border border-primary/20 bg-primary/[0.03] p-4 space-y-4">
                {currentProviderInfo.steps.map((step: string, i: number) => (
                  <div key={i} className="flex items-start gap-3">
                    <div className="flex items-center justify-center h-6 w-6 rounded-full bg-primary/15 text-primary text-xs font-bold shrink-0 mt-0.5">
                      {i + 1}
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">{step}</p>
                  </div>
                ))}
                <Button
                  variant="outline"
                  size="sm"
                  className="border-primary/30 hover:bg-primary/10 hover:border-primary/50 text-primary mt-2"
                  onClick={() => window.open(currentProviderInfo.getKeyUrl, "_blank")}
                >
                  <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
                  前往 {currentProviderInfo.shortName} 获取 API Key
                  <ArrowRight className="h-3.5 w-3.5 ml-1" />
                </Button>
              </div>
            )}

            {/* Input area */}
            <div className="space-y-2">
              <Label htmlFor="apiKey" className="text-sm text-muted-foreground">
                {hasKey && keyStatus?.provider === currentProvider ? "更换 API Key" : "粘贴你的 API Key"}
              </Label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Input
                    id="apiKey"
                    type={showKey ? "text" : "password"}
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder={currentProviderInfo.apiKeyPlaceholder}
                    className="pr-10 bg-muted/30 border-border/30 font-mono text-sm"
                    onPaste={() => {
                      setTimeout(() => {
                        document.getElementById("save-key-btn")?.focus();
                      }, 100);
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey(!showKey)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <Button
                  id="save-key-btn"
                  onClick={() => saveKey.mutate({ apiKey, provider: currentProvider })}
                  disabled={!apiKey.trim() || saveKey.isPending}
                  className="btn-gradient border-0"
                >
                  {saveKey.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Key className="h-4 w-4 mr-1" />}
                  保存
                </Button>
              </div>
            </div>

            {/* Security note */}
            <p className="text-xs text-muted-foreground/50 leading-relaxed pt-1 border-t border-border/15">
              API Key 经过加密存储在服务器端，仅用于调用 {currentProviderInfo.shortName} API 生成报告，不会用于其他用途。
            </p>
          </CardContent>
        </Card>
      )}

      {/* Comparison table */}
      {providers.length > 0 && (
        <Card className="glass-card border-border/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">提供商对比</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border/20">
                    <th className="text-left py-2 pr-3 text-muted-foreground font-medium">提供商</th>
                    <th className="text-left py-2 pr-3 text-muted-foreground font-medium">免费额度</th>
                    <th className="text-left py-2 pr-3 text-muted-foreground font-medium">单份成本</th>
                    <th className="text-left py-2 text-muted-foreground font-medium">速度</th>
                  </tr>
                </thead>
                <tbody>
                  {providers.map((p: ProviderInfo) => (
                    <tr key={p.id} className={`border-b border-border/10 ${currentProvider === p.id ? "bg-primary/5" : ""}`}>
                      <td className="py-2 pr-3">
                        <div className="flex items-center gap-1.5">
                          <div className="h-2 w-2 rounded-full" style={{ background: p.color }} />
                          <span className="font-medium text-foreground">{p.shortName}</span>
                          {p.badge && (
                            <span className="text-[9px] px-1 py-0.5 rounded text-white font-bold" style={{ background: p.color }}>
                              {p.badge}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2 pr-3 text-muted-foreground">{p.freeQuota}</td>
                      <td className="py-2 pr-3 text-muted-foreground">{p.costPerReport}</td>
                      <td className="py-2 text-muted-foreground">{p.speed}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
