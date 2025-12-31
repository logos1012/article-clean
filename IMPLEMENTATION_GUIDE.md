# Article-Clean 구현 가이드

## 📚 개발 시작 전 체크리스트

- [ ] Node.js 18+ 설치
- [ ] npm 또는 pnpm 설치
- [ ] Obsidian 설치
- [ ] OpenAI, Claude, Gemini API 키 발급 (테스트용)
- [ ] Git 저장소 초기화
- [ ] TypeScript 기본 지식 확보
- [ ] Obsidian Plugin API 문서 읽기

---

## 🚀 프로젝트 초기 설정

### 1. 프로젝트 생성

```bash
# 디렉토리 이동
cd "/Users/jake/Library/CloudStorage/GoogleDrive-logos1012@gmail.com/내 드라이브/자동화 작업공간/VibeCoding/Obsidian PlugIn/Article-Clean"

# Git 초기화
git init

# .gitignore 생성
cat > .gitignore << 'EOF'
node_modules/
.DS_Store
*.log
dist/
.env
data.json
EOF

# package.json 생성
npm init -y
```

### 2. 의존성 설치

```bash
# TypeScript 및 빌드 도구
npm install -D typescript esbuild @types/node

# Obsidian API
npm install -D obsidian

# AI SDK
npm install openai @anthropic-ai/sdk @google/generative-ai
```

### 3. TypeScript 설정

**tsconfig.json**:
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "ESNext",
    "lib": ["ES2020", "DOM"],
    "moduleResolution": "node",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "outDir": "./dist",
    "rootDir": "./src",
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules"]
}
```

### 4. 빌드 스크립트

**esbuild.config.js**:
```javascript
const esbuild = require('esbuild');
const process = require('process');

const production = process.argv[2] === 'production';

esbuild.build({
  entryPoints: ['src/main.ts'],
  bundle: true,
  external: ['obsidian', 'electron'],
  format: 'cjs',
  target: 'es2020',
  logLevel: 'info',
  sourcemap: production ? false : 'inline',
  treeShaking: true,
  outfile: 'main.js',
  minify: production,
}).catch(() => process.exit(1));
```

**package.json** 스크립트 추가:
```json
{
  "scripts": {
    "dev": "node esbuild.config.js",
    "build": "node esbuild.config.js production"
  }
}
```

### 5. manifest.json 생성

```json
{
  "id": "article-clean",
  "name": "Article-Clean",
  "version": "1.0.0",
  "minAppVersion": "0.15.0",
  "description": "AI를 활용하여 웹 클리핑 콘텐츠에서 기사 본문만 깔끔하게 추출합니다.",
  "author": "Your Name",
  "authorUrl": "https://yourwebsite.com",
  "isDesktopOnly": false
}
```

---

## 📁 프로젝트 구조 생성

```bash
mkdir -p src/{ui,core,ai,utils,types}
touch src/main.ts
touch src/settings.ts
touch src/ui/{SettingsTab.ts,PreviewModal.ts,NoticeManager.ts}
touch src/core/{ContentProcessor.ts,SectionDetector.ts,UndoManager.ts}
touch src/ai/{AIProvider.ts,OpenAIProvider.ts,ClaudeProvider.ts,GeminiProvider.ts,PromptManager.ts,CostEstimator.ts}
touch src/utils/{LanguageDetector.ts,UsageTracker.ts,Logger.ts}
touch src/types/index.ts
```

---

## 🔨 단계별 구현 가이드

### Phase 1: 기본 플러그인 뼈대 (1-2시간)

#### 1.1 타입 정의 (`src/types/index.ts`)

```typescript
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
```

#### 1.2 기본 설정 (`src/settings.ts`)

```typescript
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
```

#### 1.3 메인 플러그인 (`src/main.ts`)

```typescript
import { Plugin } from 'obsidian';
import { ArticleCleanSettings } from './types';
import { DEFAULT_SETTINGS } from './settings';
import { ArticleCleanSettingTab } from './ui/SettingsTab';

export default class ArticleCleanPlugin extends Plugin {
  settings: ArticleCleanSettings;

  async onload() {
    console.log('Loading Article-Clean plugin');

    await this.loadSettings();

    // 리본 아이콘 추가
    this.addRibbonIcon('sparkles', '기사 본문 정리', async () => {
      await this.cleanCurrentFile();
    });

    // 명령어 추가
    this.addCommand({
      id: 'article-clean:clean-current',
      name: '기사 본문 정리',
      callback: async () => {
        await this.cleanCurrentFile();
      }
    });

    // 실행 취소 명령어
    this.addCommand({
      id: 'article-clean:undo',
      name: '기사 정리 실행 취소',
      callback: () => {
        // TODO: 구현
      }
    });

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

  async cleanCurrentFile() {
    // TODO: 구현
    console.log('cleanCurrentFile called');
  }
}
```

#### 1.4 설정 탭 기본 구조 (`src/ui/SettingsTab.ts`)

```typescript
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
        }));

    // 기본 제공자 선택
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

    // 기타 설정들 추가 (TODO)
  }
}
```

**테스트**: 이 시점에서 빌드하고 Obsidian에서 플러그인 로드 테스트

```bash
npm run dev
# Obsidian vault의 .obsidian/plugins/article-clean/ 폴더에 복사
# Obsidian에서 플러그인 활성화
```

---

### Phase 2: 섹션 감지 및 콘텐츠 처리 (2-3시간)

#### 2.1 섹션 감지기 (`src/core/SectionDetector.ts`)

```typescript
import { SectionInfo } from '../types';

export class SectionDetector {
  detectSection(content: string): SectionInfo {
    const regex = /^## 본문$/m;
    const match = content.match(regex);

    if (!match || match.index === undefined) {
      return {
        found: false,
        start: -1,
        end: -1,
        heading: '',
        content: ''
      };
    }

    const start = match.index;
    const headingEnd = start + match[0].length;

    // 다음 ## 헤딩 찾기
    const remainingContent = content.substring(headingEnd);
    const nextHeadingRegex = /^##? /m;
    const nextMatch = remainingContent.match(nextHeadingRegex);

    const end = nextMatch && nextMatch.index !== undefined
      ? headingEnd + nextMatch.index
      : content.length;

    const sectionContent = content.substring(headingEnd, end).trim();

    return {
      found: true,
      start,
      end,
      heading: match[0],
      content: sectionContent
    };
  }
}
```

#### 2.2 콘텐츠 처리기 (`src/core/ContentProcessor.ts`)

```typescript
import { App, Notice, TFile } from 'obsidian';
import { SectionDetector } from './SectionDetector';
import { SectionInfo } from '../types';

export class ContentProcessor {
  private sectionDetector: SectionDetector;

  constructor(private app: App) {
    this.sectionDetector = new SectionDetector();
  }

  async processFile(file: TFile): Promise<SectionInfo | null> {
    const content = await this.app.vault.read(file);
    const section = this.sectionDetector.detectSection(content);

    if (!section.found) {
      new Notice('❌ "## 본문" 섹션을 찾을 수 없습니다.');
      return null;
    }

    return section;
  }

  replaceSection(originalContent: string, section: SectionInfo, cleanedContent: string): string {
    const before = originalContent.substring(0, section.start);
    const after = originalContent.substring(section.end);

    return before + section.heading + '\n' + cleanedContent + '\n' + after;
  }
}
```

#### 2.3 메인 플러그인 업데이트

```typescript
// src/main.ts에 추가

import { ContentProcessor } from './core/ContentProcessor';

export default class ArticleCleanPlugin extends Plugin {
  settings: ArticleCleanSettings;
  contentProcessor: ContentProcessor;

  async onload() {
    // ... 기존 코드

    this.contentProcessor = new ContentProcessor(this.app);
  }

  async cleanCurrentFile() {
    const activeFile = this.app.workspace.getActiveFile();
    if (!activeFile) {
      new Notice('활성 파일이 없습니다.');
      return;
    }

    const section = await this.contentProcessor.processFile(activeFile);
    if (!section) {
      return;
    }

    new Notice('✅ 섹션 감지 완료!');
    console.log('섹션 내용:', section.content);

    // TODO: AI 처리
  }
}
```

**테스트**: "## 본문" 섹션이 있는 테스트 노트 생성 후 리본 클릭

---

### Phase 3: AI 제공자 통합 (4-6시간)

#### 3.1 AI 제공자 인터페이스 (`src/ai/AIProvider.ts`)

```typescript
import { CleanOptions, CleanResult, CostEstimate } from '../types';

export interface AIProvider {
  name: string;
  modelId: string;

  clean(content: string, options: CleanOptions): Promise<CleanResult>;
  estimateCost(content: string): Promise<CostEstimate>;
}
```

#### 3.2 프롬프트 관리자 (`src/ai/PromptManager.ts`)

```typescript
import { CleanOptions } from '../types';

export class PromptManager {
  buildPrompt(content: string, options: CleanOptions): string {
    if (options.customPrompt) {
      return options.customPrompt.replace('{content}', content);
    }

    const contentTypeInstructions = this.getContentTypeInstructions(options.contentType || 'general');

    return `다음 웹 클리핑 콘텐츠에서 기사의 제목, 부제목, 본문만 추출해주세요.
광고, 사이드바, 푸터, 네비게이션 등 불필요한 내용은 제거하세요.

${contentTypeInstructions}

보존할 요소: ${options.preserveElements.join(', ')}

원본 콘텐츠:
${content}

정리된 마크다운으로 출력해주세요.`;
  }

  getSystemPrompt(options: CleanOptions): string {
    return `당신은 웹 기사를 정리하는 전문가입니다.
사용자가 제공하는 웹 클리핑 콘텐츠에서 핵심 기사 내용만 추출하고,
광고, 사이드바, 푸터, 관련 기사 링크 등 불필요한 요소는 모두 제거합니다.

다음 마크다운 요소는 반드시 보존합니다:
${options.preserveElements.join(', ')}

출력은 깔끔한 마크다운 형식이어야 합니다.`;
  }

  private getContentTypeInstructions(type: string): string {
    switch (type) {
      case 'news':
        return '뉴스 기사 형식으로 정리하세요. 5W1H를 명확히 하고, 인용구는 정확히 보존하세요.';
      case 'blog':
        return '블로그 포스트 형식으로 정리하세요. 저자의 개성과 어조를 유지하세요.';
      case 'academic':
        return '학술 논문 형식으로 정리하세요. 인용, 참고문헌, 수식, 표, 그림을 정확히 보존하세요.';
      default:
        return '일반 기사 형식으로 정리하세요.';
    }
  }
}
```

#### 3.3 OpenAI 제공자 (`src/ai/OpenAIProvider.ts`)

```typescript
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
        error: error.message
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
```

#### 3.4 Claude 제공자 (`src/ai/ClaudeProvider.ts`)

```typescript
import Anthropic from '@anthropic-ai/sdk';
import { AIProvider } from './AIProvider';
import { CleanOptions, CleanResult, CostEstimate } from '../types';
import { PromptManager } from './PromptManager';

export class ClaudeProvider implements AIProvider {
  name = 'Claude';
  modelId: string;
  private client: Anthropic;
  private promptManager: PromptManager;

  constructor(apiKey: string, modelId: string = 'claude-3-5-sonnet-20241022') {
    this.modelId = modelId;
    this.client = new Anthropic({ apiKey });
    this.promptManager = new PromptManager();
  }

  async clean(content: string, options: CleanOptions): Promise<CleanResult> {
    try {
      const prompt = this.promptManager.buildPrompt(content, options);
      const systemPrompt = this.promptManager.getSystemPrompt(options);

      const response = await this.client.messages.create({
        model: this.modelId,
        max_tokens: 4096,
        system: systemPrompt,
        messages: [
          { role: 'user', content: prompt }
        ],
      });

      const text = response.content[0].type === 'text'
        ? response.content[0].text
        : '';

      const tokensUsed = response.usage.input_tokens + response.usage.output_tokens;

      return {
        success: true,
        cleanedContent: text,
        tokensUsed,
        cost: this.calculateCost(response.usage.input_tokens, response.usage.output_tokens)
      };
    } catch (error: any) {
      return {
        success: false,
        cleanedContent: '',
        error: error.message
      };
    }
  }

  async estimateCost(content: string): Promise<CostEstimate> {
    const inputTokens = Math.ceil(content.length / 4);
    const outputTokens = inputTokens;
    const totalTokens = inputTokens + outputTokens;

    return {
      estimatedTokens: totalTokens,
      estimatedCost: this.calculateCost(inputTokens, outputTokens),
      currency: 'USD'
    };
  }

  private calculateCost(inputTokens: number, outputTokens: number): number {
    // Claude 3.5 Sonnet: $3 / 1M input, $15 / 1M output
    return (inputTokens / 1_000_000) * 3 + (outputTokens / 1_000_000) * 15;
  }
}
```

#### 3.5 Gemini 제공자 (`src/ai/GeminiProvider.ts`)

```typescript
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
        tokensUsed: response.usageMetadata?.totalTokenCount,
        cost: 0 // Gemini Pro는 현재 무료
      };
    } catch (error: any) {
      return {
        success: false,
        cleanedContent: '',
        error: error.message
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
```

---

### Phase 4: 통합 및 UX (3-4시간)

#### 4.1 비용 추정기 (`src/ai/CostEstimator.ts`)

```typescript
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
```

#### 4.2 실행 취소 관리자 (`src/core/UndoManager.ts`)

```typescript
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
    new Notice('✅ 실행 취소 완료', 3000);
    return true;
  }

  clear() {
    this.history.clear();
  }
}
```

#### 4.3 사용량 추적기 (`src/utils/UsageTracker.ts`)

```typescript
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
```

#### 4.4 메인 플러그인 최종 통합

```typescript
// src/main.ts 최종 버전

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
  settings: ArticleCleanSettings;
  contentProcessor: ContentProcessor;
  undoManager: UndoManager;
  usageTracker: UsageTracker;
  costEstimator: CostEstimator;
  providers: Map<string, AIProvider>;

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
    this.addRibbonIcon('sparkles', '기사 본문 정리', async () => {
      await this.cleanCurrentFile();
    });

    // 명령어 추가
    this.addCommand({
      id: 'article-clean:clean-current',
      name: '기사 본문 정리',
      callback: async () => {
        await this.cleanCurrentFile();
      }
    });

    this.addCommand({
      id: 'article-clean:undo',
      name: '기사 정리 실행 취소',
      callback: async () => {
        await this.undoManager.undo(this.app);
      }
    });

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

    if (providers.openai.enabled && providers.openai.apiKey) {
      this.providers.set('openai', new OpenAIProvider(providers.openai.apiKey, providers.openai.model));
    }

    if (providers.claude.enabled && providers.claude.apiKey) {
      this.providers.set('claude', new ClaudeProvider(providers.claude.apiKey, providers.claude.model));
    }

    if (providers.gemini.enabled && providers.gemini.apiKey) {
      this.providers.set('gemini', new GeminiProvider(providers.gemini.apiKey, providers.gemini.model));
    }
  }

  async cleanCurrentFile() {
    const activeFile = this.app.workspace.getActiveFile();
    if (!activeFile) {
      new Notice('활성 파일이 없습니다.');
      return;
    }

    // 1. 섹션 감지
    const section = await this.contentProcessor.processFile(activeFile);
    if (!section) {
      return;
    }

    // 2. AI 제공자 가져오기
    const provider = this.providers.get(this.settings.defaultProvider);
    if (!provider) {
      new Notice(`❌ ${this.settings.defaultProvider} API 키가 설정되지 않았습니다.`);
      return;
    }

    // 3. 비용 경고
    if (this.settings.showCostWarning) {
      const proceed = await this.costEstimator.showCostWarning(provider, section.content);
      if (!proceed) {
        return;
      }
    }

    // 4. 처리 시작 알림
    const processingNotice = new Notice('기사 정리 중...', 0);

    // 5. AI 처리
    const options: CleanOptions = {
      preserveElements: this.settings.preserveElements,
      contentType: this.settings.contentType,
      customPrompt: this.settings.customPrompt
    };

    const result = await provider.clean(section.content, options);

    processingNotice.hide();

    if (!result.success) {
      new Notice(`❌ 오류: ${result.error}`, 5000);
      return;
    }

    // 6. 원본 저장 (실행 취소용)
    const originalContent = await this.app.vault.read(activeFile);
    this.undoManager.saveState(activeFile.path, originalContent);

    // 7. 콘텐츠 교체
    const newContent = this.contentProcessor.replaceSection(originalContent, section, result.cleanedContent);
    await this.app.vault.modify(activeFile, newContent);

    // 8. 통계 업데이트
    if (result.tokensUsed && result.cost !== undefined) {
      this.usageTracker.track(provider.name, result.tokensUsed, result.cost);
    }

    // 9. 완료 알림
    new Notice('✅ 기사 정리 완료!', 3000);
  }
}
```

---

## 🧪 테스트 가이드

### 테스트 노트 준비

```markdown
# 테스트 기사

## 본문

[광고] 최고의 제품을 지금 만나보세요!

서울 - 오늘 새로운 기술이 발표되었습니다.

이 기술은 혁신적인 방법으로 문제를 해결합니다.

관련 기사:
- 링크 1
- 링크 2

[광고] 구독하세요!

연락처: contact@example.com
```

### 수동 테스트 체크리스트

- [ ] 플러그인 로드 성공
- [ ] 리본 아이콘 표시
- [ ] 설정 탭 열림
- [ ] API 키 입력 및 저장
- [ ] "## 본문" 섹션 감지
- [ ] 비용 경고 모달 표시
- [ ] AI 처리 성공
- [ ] 콘텐츠 교체 성공
- [ ] 실행 취소 성공
- [ ] 통계 업데이트

---

## 🚀 배포 준비

### 1. 최종 빌드

```bash
npm run build
```

### 2. 배포 파일 확인

- `main.js`
- `manifest.json`
- `styles.css` (필요시)

### 3. README.md 작성

```markdown
# Article-Clean

AI를 활용하여 웹 클리핑 콘텐츠에서 기사 본문만 깔끔하게 추출하는 Obsidian 플러그인입니다.

## 기능

- ✨ AI 기반 콘텐츠 정리
- 🤖 OpenAI, Claude, Gemini 지원
- 💰 비용 추정 및 추적
- ⏮️ 실행 취소 기능

## 설치

1. Obsidian 설정 → Community plugins → Browse
2. "Article-Clean" 검색
3. Install → Enable

## 사용법

1. 웹 클리퍼로 기사 가져오기
2. "## 본문" 섹션 확인
3. 리본 아이콘(✨) 클릭 또는 명령어 실행
4. AI가 자동으로 정리

## 설정

- OpenAI / Claude / Gemini API 키 필요
- 기본 AI 제공자 선택
- 커스텀 프롬프트 설정 가능

## 라이선스

MIT
```

### 4. GitHub Release

1. Git 태그 생성: `git tag 1.0.0`
2. GitHub에 푸시: `git push origin 1.0.0`
3. Release 노트 작성
4. 파일 첨부: `main.js`, `manifest.json`, `styles.css`

---

## 🔄 유지보수 가이드

### 버전 업데이트 시

1. `manifest.json`의 `version` 업데이트
2. `package.json`의 `version` 업데이트
3. CHANGELOG.md 작성
4. 새 Git 태그 생성

### 새로운 AI 모델 추가 시

1. `types/index.ts`에 타입 추가
2. 새 Provider 클래스 생성
3. `settings.ts`에 기본값 추가
4. `main.ts`에 초기화 로직 추가
5. `SettingsTab.ts`에 UI 추가

---

**문서 버전**: 1.0
**작성일**: 2024-12-31
