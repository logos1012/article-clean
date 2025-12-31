import { App, Notice, TFile } from 'obsidian';

export class UndoManager {
  private history: Map<string, string> = new Map();

  saveState(filePath: string, content: string) {
    this.history.set(filePath, content);
  }

  async undo(app: App): Promise<boolean> {
    const activeFile = app.workspace.getActiveFile();
    if (!activeFile) {
      new Notice('활성 파일이 없습니다.', 3000);
      return false;
    }

    const originalContent = this.history.get(activeFile.path);
    if (!originalContent) {
      new Notice('실행 취소할 내용이 없습니다.', 3000);
      return false;
    }

    await app.vault.modify(activeFile, originalContent);
    this.history.delete(activeFile.path);
    new Notice('실행 취소 완료', 3000);
    return true;
  }

  clear() {
    this.history.clear();
  }
}
