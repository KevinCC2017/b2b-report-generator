import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { trpc } from "@/lib/trpc";
import { Key, Loader2, CheckCircle2, AlertCircle, ExternalLink, Eye, EyeOff, Sparkles, ArrowRight, Copy, CircleDot } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const GOOGLE_AI_STUDIO_URL = "https://aistudio.google.com/apikey";

export default function Settings() {
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);

  const { data: keyStatus, isLoading, refetch } = trpc.apiKey.getStatus.useQuery();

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
      if (data.valid) {
        toast.success("API Key 验证通过");
      } else {
        toast.error(`验证失败：${data.error}`);
      }
      refetch();
    },
    onError: (err) => toast.error(`验证失败：${err.message}`),
  });

  const hasKey = keyStatus?.hasKey;
  const isValid = keyStatus?.isValid;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          <span className="gradient-text">设置</span>
        </h1>
        <p className="text-sm text-muted-foreground mt-1">配置 API Key 后即可开始生成报告</p>
      </div>

      {/* Main Card: Combined flow */}
      <Card className="glass-card border-border/30 overflow-hidden">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl flex items-center justify-center"
              style={{ background: "linear-gradient(135deg, rgba(166,118,35,0.2), rgba(140,90,30,0.2))" }}>
              <Key className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle className="text-base">Google Gemini API Key</CardTitle>
              <CardDescription className="text-xs mt-0.5">
                免费额度足够生成数十份报告
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-5">
          {/* Status banner when key exists */}
          {isLoading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              加载中...
            </div>
          ) : hasKey ? (
            <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border/30">
              <div className="flex items-center gap-2">
                {isValid ? (
                  <CheckCircle2 className="h-4 w-4 status-success" />
                ) : (
                  <AlertCircle className="h-4 w-4 status-warning" />
                )}
                <span className="text-sm">
                  {isValid ? (
                    <span className="status-success">已配置且有效</span>
                  ) : isValid === null ? (
                    <span className="text-muted-foreground">已配置（未验证）</span>
                  ) : (
                    <span className="status-warning">已配置但验证失败</span>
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
                  className="text-muted-foreground hover:text-foreground h-8"
                >
                  {testKey.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : <Sparkles className="h-3.5 w-3.5 mr-1" />}
                  验证
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removeKey.mutate()}
                  disabled={removeKey.isPending}
                  className="text-destructive hover:text-destructive h-8"
                >
                  删除
                </Button>
              </div>
            </div>
          ) : null}

          {/* Step-by-step guide (show when no key, or as "change key" when key exists) */}
          {!hasKey && !isLoading && (
            <div className="rounded-xl border border-primary/20 bg-primary/[0.03] p-4 space-y-4">
              <p className="text-sm font-medium text-foreground">3 步获取 API Key：</p>

              {/* Step 1: Go to Google AI Studio */}
              <div className="flex items-start gap-3">
                <div className="flex items-center justify-center h-6 w-6 rounded-full bg-primary/15 text-primary text-xs font-bold shrink-0 mt-0.5">
                  1
                </div>
                <div className="flex-1 space-y-2">
                  <p className="text-sm text-muted-foreground">
                    打开 Google AI Studio，用 Google 账号登录
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="border-primary/30 hover:bg-primary/10 hover:border-primary/50 text-primary"
                    onClick={() => window.open(GOOGLE_AI_STUDIO_URL, "_blank")}
                  >
                    <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
                    打开 Google AI Studio
                    <ArrowRight className="h-3.5 w-3.5 ml-1" />
                  </Button>
                </div>
              </div>

              {/* Step 2: Create Key */}
              <div className="flex items-start gap-3">
                <div className="flex items-center justify-center h-6 w-6 rounded-full bg-primary/15 text-primary text-xs font-bold shrink-0 mt-0.5">
                  2
                </div>
                <div className="flex-1">
                  <p className="text-sm text-muted-foreground">
                    点击 <span className="text-foreground font-medium">"Create API Key"</span> 按钮，选择任意项目后复制生成的 Key
                  </p>
                </div>
              </div>

              {/* Step 3: Paste here */}
              <div className="flex items-start gap-3">
                <div className="flex items-center justify-center h-6 w-6 rounded-full bg-primary/15 text-primary text-xs font-bold shrink-0 mt-0.5">
                  3
                </div>
                <div className="flex-1">
                  <p className="text-sm text-muted-foreground">
                    粘贴到下方输入框，点击保存
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Input area */}
          <div className="space-y-2">
            <Label htmlFor="apiKey" className="text-sm text-muted-foreground">
              {hasKey ? "更换 API Key" : "粘贴你的 API Key"}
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
                  onPaste={() => {
                    // Auto-focus save after paste for faster flow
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
                onClick={() => saveKey.mutate({ apiKey })}
                disabled={!apiKey.trim() || saveKey.isPending}
                className="btn-gradient border-0"
              >
                {saveKey.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Key className="h-4 w-4 mr-1" />}
                保存
              </Button>
            </div>
          </div>

          {/* Quick link when key already exists */}
          {hasKey && (
            <div className="flex items-center gap-2 pt-1">
              <a
                href={GOOGLE_AI_STUDIO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-muted-foreground/60 hover:text-primary transition-colors"
              >
                <ExternalLink className="h-3 w-3" />
                前往 Google AI Studio 管理 Key
              </a>
            </div>
          )}

          {/* Security note */}
          <p className="text-xs text-muted-foreground/50 leading-relaxed pt-1 border-t border-border/15">
            API Key 经过加密存储在服务器端，仅用于调用 Gemini API 生成报告，不会用于其他用途。
          </p>
        </CardContent>
      </Card>

      {/* Info cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3 rounded-xl glass-card border-border/20">
          <p className="text-foreground font-medium text-xs mb-1">推荐模型</p>
          <p className="text-xs text-muted-foreground">Gemini 2.5 Flash</p>
        </div>
        <div className="p-3 rounded-xl glass-card border-border/20">
          <p className="text-foreground font-medium text-xs mb-1">单份报告</p>
          <p className="text-xs text-muted-foreground">约 $0.05 - $0.15</p>
        </div>
        <div className="p-3 rounded-xl glass-card border-border/20">
          <p className="text-foreground font-medium text-xs mb-1">生成时间</p>
          <p className="text-xs text-muted-foreground">约 10-20 分钟</p>
        </div>
        <div className="p-3 rounded-xl glass-card border-border/20">
          <p className="text-foreground font-medium text-xs mb-1">免费额度</p>
          <p className="text-xs text-muted-foreground">每日 1500 次</p>
        </div>
      </div>
    </div>
  );
}
