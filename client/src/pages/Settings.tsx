import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { trpc } from "@/lib/trpc";
import { Key, Loader2, CheckCircle2, AlertCircle, ExternalLink, Eye, EyeOff, Sparkles } from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";

export default function Settings() {
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);

  const { data: keyStatus, isLoading, refetch } = trpc.apiKey.getStatus.useQuery();

  const saveKey = trpc.apiKey.save.useMutation({
    onSuccess: () => {
      toast.success("API Key 已保存");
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
      if (data.valid) {
        toast.success("API Key 验证通过");
      } else {
        toast.error(`验证失败：${data.error}`);
      }
      refetch();
    },
    onError: (err) => toast.error(`验证失败：${err.message}`),
  });

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          <span className="gradient-text">设置</span>
        </h1>
        <p className="text-sm text-muted-foreground mt-1">管理你的 API Key 和偏好设置</p>
      </div>

      {/* API Key Card */}
      <Card className="glass-card border-border/30">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl flex items-center justify-center"
              style={{ background: "linear-gradient(135deg, oklch(0.62 0.14 65 / 20%), oklch(0.55 0.15 50 / 20%))" }}>
              <Key className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle className="text-base">Google Gemini API Key</CardTitle>
              <CardDescription className="text-xs mt-0.5">
                用于调用 AI 生成报告内容（BYOK 模式）
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Status */}
          {isLoading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              加载中...
            </div>
          ) : keyStatus?.hasKey ? (
            <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border/30">
              <div className="flex items-center gap-2">
                {keyStatus.isValid ? (
                  <CheckCircle2 className="h-4 w-4 status-success" />
                ) : (
                  <AlertCircle className="h-4 w-4 status-warning" />
                )}
                <span className="text-sm">
                  {keyStatus.isValid ? (
                    <span className="status-success">API Key 已配置且有效</span>
                  ) : keyStatus.isValid === null ? (
                    <span className="text-muted-foreground">API Key 已配置（未验证）</span>
                  ) : (
                    <span className="status-warning">API Key 已配置但验证失败</span>
                  )}
                </span>
                <span className="text-xs text-muted-foreground/60 font-mono">
                  {keyStatus.maskedKey}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => testKey.mutate()}
                  disabled={testKey.isPending}
                  className="text-muted-foreground hover:text-foreground"
                >
                  {testKey.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : <Sparkles className="h-3.5 w-3.5 mr-1" />}
                  验证
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removeKey.mutate()}
                  disabled={removeKey.isPending}
                  className="text-destructive hover:text-destructive"
                >
                  删除
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
              <AlertCircle className="h-4 w-4 status-warning" />
              <span className="text-sm status-warning">未配置 API Key，无法生成报告</span>
            </div>
          )}

          {/* Input */}
          <div className="space-y-2">
            <Label htmlFor="apiKey" className="text-sm text-muted-foreground">
              {keyStatus?.hasKey ? "更换 API Key" : "输入 API Key"}
            </Label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Input
                  id="apiKey"
                  type={showKey ? "text" : "password"}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="AIzaSy..."
                  className="pr-10 bg-muted/30 border-border/30 font-mono text-sm"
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
                onClick={() => saveKey.mutate({ apiKey })}
                disabled={!apiKey.trim() || saveKey.isPending}
                className="btn-gradient border-0"
              >
                {saveKey.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Key className="h-4 w-4 mr-1" />}
                保存
              </Button>
            </div>
          </div>

          {/* Help */}
          <div className="pt-2 border-t border-border/20">
            <p className="text-xs text-muted-foreground/60 leading-relaxed">
              你的 API Key 经过加密存储，仅用于调用 Google Gemini API 生成报告内容。
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 text-primary hover:underline ml-1"
              >
                获取 API Key
                <ExternalLink className="h-3 w-3" />
              </a>
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Usage info */}
      <Card className="glass-card border-border/30">
        <CardHeader>
          <CardTitle className="text-base">关于 BYOK 模式</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm text-muted-foreground leading-relaxed">
            <p>
              本系统采用 <span className="text-foreground font-medium">BYOK（Bring Your Own Key）</span> 模式，
              你需要提供自己的 Google Gemini API Key 来驱动报告生成。
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-lg bg-muted/30 border border-border/20">
                <p className="text-foreground font-medium text-xs mb-1">推荐模型</p>
                <p className="text-xs">Gemini 2.5 Flash</p>
              </div>
              <div className="p-3 rounded-lg bg-muted/30 border border-border/20">
                <p className="text-foreground font-medium text-xs mb-1">单份报告成本</p>
                <p className="text-xs">约 $0.05 - $0.15</p>
              </div>
              <div className="p-3 rounded-lg bg-muted/30 border border-border/20">
                <p className="text-foreground font-medium text-xs mb-1">生成时间</p>
                <p className="text-xs">约 10-20 分钟 / 份</p>
              </div>
              <div className="p-3 rounded-lg bg-muted/30 border border-border/20">
                <p className="text-foreground font-medium text-xs mb-1">数据安全</p>
                <p className="text-xs">Key 加密存储，不会泄露</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
