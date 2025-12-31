import { ArticleCleanSettings } from './types';

export const DEFAULT_SETTINGS: ArticleCleanSettings = {
  providers: {
    openai: {
      enabled: true,
      apiKey: '',
      model: 'gpt-4o'
    },
    claude: {
      enabled: true,
      apiKey: '',
      model: 'claude-3-5-sonnet-20241022'
    },
    gemini: {
      enabled: true,
      apiKey: '',
      model: 'gemini-pro'
    }
  },
  defaultProvider: 'openai',
  showCostWarning: true,
  showPreview: false,
  preserveElements: ['lists', 'quotes', 'emphasis', 'links', 'images', 'tables', 'code'],
  contentType: 'news',
  translateEnabled: false,
  targetLanguage: 'ko',
};
