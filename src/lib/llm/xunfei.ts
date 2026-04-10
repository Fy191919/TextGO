import { xunfeiApiKey } from '$lib/stores.svelte';
import type { LLMClient } from './base';
import { fetch } from '@tauri-apps/plugin-http';
import type {
  ChatCompletionChunk,
  ChatCompletionCreateParamsBase as ChatCompletionParams
} from 'openai/resources/chat/completions';
import { Stream } from 'openai/streaming';

/**
 * 讯飞星火大模型 REST API client.
 *
 * https://www.xfyun.cn/doc/spark/Web.html
 */
export class XunfeiClient implements LLMClient {
  protected abortController: AbortController | null = null;
  protected baseUrl: string;
  protected apiKey: string;

  constructor() {
    const apiKey = xunfeiApiKey.current;
    if (!apiKey) {
      throw new Error('讯飞 API key is not set');
    }
    this.baseUrl = 'https://maas-api.cn-huabei-1.xf-yun.com/v2';
    this.apiKey = apiKey;
  }

  async *chat(request: ChatCompletionParams): AsyncIterable<string> {
    this.abortController = new AbortController();

    try {
      // 处理讯飞 API 认证
      const authHeader = this.generateAuthHeader();

      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          Origin: 'http://localhost',
          'Content-Type': 'application/json',
          'Authorization': authHeader
        },
        body: JSON.stringify({
          stream: true,
          model: request.model,
          messages: request.messages,
          max_tokens: request.max_tokens,
          temperature: request.temperature,
          top_p: request.top_p
        }),
        signal: this.abortController.signal
      });

      if (!response.ok) {
        const responseText = await response.text();
        throw new Error(this.errorMessage(response.status, responseText));
      }
      if (!response.body) {
        throw new Error('response body is empty');
      }

      // 处理流式响应
      const stream = Stream.fromSSEResponse<ChatCompletionChunk>(response, this.abortController);
      for await (const chunk of stream) {
        yield chunk.choices[0]?.delta.content || '';
      }
    } catch (error) {
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          throw error;
        }
        throw new Error(`request failed: ${error.message}`, { cause: error });
      }
      throw error;
    } finally {
      this.abortController = null;
    }
  }

  abort(): void {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
  }

  /**
   * 生成讯飞 API 认证头
   */
  private generateAuthHeader(): string {
    // 讯飞 API Key 格式: app_id:api_key
    // 这里简单处理，实际可能需要更复杂的认证逻辑
    return `Bearer ${this.apiKey}`;
  }

  private errorMessage(httpStatus: number, responseText: string): string {
    try {
      const response = JSON.parse(responseText);
      if (response?.message) {
        return `${httpStatus} - ${response.message}`;
      }
      if (response?.error?.message) {
        return `${httpStatus} - ${response.error.message}`;
      }
    } catch {
      // ignore JSON parse errors
    }
    return `${httpStatus}${!responseText || /<html/i.test(responseText) ? '' : ` - ${responseText}`}`;
  }
}
