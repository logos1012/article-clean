import { GoogleGenerativeAI } from '@google/generative-ai';
import { AIProvider } from './AIProvider';
import { CleanOptions, CleanResult, CostEstimate } from '../types';
import { PromptManager } from './PromptManager';

export class GeminiProvider implements AIProvider {
  name = 'Gemini';
  modelId: string;
  private client: GoogleGenerativeAI;
  private promptManager: PromptManager;

  constructor(apiKey: string, modelId: string = 'gemini-pro') {
    this.modelId = modelId;
    this.client = new GoogleGenerativeAI(apiKey);
    this.promptManager = new PromptManager();
  }

  async clean(content: string, options: CleanOptions): Promise<CleanResult> {
    try {
      const model = this.client.getGenerativeModel({ model: this.modelId });
      const systemPrompt = this.promptManager.getSystemPrompt(options);
      const prompt = this.promptManager.buildPrompt(content, options);
      const fullPrompt = systemPrompt + '\n\n' + prompt;

      const result = await model.generateContent(fullPrompt);
      const response = await result.response;
      const text = response.text();

      return {
        success: true,
        cleanedContent: text,
        tokensUsed: (response as any).usageMetadata?.totalTokenCount,
        cost: 0 // Gemini Pro는 현재 무료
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
    const tokens = Math.ceil(content.length / 4) * 2;
    return {
      estimatedTokens: tokens,
      estimatedCost: 0,
      currency: 'USD'
    };
  }
}
