export interface ArticleCleanSettings {
  providers: {
    openai: { enabled: boolean; apiKey: string; model: string };
    claude: { enabled: boolean; apiKey: string; model: string };
    gemini: { enabled: boolean; apiKey: string; model: string };
  };
  defaultProvider: 'openai' | 'claude' | 'gemini';
  showCostWarning: boolean;
  showPreview: boolean;
  preserveElements: string[];
  customPrompt?: string;
  contentType: 'news' | 'blog' | 'academic' | 'general';
  translateEnabled: boolean;
  targetLanguage: string;
  usageStats?: UsageStats;
}

export interface UsageStats {
  totalRequests: number;
  totalTokens: number;
  totalCost: number;
  byProvider: {
    [key: string]: {
      requests: number;
      tokens: number;
      cost: number;
    };
  };
}

export interface CleanOptions {
  preserveElements: string[];
  language?: string;
  contentType?: string;
  customPrompt?: string;
}

export interface CleanResult {
  success: boolean;
  cleanedContent: string;
  error?: string;
  tokensUsed?: number;
  cost?: number;
}

export interface CostEstimate {
  estimatedTokens: number;
  estimatedCost: number;
  currency: string;
}

export interface SectionInfo {
  found: boolean;
  start: number;
  end: number;
  heading: string;
  content: string;
}
