// src/shared/foundation/types/ai.type.ts

/** AI provider identifiers */
export type AiProviderName =
  | 'openai'
  | 'anthropic'
  | 'gemini'
  | 'local'
  | (string & {});

/** AI model configuration */
export interface AiModelConfig {
  /** Provider identifier */
  provider: AiProviderName;
  /** Model name (e.g., 'gpt-4o', 'claude-sonnet-4-20250514') */
  model: string;
  /** Sampling temperature (0.0 - 2.0) */
  temperature?: number;
  /** Maximum tokens in response */
  maxTokens?: number;
  /** Top-p / nucleus sampling */
  topP?: number;
  /** Request timeout in milliseconds */
  timeout?: number;
}

/** Message in a conversation */
export interface AiMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

/** Request to generate an AI completion */
export interface AiCompletionRequest {
  /** Conversation messages */
  messages: AiMessage[];
  /** Override default model config per-request */
  config?: Partial<AiModelConfig>;
  /** Unique request ID for idempotency/tracing */
  requestId?: string;
}

/** AI completion response */
export interface AiCompletionResponse {
  /** Generated content */
  content: string;
  /** Token usage statistics */
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  /** Model that was used */
  model: string;
  /** Provider-specific finish reason */
  finishReason?: string;
  /** Response latency in milliseconds */
  latencyMs?: number;
}

/** Result of structured data extraction via AI */
export interface AiExtractionResult<T = unknown> {
  success: boolean;
  /** Extracted structured data */
  data?: T;
  /** Confidence score (0.0 - 1.0, provider-dependent) */
  confidence?: number;
  /** Error details if extraction failed */
  error?: string;
}

/** AI provider health status */
export interface AiProviderHealth {
  provider: AiProviderName;
  available: boolean;
  latencyMs?: number;
  error?: string;
}
