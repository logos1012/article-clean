import { App, PluginSettingTab, Setting } from 'obsidian';
import ArticleCleanPlugin from '../main';

export class ArticleCleanSettingTab extends PluginSettingTab {
  plugin: ArticleCleanPlugin;

  constructor(app: App, plugin: ArticleCleanPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    containerEl.createEl('h2', { text: 'Article-Clean 설정' });

    // OpenAI 설정
    containerEl.createEl('h3', { text: 'OpenAI' });

    new Setting(containerEl)
      .setName('OpenAI API 키')
      .setDesc('OpenAI API 키를 입력하세요.')
      .addText(text => text
        .setPlaceholder('sk-...')
        .setValue(this.plugin.settings.providers.openai.apiKey)
        .onChange(async (value) => {
          this.plugin.settings.providers.openai.apiKey = value;
          await this.plugin.saveSettings();
          this.plugin.initializeProviders();
        }));

    new Setting(containerEl)
      .setName('OpenAI 모델')
      .setDesc('사용할 OpenAI 모델을 선택하세요.')
      .addText(text => text
        .setPlaceholder('gpt-4o')
        .setValue(this.plugin.settings.providers.openai.model)
        .onChange(async (value) => {
          this.plugin.settings.providers.openai.model = value;
          await this.plugin.saveSettings();
        }));

    // Claude 설정
    containerEl.createEl('h3', { text: 'Claude' });

    new Setting(containerEl)
      .setName('Claude API 키')
      .setDesc('Anthropic Claude API 키를 입력하세요.')
      .addText(text => text
        .setPlaceholder('sk-ant-...')
        .setValue(this.plugin.settings.providers.claude.apiKey)
        .onChange(async (value) => {
          this.plugin.settings.providers.claude.apiKey = value;
          await this.plugin.saveSettings();
          this.plugin.initializeProviders();
        }));

    new Setting(containerEl)
      .setName('Claude 모델')
      .setDesc('사용할 Claude 모델을 선택하세요.')
      .addText(text => text
        .setPlaceholder('claude-3-5-sonnet-20241022')
        .setValue(this.plugin.settings.providers.claude.model)
        .onChange(async (value) => {
          this.plugin.settings.providers.claude.model = value;
          await this.plugin.saveSettings();
        }));

    // Gemini 설정
    containerEl.createEl('h3', { text: 'Gemini' });

    new Setting(containerEl)
      .setName('Gemini API 키')
      .setDesc('Google Gemini API 키를 입력하세요.')
      .addText(text => text
        .setPlaceholder('...')
        .setValue(this.plugin.settings.providers.gemini.apiKey)
        .onChange(async (value) => {
          this.plugin.settings.providers.gemini.apiKey = value;
          await this.plugin.saveSettings();
          this.plugin.initializeProviders();
        }));

    new Setting(containerEl)
      .setName('Gemini 모델')
      .setDesc('사용할 Gemini 모델을 선택하세요.')
      .addText(text => text
        .setPlaceholder('gemini-pro')
        .setValue(this.plugin.settings.providers.gemini.model)
        .onChange(async (value) => {
          this.plugin.settings.providers.gemini.model = value;
          await this.plugin.saveSettings();
        }));

    // 일반 설정
    containerEl.createEl('h3', { text: '일반 설정' });

    new Setting(containerEl)
      .setName('기본 AI 제공자')
      .setDesc('기본적으로 사용할 AI 제공자를 선택하세요.')
      .addDropdown(dropdown => dropdown
        .addOption('openai', 'OpenAI')
        .addOption('claude', 'Claude')
        .addOption('gemini', 'Gemini')
        .setValue(this.plugin.settings.defaultProvider)
        .onChange(async (value: any) => {
          this.plugin.settings.defaultProvider = value;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName('비용 경고 표시')
      .setDesc('AI 처리 전에 예상 비용을 표시합니다.')
      .addToggle(toggle => toggle
        .setValue(this.plugin.settings.showCostWarning)
        .onChange(async (value) => {
          this.plugin.settings.showCostWarning = value;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName('콘텐츠 유형')
      .setDesc('정리할 콘텐츠의 유형을 선택하세요.')
      .addDropdown(dropdown => dropdown
        .addOption('news', '뉴스')
        .addOption('blog', '블로그')
        .addOption('academic', '학술')
        .addOption('general', '일반')
        .setValue(this.plugin.settings.contentType)
        .onChange(async (value: any) => {
          this.plugin.settings.contentType = value;
          await this.plugin.saveSettings();
        }));
  }
}
