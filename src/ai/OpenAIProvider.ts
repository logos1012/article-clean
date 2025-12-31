import OpenAI from 'openai';
import { AIProvider } from './AIProvider';
import { CleanOptions, CleanResult, CostEstimate } from '../types';
import { PromptManager } from './PromptManager';

export class OpenAIProvider implements AIProvider {
  name = 'OpenAI';
  modelId: string;
  private client: OpenAI;
  private promptManager: PromptManager;

  constructor(apiKey: string, modelId: string = 'gpt-4o') {
    this.modelId = modelId;
    this.client = new OpenAI({
      apiKey,
      dangerouslyAllowBrowser: true
    });
    this.promptManager = new PromptManager();
  }

  async clean(content: string, options: CleanOptions): Promise<CleanResult> {
    try {
      const prompt = this.promptManager.buildPrompt(content, options);
      const systemPrompt = this.promptManager.getSystemPrompt(options);

      const response = await this.client.chat.completions.create({
        model: this.modelId,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt }
        ],
        temperature: 0.3,
      });

      const cleanedContent = response.choices[0].message.content || '';
      const tokensUsed = response.usage?.total_tokens || 0;

      return {
        success: true,
        cleanedContent,
        tokensUsed,
        cost: this.calculateCost(tokensUsed)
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
    // 간단한 추정: 4 chars ≈ 1 token
    const inputTokens = Math.ceil(content.length / 4);
    const outputTokens = inputTokens; // 출력도 비슷하다고 가정
    const totalTokens = inputTokens + outputTokens;

    return {
      estimatedTokens: totalTokens,
      estimatedCost: this.calculateCost(totalTokens),
      currency: 'USD'
    };
  }

  private calculateCost(tokens: number): number {
    // GPT-4o: $2.50 / 1M input, $10.00 / 1M output
    // 평균: $6.25 / 1M tokens
    return (tokens / 1_000_000) * 6.25;
  }
}
