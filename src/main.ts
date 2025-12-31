import { Notice, Plugin } from 'obsidian';
import { ArticleCleanSettings, CleanOptions } from './types';
import { DEFAULT_SETTINGS } from './settings';
import { ArticleCleanSettingTab } from './ui/SettingsTab';
import { ContentProcessor } from './core/ContentProcessor';
import { UndoManager } from './core/UndoManager';
import { UsageTracker } from './utils/UsageTracker';
import { CostEstimator } from './ai/CostEstimator';
import { AIProvider } from './ai/AIProvider';
import { OpenAIProvider } from './ai/OpenAIProvider';
import { ClaudeProvider } from './ai/ClaudeProvider';
import { GeminiProvider } from './ai/GeminiProvider';

export default class ArticleCleanPlugin extends Plugin {
  settings!: ArticleCleanSettings;
  contentProcessor!: ContentProcessor;
  undoManager!: UndoManager;
  usageTracker!: UsageTracker;
  costEstimator!: CostEstimator;
  providers!: Map<string, AIProvider>;

  async onload() {
    console.log('Loading Article-Clean plugin');

    await this.loadSettings();

    // 초기화
    this.contentProcessor = new ContentProcessor(this.app);
    this.undoManager = new UndoManager();
    this.usageTracker = new UsageTracker(this);
    this.costEstimator = new CostEstimator(this.app);
    this.providers = new Map();

    // AI 제공자 초기화
    this.initializeProviders();

    // 리본 아이콘 추가
    this.addRibbonIcon('sparkles', '선택된 텍스트 정리 (텍스트를 먼저 선택하세요)', async () => {
      await this.cleanCurrentFile();
    });

    // 명령어 추가
    this.addCommand({
      id: 'article-clean:clean-current',
      name: '선택된 텍스트 정리',
      editorCallback: async (editor, view) => {
        await this.cleanCurrentFile();
      }
    });

    // 실행 취소 명령어
    this.addCommand({
      id: 'article-clean:undo',
      name: '기사 정리 실행 취소',
      callback: async () => {
        await this.undoManager.undo(this.app);
      }
    });

    // 컨텍스트 메뉴 추가 (우클릭 메뉴)
    this.registerEvent(
      this.app.workspace.on('editor-menu', (menu, editor, view) => {
        const selection = editor.getSelection();
        if (selection && selection.trim().length >= this.contentProcessor.getMinimumSelectionLength()) {
          menu.addItem((item) => {
            item
              .setTitle('✨ 선택된 텍스트 정리')
              .setIcon('sparkles')
              .onClick(async () => {
                await this.cleanCurrentFile();
              });
          });
        }
      })
    );

    // 설정 탭 추가
    this.addSettingTab(new ArticleCleanSettingTab(this.app, this));
  }

  onunload() {
    console.log('Unloading Article-Clean plugin');
  }

  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }

  initializeProviders() {
    const { providers } = this.settings;

    // 기존 제공자 초기화
    this.providers.clear();

    if (providers.openai.enabled && providers.openai.apiKey) {
      this.providers.set('openai', new OpenAIProvider(providers.openai.apiKey, providers.openai.model));
      console.log('Article-Clean: OpenAI provider initialized');
    }

    if (providers.claude.enabled && providers.claude.apiKey) {
      this.providers.set('claude', new ClaudeProvider(providers.claude.apiKey, providers.claude.model));
      console.log('Article-Clean: Claude provider initialized');
    }

    if (providers.gemini.enabled && providers.gemini.apiKey) {
      this.providers.set('gemini', new GeminiProvider(providers.gemini.apiKey, providers.gemini.model));
      console.log('Article-Clean: Gemini provider initialized');
    }

    console.log(`Article-Clean: ${this.providers.size} provider(s) initialized`);
  }

  async cleanCurrentFile() {
    // 1. 에디터 가져오기
    const editor = this.app.workspace.activeEditor?.editor;
    if (!editor) {
      new Notice('활성 에디터가 없습니다.');
      return;
    }

    const activeFile = this.app.workspace.getActiveFile();
    if (!activeFile) {
      new Notice('활성 파일이 없습니다.');
      return;
    }

    // 2. 선택된 텍스트 가져오기
    const selectedText = editor.getSelection();
    if (!selectedText || selectedText.trim().length < this.contentProcessor.getMinimumSelectionLength()) {
      new Notice('텍스트를 선택해주세요.\n정리하고 싶은 기사 내용을 드래그하여 선택하세요.', 5000);
      return;
    }

    console.log(`Article-Clean: Processing ${selectedText.length} characters`);

    // 3. AI 제공자 가져오기
    const provider = this.providers.get(this.settings.defaultProvider);
    if (!provider) {
      const providerName = this.settings.defaultProvider === 'openai' ? 'OpenAI'
        : this.settings.defaultProvider === 'claude' ? 'Claude'
        : 'Gemini';
      new Notice(`${providerName} API 키가 설정되지 않았습니다.\n설정에서 API 키를 입력해주세요.`, 5000);
      console.error(`Article-Clean: ${providerName} provider not found. Available providers:`, Array.from(this.providers.keys()));
      return;
    }

    // 4. 비용 경고
    if (this.settings.showCostWarning) {
      const proceed = await this.costEstimator.showCostWarning(provider, selectedText);
      if (!proceed) {
        return;
      }
    }

    // 5. 처리 시작 알림
    const processingNotice = new Notice('기사 정리 중...', 0);

    // 6. AI 처리
    const options: CleanOptions = {
      preserveElements: this.settings.preserveElements,
      contentType: this.settings.contentType,
      customPrompt: this.settings.customPrompt
    };

    const result = await provider.clean(selectedText, options);

    processingNotice.hide();

    if (!result.success) {
      new Notice(`오류: ${result.error}`, 5000);
      return;
    }

    // 7. 원본 저장 (실행 취소용)
    const originalContent = await this.app.vault.read(activeFile);
    this.undoManager.saveState(activeFile.path, originalContent);

    // 8. 선택된 텍스트를 정리된 콘텐츠로 교체
    editor.replaceSelection(result.cleanedContent);

    // 9. 통계 업데이트
    if (result.tokensUsed && result.cost !== undefined) {
      this.usageTracker.track(provider.name, result.tokensUsed, result.cost);
    }

    // 10. 완료 알림
    new Notice('기사 정리 완료!', 3000);
    console.log(`Article-Clean: Successfully cleaned ${selectedText.length} → ${result.cleanedContent.length} characters`);
  }
}
