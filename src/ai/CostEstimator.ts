import { App, Modal } from 'obsidian';
import { AIProvider } from './AIProvider';

export class CostEstimator {
  constructor(private app: App) {}

  async showCostWarning(provider: AIProvider, content: string): Promise<boolean> {
    const estimate = await provider.estimateCost(content);

    return new Promise((resolve) => {
      const modal = new Modal(this.app);
      modal.titleEl.setText('API 비용 확인');

      modal.contentEl.createEl('p', {
        text: `AI 제공자: ${provider.name} (${provider.modelId})`
      });

      modal.contentEl.createEl('p', {
        text: `예상 토큰: ${estimate.estimatedTokens.toLocaleString()}개`
      });

      modal.contentEl.createEl('p', {
        text: `예상 비용: $${estimate.estimatedCost.toFixed(4)} ${estimate.currency}`
      });

      const buttonDiv = modal.contentEl.createDiv({ cls: 'modal-button-container' });

      buttonDiv.createEl('button', { text: '취소' })
        .addEventListener('click', () => {
          modal.close();
          resolve(false);
        });

      const continueBtn = buttonDiv.createEl('button', { text: '계속', cls: 'mod-cta' });
      continueBtn.addEventListener('click', () => {
        modal.close();
        resolve(true);
      });

      modal.open();
    });
  }
}
