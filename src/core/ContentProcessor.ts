import { App } from 'obsidian';

export class ContentProcessor {
  constructor(private app: App) {}

  validateSelection(selectedText: string): boolean {
    return selectedText && selectedText.trim().length > 0;
  }

  getMinimumSelectionLength(): number {
    return 10; // 최소 10자 이상 선택되어야 함
  }
}
