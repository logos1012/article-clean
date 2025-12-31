import { UsageStats } from '../types';
import ArticleCleanPlugin from '../main';

export class UsageTracker {
  private stats: UsageStats;

  constructor(private plugin: ArticleCleanPlugin) {
    this.stats = plugin.settings.usageStats || this.getEmptyStats();
  }

  track(provider: string, tokens: number, cost: number) {
    this.stats.totalRequests++;
    this.stats.totalTokens += tokens;
    this.stats.totalCost += cost;

    if (!this.stats.byProvider[provider]) {
      this.stats.byProvider[provider] = { requests: 0, tokens: 0, cost: 0 };
    }

    this.stats.byProvider[provider].requests++;
    this.stats.byProvider[provider].tokens += tokens;
    this.stats.byProvider[provider].cost += cost;

    this.plugin.settings.usageStats = this.stats;
    this.plugin.saveSettings();
  }

  getStats(): UsageStats {
    return this.stats;
  }

  reset() {
    this.stats = this.getEmptyStats();
    this.plugin.settings.usageStats = this.stats;
    this.plugin.saveSettings();
  }

  private getEmptyStats(): UsageStats {
    return {
      totalRequests: 0,
      totalTokens: 0,
      totalCost: 0,
      byProvider: {}
    };
  }
}
