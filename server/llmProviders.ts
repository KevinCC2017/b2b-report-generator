/**
 * Multi-provider LLM adapter
 * Supports: Gemini, DeepSeek, Kimi (Moonshot), MiniMax, Doubao (ByteDance)
 * All non-Gemini providers use OpenAI-compatible API format
 */

export type LLMProvider = "gemini" | "deepseek" | "kimi" | "minimax" | "doubao";

export interface LLMMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface LLMCallOptions {
  provider: LLMProvider;
  apiKey: string;
  messages: LLMMessage[];
  maxTokens?: number;
}

export interface ProviderConfig {
  id: LLMProvider;
  name: string;
  shortName: string;
  description: string;
  model: string;
  baseUrl: string;
  apiKeyPrefix: string;
  apiKeyPlaceholder: string;
  getKeyUrl: string;
  freeQuota: string;
  costPerReport: string;
  speed: string;
  steps: string[];
  color: string;
  badge?: string;
}

export const PROVIDER_CONFIGS: Record<LLMProvider, ProviderConfig> = {
  gemini: {
    id: "gemini",
    name: "Google Gemini",
    shortName: "Gemini",
    description: "Google 最新大模型，免费额度充足，推荐首选",
    model: "gemini-2.5-flash",
    baseUrl: "https://generativelanguage.googleapis.com",
    apiKeyPrefix: "AIzaSy",
    apiKeyPlaceholder: "AIzaSy...",
    getKeyUrl: "https://aistudio.google.com/apikey",
    freeQuota: "每日 1500 次",
    costPerReport: "约 $0.05",
    speed: "快",
    badge: "推荐",
    color: "#4285F4",
    steps: [
      "打开 Google AI Studio，用 Google 账号登录",
      '点击左侧 "Get API key"，再点击 "Create API key"',
      "选择任意项目，复制生成的 Key（以 AIzaSy 开头）",
      "粘贴到下方输入框，点击保存",
    ],
  },
  deepseek: {
    id: "deepseek",
    name: "DeepSeek",
    shortName: "DeepSeek",
    description: "国产顶级大模型，性价比极高，推理能力强",
    model: "deepseek-chat",
    baseUrl: "https://api.deepseek.com",
    apiKeyPrefix: "sk-",
    apiKeyPlaceholder: "sk-...",
    getKeyUrl: "https://platform.deepseek.com/api_keys",
    freeQuota: "新用户 10 元免费额度",
    costPerReport: "约 ¥0.3",
    speed: "快",
    badge: "国产首选",
    color: "#1B6FE4",
    steps: [
      "打开 DeepSeek 开放平台，注册并登录账号",
      '点击左侧 "API Keys"，再点击 "创建 API Key"',
      "输入名称后确认，复制生成的 Key（以 sk- 开头）",
      "粘贴到下方输入框，点击保存",
    ],
  },
  kimi: {
    id: "kimi",
    name: "Kimi（月之暗面）",
    shortName: "Kimi",
    description: "月之暗面出品，超长上下文，中文理解优秀",
    model: "moonshot-v1-32k",
    baseUrl: "https://api.moonshot.cn",
    apiKeyPrefix: "sk-",
    apiKeyPlaceholder: "sk-...",
    getKeyUrl: "https://platform.moonshot.cn/console/api-keys",
    freeQuota: "新用户 15 元免费额度",
    costPerReport: "约 ¥0.5",
    speed: "中",
    color: "#7C3AED",
    steps: [
      "打开 Moonshot AI 开放平台，注册并登录账号",
      '点击左侧 "API Key 管理"，再点击 "新建 API Key"',
      "输入名称后确认，复制生成的 Key（以 sk- 开头）",
      "粘贴到下方输入框，点击保存",
    ],
  },
  minimax: {
    id: "minimax",
    name: "MiniMax",
    shortName: "MiniMax",
    description: "MiniMax 出品，多模态能力强，中文生成质量高",
    model: "abab6.5s-chat",
    baseUrl: "https://api.minimax.chat",
    apiKeyPrefix: "",
    apiKeyPlaceholder: "eyJ...",
    getKeyUrl: "https://platform.minimaxi.com/user-center/basic-information/interface-key",
    freeQuota: "新用户 1 元免费额度",
    costPerReport: "约 ¥0.4",
    speed: "中",
    color: "#059669",
    steps: [
      "打开 MiniMax 开放平台，注册并登录账号",
      '点击右上角头像，选择 "接口密钥"',
      '点击 "创建新密钥"，复制生成的 API Key',
      "粘贴到下方输入框，点击保存",
    ],
  },
  doubao: {
    id: "doubao",
    name: "豆包（字节跳动）",
    shortName: "豆包",
    description: "字节跳动出品，价格极低，适合高频使用",
    model: "doubao-pro-32k",
    baseUrl: "https://ark.cn-beijing.volces.com/api/v3",
    apiKeyPrefix: "",
    apiKeyPlaceholder: "your-api-key...",
    getKeyUrl: "https://console.volcengine.com/ark/region:ark+cn-beijing/apiKey",
    freeQuota: "新用户 500 万 tokens",
    costPerReport: "约 ¥0.1",
    speed: "快",
    badge: "最低价",
    color: "#F59E0B",
    steps: [
      "打开火山引擎控制台，注册并登录账号",
      '在左侧菜单找到 "方舟大模型服务平台"，进入 "API Key 管理"',
      '点击 "创建 API Key"，复制生成的 Key',
      "粘贴到下方输入框，点击保存",
    ],
  },
};

/**
 * Call LLM via OpenAI-compatible API (DeepSeek, Kimi, MiniMax, Doubao)
 */
async function callOpenAICompatible(options: LLMCallOptions): Promise<string> {
  const { provider, apiKey, messages, maxTokens = 4096 } = options;
  const config = PROVIDER_CONFIGS[provider];

  let baseUrl = config.baseUrl;
  let model = config.model;

  // MiniMax uses a different path format
  const url = provider === "minimax"
    ? `${baseUrl}/v1/text/chatcompletion_v2`
    : `${baseUrl}/v1/chat/completions`;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${apiKey}`,
  };

  const body = {
    model,
    messages: messages.map(m => ({ role: m.role, content: m.content })),
    max_tokens: maxTokens,
    temperature: 0.7,
  };

  const response = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    let errorMessage = `${config.name} API error: ${response.status}`;
    try {
      const errorJson = JSON.parse(errorText);
      if (errorJson.error?.message) errorMessage = errorJson.error.message;
      else if (errorJson.message) errorMessage = errorJson.message;
    } catch { /* ignore */ }

    if (response.status === 401) throw new Error(`API Key 无效，请检查是否正确复制：${errorMessage}`);
    if (response.status === 403) throw new Error(`API Key 权限不足：${errorMessage}`);
    if (response.status === 429) throw new Error(`调用频率超限，请稍后重试：${errorMessage}`);
    throw new Error(errorMessage);
  }

  const result = await response.json();
  const content = result.choices?.[0]?.message?.content;
  if (!content) throw new Error(`${config.name} 返回内容为空`);
  return content;
}

/**
 * Call Gemini API (different format from OpenAI)
 */
async function callGeminiProvider(options: LLMCallOptions): Promise<string> {
  const { apiKey, messages, maxTokens = 8192 } = options;

  const systemInstruction = messages
    .filter(m => m.role === "system")
    .map(m => m.content)
    .join("\n\n");

  const contents = messages
    .filter(m => m.role !== "system")
    .map(m => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

  const body: Record<string, unknown> = {
    contents,
    generationConfig: { maxOutputTokens: maxTokens, temperature: 0.7 },
  };
  if (systemInstruction) {
    body.systemInstruction = { parts: [{ text: systemInstruction }] };
  }

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    let errorMessage = `Gemini API error: ${response.status}`;
    try {
      const errorJson = JSON.parse(errorText);
      if (errorJson.error?.message) errorMessage = errorJson.error.message;
    } catch { /* ignore */ }
    if (response.status === 400) throw new Error(`API Key 无效或请求格式错误: ${errorMessage}`);
    if (response.status === 403) throw new Error(`API Key 权限不足，请检查是否启用了 Gemini API: ${errorMessage}`);
    if (response.status === 429) throw new Error(`API 调用频率超限，请稍后重试: ${errorMessage}`);
    throw new Error(errorMessage);
  }

  const result = await response.json();
  const parts = result.candidates?.[0]?.content?.parts;
  if (!parts || parts.length === 0) throw new Error("Gemini API 返回内容为空");
  return parts.map((p: { text?: string }) => p.text || "").join("");
}

/**
 * Unified LLM call - routes to the correct provider
 */
export async function callLLMProvider(options: LLMCallOptions): Promise<string> {
  if (options.provider === "gemini") {
    return callGeminiProvider(options);
  }
  return callOpenAICompatible(options);
}

/**
 * Validate an API key by making a lightweight test call
 */
export async function validateProviderKey(
  provider: LLMProvider,
  apiKey: string
): Promise<{ valid: boolean; error?: string }> {
  try {
    if (provider === "gemini") {
      const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;
      const response = await fetch(url);
      if (response.ok) return { valid: true };
      const errorText = await response.text();
      let errorMessage = "API Key 验证失败";
      try {
        const errorJson = JSON.parse(errorText);
        if (errorJson.error?.message) errorMessage = errorJson.error.message;
      } catch { /* ignore */ }
      return { valid: false, error: errorMessage };
    }

    // For OpenAI-compatible providers, make a minimal chat call
    const config = PROVIDER_CONFIGS[provider];
    const testMessages: LLMMessage[] = [
      { role: "user", content: "Reply with just: OK" },
    ];
    await callOpenAICompatible({
      provider,
      apiKey,
      messages: testMessages,
      maxTokens: 10,
    });
    return { valid: true };
  } catch (error: any) {
    return { valid: false, error: error.message || "验证失败" };
  }
}
