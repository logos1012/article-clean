import Anthropic from '@anthropic-ai/sdk';
import { AIProvider } from './AIProvider';
import { CleanOptions, CleanResult, CostEstimate } from '../types';
import { PromptManager } from './PromptManager';

export class ClaudeProvider implements AIProvider {
  name = 'Claude';
  modelId: string;
  private client: Anthropic;
  private promptManager: PromptManager;

  constructor(apiKey: string, modelId: string = 'claude-3-5-sonnet-20241022') {
    this.modelId = modelId;
    this.client = new Anthropic({ apiKey });
    this.promptManager = new PromptManager();
  }

  async clean(content: string, options: CleanOptions): Promise<CleanResult> {
    try {
      const prompt = this.promptManager.buildPrompt(content, options);
      const systemPrompt = this.promptManager.getSystemPrompt(options);

      const response = await (this.client as any).messages.create({
        model: this.modelId,
        max_tokens: 4096,
        system: systemPrompt,
        messages: [
          { role: 'user', content: prompt }
        ],
      });

      const text = response.content[0].type === 'text'
        ? response.content[0].text
        : '';

      const tokensUsed = response.usage.input_tokens + response.usage.output_tokens;

      return {
        success: true,
        cleanedContent: text,
        tokensUsed,
        cost: this.calculateCost(response.usage.input_tokens, response.usage.output_tokens)
      };
    } catch (error: any) {
      return {
        success: false,
        cleanedContent: '',
        error: error.message || '알 수 없는 오류가 발생했습니다.'
      };
    }
  }

  async estimateCost(content: string): Promise<CostEstimate> {
    const inputTokens = Math.ceil(content.length / 4);
    const outputTokens = inputTokens;
    const totalTokens = inputTokens + outputTokens;

    return {
      estimatedTokens: totalTokens,
      estimatedCost: this.calculateCost(inputTokens, outputTokens),
      currency: 'USD'
    };
  }

  private calculateCost(inputTokens: number, outputTokens: number): number {
    // Claude 3.5 Sonnet: $3 / 1M input, $15 / 1M output
    return (inputTokens / 1_000_000) * 3 + (outputTokens / 1_000_000) * 15;
  }
}
