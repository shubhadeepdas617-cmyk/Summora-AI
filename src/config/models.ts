export interface GroqModelConfig {
  id: string;
  name: string;
  description: string;
  badge?: string;
  speed: string;
}

export const GROQ_MODELS: Record<string, GroqModelConfig> = {
  'openai/gpt-oss-120b': {
    id: 'openai/gpt-oss-120b',
    name: '120B High-Intelligence',
    description: 'High intelligence & deep comprehension',
    badge: 'Default',
    speed: '~250 tokens/sec',
  },
  'openai/gpt-oss-20b': {
    id: 'openai/gpt-oss-20b',
    name: '20B Balanced',
    description: 'Fast & balanced reasoning',
    badge: 'Balanced',
    speed: '~500 tokens/sec',
  },
  'llama-3.1-8b-instant': {
    id: 'llama-3.1-8b-instant',
    name: '8B Ultra-Fast',
    description: 'Ultra-fast lightweight summarization',
    badge: 'Fast',
    speed: '~800 tokens/sec',
  },
};

export const DEFAULT_MODEL = 'openai/gpt-oss-120b';
export const AVAILABLE_MODELS = Object.values(GROQ_MODELS);

/**
 * Resolves the model to use:
 * 1. If requested model is valid in GROQ_MODELS, uses it.
 * 2. If requested model is deprecated (e.g. llama-3.3-70b-versatile) or invalid,
 *    checks process.env.GROQ_MODEL.
 * 3. Falls back to DEFAULT_MODEL (openai/gpt-oss-120b).
 */
export function resolveModel(requestedModel?: string): string {
  if (requestedModel && GROQ_MODELS[requestedModel]) {
    return requestedModel;
  }

  const serverEnvModel = typeof process !== 'undefined' ? process.env?.GROQ_MODEL?.trim() : undefined;
  if (serverEnvModel && serverEnvModel !== 'llama-3.3-70b-versatile' && GROQ_MODELS[serverEnvModel]) {
    return serverEnvModel;
  }

  return DEFAULT_MODEL;
}

/**
 * Normalizes and formats AI API errors into user-friendly messages without leaking provider names.
 */
export function formatGroqError(
  err: any,
  attemptedModel: string
): { status: number; message: string } {
  const status = err?.status || 500;
  const rawMessage: string = (err?.error?.message || err?.message || '').toString();
  const errorCode: string = (err?.error?.code || err?.code || '').toString();
  const lowerMsg = rawMessage.toLowerCase();

  if (rawMessage.includes('GROQ_API_KEY is not configured')) {
    return {
      status: 500,
      message: 'AI service API key is missing. Please configure GROQ_API_KEY in your server environment.',
    };
  }

  // Model not found or deprecated
  if (
    status === 404 ||
    errorCode === 'model_not_found' ||
    lowerMsg.includes('model_not_found') ||
    lowerMsg.includes('does not exist') ||
    lowerMsg.includes('model not found') ||
    lowerMsg.includes('deprecated') ||
    lowerMsg.includes('decommissioned') ||
    lowerMsg.includes('not have access to it')
  ) {
    return {
      status: 404,
      message: `The selected AI model is not available or has been deprecated. Please select "120B High-Intelligence" (Default).`,
    };
  }

  // Rate limit
  if (status === 429 || errorCode === 'rate_limit_exceeded' || lowerMsg.includes('rate limit')) {
    return {
      status: 429,
      message: 'API rate limit reached. Please wait a few seconds or switch to a faster model in the model selector.',
    };
  }

  // Invalid API key
  if (status === 401 || lowerMsg.includes('invalid api key') || lowerMsg.includes('unauthorized')) {
    return {
      status: 401,
      message: 'Invalid API key. Please check your credentials in the server environment.',
    };
  }

  // Context window or token limits
  if (lowerMsg.includes('context_length_exceeded') || lowerMsg.includes('maximum context length')) {
    return {
      status: 400,
      message: 'Document exceeds the maximum context length. Try summarizing in chunks or choosing a model with a larger context window.',
    };
  }

  return {
    status,
    message: rawMessage || 'An unexpected error occurred while processing the request.',
  };
}
