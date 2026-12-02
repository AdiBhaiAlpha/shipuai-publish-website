export const config = {
  runtime: 'edge'
};

interface ChatMessageInput {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

interface ChatRequestBody {
  messages: ChatMessageInput[];
  model?: string;
  temperature?: number;
  maxTokens?: number;
  systemPrompt?: string;
  customApiKey?: string;
}

const ENDPOINT_URL = 'https://openrouter.ai/api/v1/chat/completions';
const UNDER_DEV_MESSAGE = 'This app is under development for a better experience.';

export default async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type'
      }
    });
  }

  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  let body: ChatRequestBody;
  try {
    body = (await req.json()) as ChatRequestBody;
  } catch {
    return Response.json({ error: UNDER_DEV_MESSAGE, retryable: false }, { status: 400 });
  }

  const envKey = (process.env.OPENROUTER_API_KEY || '').trim();
  const customKey = (body.customApiKey || '').trim();
  const apiKey =
    customKey && customKey !== 'your_openrouter_api_key_here'
      ? customKey
      : envKey && envKey !== 'your_openrouter_api_key_here'
        ? envKey
        : '';

  if (!apiKey) {
    return Response.json(
      { error: UNDER_DEV_MESSAGE, code: 'AUTHENTICATION_FAILED', retryable: false },
      { status: 401 }
    );
  }

  const payloadMessages: ChatMessageInput[] = [];
  if (body.systemPrompt && body.systemPrompt.trim()) {
    payloadMessages.push({ role: 'system', content: body.systemPrompt });
  }
  if (Array.isArray(body.messages)) {
    for (const msg of body.messages) {
      if (msg && typeof msg.content === 'string' && msg.role) {
        payloadMessages.push({
          role: msg.role,
          content: msg.content
        });
      }
    }
  }

  const temperature =
    typeof body.temperature === 'number'
      ? Math.min(2.0, Math.max(0.0, body.temperature))
      : 0.7;
  const maxTokens =
    typeof body.maxTokens === 'number'
      ? Math.min(32768, Math.max(64, Math.floor(body.maxTokens)))
      : 2048;

  try {
    const upstream = await fetch(ENDPOINT_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'HTTP-Referer': 'https://shipuai.app',
        'X-Title': 'ShiPu AI'
      },
      body: JSON.stringify({
        model: (body.model || '').trim() || 'openrouter/free',
        messages: payloadMessages,
        stream: true,
        temperature,
        max_tokens: maxTokens
      })
    });

    if (!upstream.ok || !upstream.body) {
      const status = upstream.status;
      if (status === 429) {
        return Response.json(
          {
            error: 'Too many requests right now. Please wait a moment and try again.',
            code: 'RATE_LIMITED',
            retryable: true
          },
          { status: 429 }
        );
      }
      return Response.json(
        {
          error: UNDER_DEV_MESSAGE,
          code: status === 401 || status === 403 ? 'AUTHENTICATION_FAILED' : 'SERVER_ERROR',
          retryable: false
        },
        { status }
      );
    }

    return new Response(upstream.body, {
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive'
      }
    });
  } catch {
    return Response.json(
      {
        error: 'Unable to connect right now. Please check your connection.',
        code: 'NETWORK_UNAVAILABLE',
        retryable: true
      },
      { status: 502 }
    );
  }
}
