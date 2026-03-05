/**
 * Gemini API integration module
 * Uses user's own API key (BYOK model)
 */

export interface GeminiMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface GeminiGenerateOptions {
  apiKey: string;
  messages: GeminiMessage[];
  maxTokens?: number;
}

/**
 * Convert OpenAI-style messages to Gemini API format
 */
function convertToGeminiFormat(messages: GeminiMessage[]) {
  const systemInstruction = messages
    .filter((m) => m.role === "system")
    .map((m) => m.content)
    .join("\n\n");

  const contents = messages
    .filter((m) => m.role !== "system")
    .map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

  return { systemInstruction, contents };
}

/**
 * Call Gemini API with user's API key
 */
export async function callGemini(options: GeminiGenerateOptions): Promise<string> {
  const { apiKey, messages, maxTokens = 8192 } = options;

  const { systemInstruction, contents } = convertToGeminiFormat(messages);

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

  const body: Record<string, unknown> = {
    contents,
    generationConfig: {
      maxOutputTokens: maxTokens,
      temperature: 0.7,
    },
  };

  if (systemInstruction) {
    body.systemInstruction = {
      parts: [{ text: systemInstruction }],
    };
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
      if (errorJson.error?.message) {
        errorMessage = errorJson.error.message;
      }
    } catch {
      errorMessage += ` - ${errorText.slice(0, 200)}`;
    }

    if (response.status === 400) {
      throw new Error(`API Key无效或请求格式错误: ${errorMessage}`);
    }
    if (response.status === 403) {
      throw new Error(`API Key权限不足，请检查是否启用了Gemini API: ${errorMessage}`);
    }
    if (response.status === 429) {
      throw new Error(`API调用频率超限，请稍后重试: ${errorMessage}`);
    }
    throw new Error(errorMessage);
  }

  const result = await response.json();

  // Extract text from Gemini response
  const candidates = result.candidates;
  if (!candidates || candidates.length === 0) {
    throw new Error("Gemini API返回为空，可能是内容安全策略拦截");
  }

  const parts = candidates[0].content?.parts;
  if (!parts || parts.length === 0) {
    throw new Error("Gemini API返回内容为空");
  }

  return parts.map((p: { text?: string }) => p.text || "").join("");
}

/**
 * Validate a Gemini API key by making a lightweight test call
 */
export async function validateGeminiKey(apiKey: string): Promise<{ valid: boolean; error?: string }> {
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;
    const response = await fetch(url);

    if (response.ok) {
      return { valid: true };
    }

    const errorText = await response.text();
    let errorMessage = "API Key验证失败";

    try {
      const errorJson = JSON.parse(errorText);
      if (errorJson.error?.message) {
        errorMessage = errorJson.error.message;
      }
    } catch {
      // ignore parse error
    }

    return { valid: false, error: errorMessage };
  } catch (error: any) {
    return { valid: false, error: `网络错误: ${error.message}` };
  }
}
