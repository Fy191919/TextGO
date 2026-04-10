import { zhipuApiKey } from '$lib/stores.svelte';
import type { LLMClient } from './base';
import { fetch } from '@tauri-apps/plugin-http';
import type {
  ChatCompletionChunk,
  ChatCompletionCreateParamsBase as ChatCompletionParams
} from 'openai/resources/chat/completions';
import { Stream } from 'openai/streaming';

/**
 * 智谱清言 REST API client.
 *
 * https://docs.bigmodel.cn/api-reference/%E6%A8%A1%E5%9E%8B-api/%E5%AF%B9%E8%AF%9D%E8%A1%A5%E5%85%A8
 */
export class ZhipuClient implements LLMClient {
  protected abortController: AbortController | null = null;
  protected baseUrl: string;
  protected apiKey: string;

  constructor() {
    const apiKey = zhipuApiKey.current;
    if (!apiKey) {
      throw new Error('智谱清言 API key is not set');
    }
    this.baseUrl = 'https://open.bigmodel.cn/api/paas/v4';
    this.apiKey = apiKey;
  }

  async *chat(request: ChatCompletionParams): AsyncIterable<string> {
    this.abortController = new AbortController();

    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          Origin: 'http://localhost',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`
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

  private errorMessage(httpStatus: number, responseText: string): string {
    try {
      const response = JSON.parse(responseText);
      if (response?.error?.message) {
        return `${httpStatus} - ${response.error.message}`;
      }
    } catch {
      // ignore JSON parse errors
    }
    return `${httpStatus}${!responseText || /<html/i.test(responseText) ? '' : ` - ${responseText}`}`;
  }
}
