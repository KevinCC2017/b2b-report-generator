import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Copy, Check, Gift, Users, Zap, Share2, ChevronRight, Star,
} from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";

export default function ReferralPage() {
  const [copied, setCopied] = useState(false);

  const { data, isLoading, refetch } = trpc.referral.getMyInfo.useQuery();

  const referralLink = data?.referralCode
    ? `${window.location.origin}/?ref=${data.referralCode}`
    : "";

  const handleCopy = async () => {
    if (!referralLink) return;
    await navigator.clipboard.writeText(referralLink);
    setCopied(true);
    toast.success("邀请链接已复制！");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyCode = async () => {
    if (!data?.referralCode) return;
    await navigator.clipboard.writeText(data.referralCode);
    toast.success("邀请码已复制！");
  };

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-foreground">推荐好友</h1>
          <p className="text-muted-foreground mt-1">
            邀请好友注册，双方各获得 1 次免费报告生成机会
          </p>
        </div>

        {/* Credits Banner */}
        <Card className="border-amber-500/30 bg-gradient-to-r from-amber-500/10 to-orange-500/10">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-amber-500/20 flex items-center justify-center">
                  <Zap className="w-5 h-5 text-amber-400" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">当前免费额度</p>
                  <p className="text-2xl font-bold text-amber-400">
                    {isLoading ? "—" : data?.credits ?? 0}
                    <span className="text-sm font-normal text-muted-foreground ml-1">次</span>
                  </p>
                </div>
              </div>
              <div className="text-right text-sm text-muted-foreground">
                <p>每成功邀请 1 位好友</p>
                <p className="text-amber-400 font-medium">双方各 +1 次额度</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Referral Link Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Share2 className="w-5 h-5 text-primary" />
              我的专属邀请链接
            </CardTitle>
            <CardDescription>
              分享以下链接给好友，好友注册后双方各获得 1 次免费生成机会
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Link display */}
            <div className="flex items-center gap-2">
              <div className="flex-1 bg-muted/50 border border-border rounded-lg px-3 py-2.5 text-sm font-mono text-muted-foreground truncate">
                {isLoading ? "正在生成邀请链接..." : referralLink}
              </div>
              <Button
                onClick={handleCopy}
                disabled={isLoading || !referralLink}
                className="shrink-0"
                variant="outline"
              >
                {copied ? (
                  <><Check className="w-4 h-4 mr-1.5 text-green-400" />已复制</>
                ) : (
                  <><Copy className="w-4 h-4 mr-1.5" />复制链接</>
                )}
              </Button>
            </div>

            {/* Code display */}
            <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg">
              <div className="text-sm text-muted-foreground">邀请码：</div>
              <code className="text-lg font-bold tracking-widest text-primary">
                {isLoading ? "——" : data?.referralCode ?? "——"}
              </code>
              <Button
                size="sm"
                variant="ghost"
                onClick={handleCopyCode}
                disabled={isLoading || !data?.referralCode}
                className="ml-auto h-7 text-xs"
              >
                <Copy className="w-3 h-3 mr-1" />复制
              </Button>
            </div>

            {/* How it works */}
            <div className="grid grid-cols-3 gap-3 pt-2">
              {[
                { icon: Share2, label: "分享链接", desc: "将邀请链接发给好友" },
                { icon: Users, label: "好友注册", desc: "好友点击链接完成注册" },
                { icon: Gift, label: "双方获奖", desc: "各自获得 1 次免费额度" },
              ].map(({ icon: Icon, label, desc }) => (
                <div key={label} className="text-center p-3 bg-muted/20 rounded-lg">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-2">
                    <Icon className="w-4 h-4 text-primary" />
                  </div>
                  <p className="text-xs font-medium text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Referral History */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" />
              邀请记录
              {data?.history && data.history.length > 0 && (
                <Badge variant="secondary" className="ml-auto">
                  {data.history.length} 人
                </Badge>
              )}
            </CardTitle>
            <CardDescription>
              通过你的邀请链接注册的好友列表
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground text-sm">加载中...</div>
            ) : !data?.history || data.history.length === 0 ? (
              <div className="text-center py-10">
                <div className="w-12 h-12 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-3">
                  <Users className="w-6 h-6 text-muted-foreground" />
                </div>
                <p className="text-sm text-muted-foreground">还没有邀请记录</p>
                <p className="text-xs text-muted-foreground mt-1">分享邀请链接，邀请好友注册吧！</p>
              </div>
            ) : (
              <div className="space-y-2">
                {data.history.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-3 bg-muted/20 rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
                        {(item.refereeName || "?").charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          {item.refereeName || "匿名用户"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(item.createdAt).toLocaleDateString("zh-CN")}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {item.referrerRewarded && (
                        <Badge className="bg-green-500/20 text-green-400 border-green-500/30 text-xs">
                          <Star className="w-3 h-3 mr-1" />
                          已获奖励
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
