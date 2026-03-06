import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  MessageSquarePlus, X, Bug, Lightbulb, Star, MessageCircle,
  Loader2, CheckCircle2, ChevronDown
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type FeedbackType = "bug" | "feature" | "general" | "praise";

const FEEDBACK_TYPES: { id: FeedbackType; label: string; icon: React.ReactNode; color: string }[] = [
  { id: "bug", label: "Bug 报告", icon: <Bug className="h-3.5 w-3.5" />, color: "text-red-400" },
  { id: "feature", label: "功能建议", icon: <Lightbulb className="h-3.5 w-3.5" />, color: "text-yellow-400" },
  { id: "praise", label: "好评反馈", icon: <Star className="h-3.5 w-3.5" />, color: "text-green-400" },
  { id: "general", label: "一般反馈", icon: <MessageCircle className="h-3.5 w-3.5" />, color: "text-blue-400" },
];

export default function FeedbackWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [type, setType] = useState<FeedbackType>("general");
  const [content, setContent] = useState("");
  const [email, setEmail] = useState("");

  const submit = trpc.feedback.submit.useMutation({
    onSuccess: () => {
      setSubmitted(true);
      setTimeout(() => {
        setIsOpen(false);
        setSubmitted(false);
        setContent("");
        setEmail("");
        setType("general");
      }, 2500);
    },
    onError: (err) => toast.error(`提交失败：${err.message}`),
  });

  const handleSubmit = () => {
    if (!content.trim() || content.trim().length < 5) {
      toast.error("反馈内容至少需要 5 个字符");
      return;
    }
    submit.mutate({
      type,
      content: content.trim(),
      email: email.trim() || undefined,
      pageUrl: window.location.href,
    });
  };

  const currentType = FEEDBACK_TYPES.find(t => t.id === type)!;

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
      {/* Feedback panel */}
      {isOpen && (
        <div className="w-80 rounded-2xl border border-border/30 bg-card shadow-2xl shadow-black/30 overflow-hidden animate-in slide-in-from-bottom-4 duration-200">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-border/20 bg-muted/20">
            <div className="flex items-center gap-2">
              <MessageSquarePlus className="h-4 w-4 text-primary" />
              <span className="text-sm font-semibold text-foreground">发送反馈</span>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-muted-foreground hover:text-foreground transition-colors rounded-md p-0.5"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {submitted ? (
            /* Success state */
            <div className="flex flex-col items-center justify-center gap-3 py-10 px-4">
              <div className="h-12 w-12 rounded-full bg-green-500/15 flex items-center justify-center">
                <CheckCircle2 className="h-6 w-6 text-green-500" />
              </div>
              <p className="text-sm font-medium text-foreground">感谢你的反馈！</p>
              <p className="text-xs text-muted-foreground text-center">我们会认真阅读每一条反馈，持续改进产品。</p>
            </div>
          ) : (
            <div className="p-4 space-y-4">
              {/* Type selector */}
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">反馈类型</Label>
                <div className="grid grid-cols-2 gap-1.5">
                  {FEEDBACK_TYPES.map(t => (
                    <button
                      key={t.id}
                      onClick={() => setType(t.id)}
                      className={cn(
                        "flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium transition-all",
                        type === t.id
                          ? "border-primary/50 bg-primary/10 text-foreground"
                          : "border-border/20 bg-muted/20 text-muted-foreground hover:border-border/40 hover:bg-muted/30"
                      )}
                    >
                      <span className={type === t.id ? t.color : ""}>{t.icon}</span>
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Content */}
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">
                  {type === "bug" ? "描述遇到的问题" : type === "feature" ? "描述你希望的功能" : type === "praise" ? "告诉我们你喜欢什么" : "你的想法"}
                </Label>
                <Textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder={
                    type === "bug" ? "在哪个页面，做了什么操作，出现了什么问题..." :
                    type === "feature" ? "希望增加什么功能，解决什么问题..." :
                    type === "praise" ? "你最喜欢哪个功能或体验..." :
                    "你的想法、建议或任何反馈..."
                  }
                  className="min-h-[90px] text-sm bg-muted/30 border-border/30 resize-none"
                  maxLength={2000}
                />
                <p className="text-xs text-muted-foreground/50 text-right">{content.length}/2000</p>
              </div>

              {/* Email (optional) */}
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">联系邮箱（可选，方便我们回复）</Label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  className="text-sm bg-muted/30 border-border/30 h-8"
                />
              </div>

              {/* Submit */}
              <Button
                onClick={handleSubmit}
                disabled={!content.trim() || submit.isPending}
                className="w-full btn-gradient border-0 h-9"
              >
                {submit.isPending ? (
                  <><Loader2 className="h-4 w-4 animate-spin mr-1.5" />提交中...</>
                ) : (
                  <><span className={currentType.color}>{currentType.icon}</span><span className="ml-1.5">提交{currentType.label}</span></>
                )}
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Trigger button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "group flex items-center gap-2 rounded-full border shadow-lg shadow-black/20 transition-all duration-200",
          isOpen
            ? "px-3 py-2 bg-muted border-border/30 text-muted-foreground"
            : "px-4 py-2.5 bg-card border-primary/30 hover:border-primary/60 hover:shadow-primary/10"
        )}
      >
        {isOpen ? (
          <>
            <ChevronDown className="h-4 w-4" />
            <span className="text-xs font-medium">收起</span>
          </>
        ) : (
          <>
            <MessageSquarePlus className="h-4 w-4 text-primary group-hover:scale-110 transition-transform" />
            <span className="text-xs font-medium text-foreground">反馈</span>
          </>
        )}
      </button>
    </div>
  );
}
