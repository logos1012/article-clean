# Article-Clean 플러그인 상세 스펙 문서

## 📋 프로젝트 개요

**플러그인 명칭**: Article-Clean
**버전**: 1.0.0
**플랫폼**: Obsidian
**주요 기능**: AI 기반 웹 클리핑 콘텐츠 정리 및 정제

### 핵심 가치 제안
웹 클리퍼로 가져온 기사 콘텐츠에서 광고, 사이드바, 푸터 등의 노이즈를 제거하고, AI를 활용하여 제목, 부제목, 깔끔한 본문만 추출하는 Obsidian 플러그인

---

## 🎯 요구사항 요약

### 선택된 기능 설정

```json
{
  "coreOperation": {
    "trigger": "manual",
    "sectionToProcess": "본문-only",
    "multipleSections": "first",
    "contentHandling": "replace"
  },
  "aiModels": {
    "openai": ["gpt-4o"],
    "claude": ["claude-3-5-sonnet"],
    "gemini": ["gemini-pro"],
    "fallback": "none",
    "costWarning": "always"
  },
  "outputFormat": {
    "titleStructure": "keep-original",
    "preserveElements": ["lists", "quotes", "emphasis", "links", "images", "tables", "code"],
    "metadata": []
  },
  "userExperience": {
    "progress": "notice",
    "preview": "optional",
    "undo": "command",
    "errorHandling": ["detailed"],
    "batchProcessing": "none"
  },
  "additionalFeatures": {
    "customPrompt": "customizable",
    "language": ["auto-detect", "translate"],
    "statistics": ["usage-tracking"],
    "contentTypes": ["news", "blog", "academic"],
    "hotkey": "default"
  }
}
```

---

## 🏗️ 기술 아키텍처

### 기술 스택
- **언어**: TypeScript
- **플랫폼**: Obsidian Plugin API (v1.x)
- **빌드 도구**: esbuild / rollup
- **패키지 관리**: npm / pnpm
- **AI SDK**:
  - OpenAI SDK (openai npm package)
  - Anthropic SDK (@anthropic-ai/sdk)
  - Google Generative AI SDK (@google/generative-ai)

### 핵심 모듈 구조

```
article-clean/
├── src/
│   ├── main.ts                    # 플러그인 진입점
│   ├── settings.ts                # 설정 관리
│   ├── ui/
│   │   ├── SettingsTab.ts        # 설정 UI
│   │   ├── PreviewModal.ts       # 미리보기 모달
│   │   └── NoticeManager.ts      # 알림 관리
│   ├── core/
│   │   ├── ContentProcessor.ts   # 콘텐츠 처리 로직
│   │   ├── SectionDetector.ts    # "## 본문" 섹션 감지
│   │   └── UndoManager.ts        # 실행 취소 관리
│   ├── ai/
│   │   ├── AIProvider.ts         # AI 제공자 인터페이스
│   │   ├── OpenAIProvider.ts     # OpenAI 통합
│   │   ├── ClaudeProvider.ts     # Claude 통합
│   │   ├── GeminiProvider.ts     # Gemini 통합
│   │   ├── PromptManager.ts      # 프롬프트 관리
│   │   └── CostEstimator.ts      # 비용 추정
│   ├── utils/
│   │   ├── LanguageDetector.ts   # 언어 감지
│   │   ├── UsageTracker.ts       # 사용량 추적
│   │   └── Logger.ts             # 로깅
│   └── types/
│       └── index.ts              # TypeScript 타입 정의
├── manifest.json
├── package.json
└── tsconfig.json
```

---

## 🔧 상세 기능 명세

### 1. 핵심 동작 방식

#### 1.1 실행 트리거
**방식**: 수동 실행

**구현 방법**:
1. **리본 아이콘** (`this.addRibbonIcon()`)
   - 아이콘: 'sparkles' (✨) 또는 'broom' (🧹)
   - 클릭 시 현재 활성 파일의 "## 본문" 섹션 처리

2. **명령어 팔레트** (`this.addCommand()`)
   - 명령어 ID: `article-clean:clean-current`
   - 명령어 이름: "기사 본문 정리"
   - 단축키: 없음 (사용자 설정)

#### 1.2 섹션 감지
**대상**: "## 본문" 섹션만

**구현 로직**:
```typescript
class SectionDetector {
  detectSection(content: string): { found: boolean; start: number; end: number; heading: string } {
    const regex = /^## 본문$/m;
    const match = content.match(regex);

    if (!match) {
      return { found: false, start: -1, end: -1, heading: '' };
    }

    const start = match.index!;
    const nextHeadingRegex = /^##? /m;
    const remainingContent = content.substring(start + match[0].length);
    const nextMatch = remainingContent.match(nextHeadingRegex);

    const end = nextMatch
      ? start + match[0].length + nextMatch.index!
      : content.length;

    return { found: true, start, end, heading: match[0] };
  }
}
```

#### 1.3 여러 섹션 처리
**방식**: 첫 번째 섹션만 처리

#### 1.4 원본 콘텐츠 처리
**방식**: 원본 교체

**구현**:
- AI로 정리된 콘텐츠로 "## 본문" 섹션의 내용을 직접 교체
- 실행 취소 명령어를 통해 복원 가능

---

### 2. AI 모델 통합

#### 2.1 지원 모델
- **OpenAI**: GPT-4o
- **Claude**: Claude 3.5 Sonnet
- **Gemini**: Gemini Pro

#### 2.2 통합 AI 인터페이스

```typescript
interface AIProvider {
  name: string;
  modelId: string;

  clean(content: string, options: CleanOptions): Promise<CleanResult>;
  estimateCost(content: string): Promise<CostEstimate>;
}

interface CleanOptions {
  preserveElements: string[];
  language?: string;
  contentType?: string;
  customPrompt?: string;
}

interface CleanResult {
  success: boolean;
  cleanedContent: string;
  error?: string;
  tokensUsed?: number;
  cost?: number;
}

interface CostEstimate {
  estimatedTokens: number;
  estimatedCost: number;
  currency: string;
}
```

#### 2.3 AI 제공자 구현 예시 (OpenAI)

```typescript
import OpenAI from 'openai';

class OpenAIProvider implements AIProvider {
  name = 'OpenAI';
  modelId = 'gpt-4o';
  private client: OpenAI;

  constructor(apiKey: string) {
    this.client = new OpenAI({ apiKey, dangerouslyAllowBrowser: true });
  }

  async clean(content: string, options: CleanOptions): Promise<CleanResult> {
    try {
      const prompt = this.buildPrompt(content, options);

      const response = await this.client.chat.completions.create({
        model: this.modelId,
        messages: [
          { role: 'system', content: this.getSystemPrompt(options) },
          { role: 'user', content: prompt }
        ],
        temperature: 0.3,
      });

      return {
        success: true,
        cleanedContent: response.choices[0].message.content || '',
        tokensUsed: response.usage?.total_tokens,
        cost: this.calculateCost(response.usage?.total_tokens || 0)
      };
    } catch (error) {
      return {
        success: false,
        cleanedContent: '',
        error: error.message
      };
    }
  }

  async estimateCost(content: string): Promise<CostEstimate> {
    const estimatedTokens = Math.ceil(content.length / 4) * 2; // 입력 + 출력 추정
    return {
      estimatedTokens,
      estimatedCost: this.calculateCost(estimatedTokens),
      currency: 'USD'
    };
  }

  private buildPrompt(content: string, options: CleanOptions): string {
    if (options.customPrompt) {
      return options.customPrompt.replace('{content}', content);
    }

    return `다음 웹 클리핑 콘텐츠에서 기사의 제목, 부제목, 본문만 추출해주세요.
광고, 사이드바, 푸터, 네비게이션 등 불필요한 내용은 제거하세요.

보존할 요소: ${options.preserveElements.join(', ')}

원본 콘텐츠:
${content}

정리된 마크다운으로 출력해주세요.`;
  }

  private getSystemPrompt(options: CleanOptions): string {
    return `당신은 웹 기사를 정리하는 전문가입니다.
사용자가 제공하는 웹 클리핑 콘텐츠에서 핵심 기사 내용만 추출하고,
광고, 사이드바, 푸터, 관련 기사 링크 등 불필요한 요소는 모두 제거합니다.

다음 마크다운 요소는 반드시 보존합니다:
${options.preserveElements.join(', ')}

출력은 깔끔한 마크다운 형식이어야 합니다.`;
  }

  private calculateCost(tokens: number): number {
    // GPT-4o: $2.50 / 1M input tokens, $10.00 / 1M output tokens
    // 간단화: 평균 $5 / 1M tokens
    return (tokens / 1_000_000) * 5;
  }
}
```

#### 2.4 Claude 제공자 구현

```typescript
import Anthropic from '@anthropic-ai/sdk';

class ClaudeProvider implements AIProvider {
  name = 'Claude';
  modelId = 'claude-3-5-sonnet-20241022';
  private client: Anthropic;

  constructor(apiKey: string) {
    this.client = new Anthropic({ apiKey });
  }

  async clean(content: string, options: CleanOptions): Promise<CleanResult> {
    try {
      const response = await this.client.messages.create({
        model: this.modelId,
        max_tokens: 4096,
        messages: [
          { role: 'user', content: this.buildPrompt(content, options) }
        ],
        system: this.getSystemPrompt(options),
      });

      const text = response.content[0].type === 'text'
        ? response.content[0].text
        : '';

      return {
        success: true,
        cleanedContent: text,
        tokensUsed: response.usage.input_tokens + response.usage.output_tokens,
        cost: this.calculateCost(response.usage.input_tokens, response.usage.output_tokens)
      };
    } catch (error) {
      return {
        success: false,
        cleanedContent: '',
        error: error.message
      };
    }
  }

  async estimateCost(content: string): Promise<CostEstimate> {
    const inputTokens = Math.ceil(content.length / 4);
    const outputTokens = inputTokens; // 추정
    return {
      estimatedTokens: inputTokens + outputTokens,
      estimatedCost: this.calculateCost(inputTokens, outputTokens),
      currency: 'USD'
    };
  }

  private calculateCost(inputTokens: number, outputTokens: number): number {
    // Claude 3.5 Sonnet: $3 / 1M input, $15 / 1M output
    return (inputTokens / 1_000_000) * 3 + (outputTokens / 1_000_000) * 15;
  }

  // buildPrompt, getSystemPrompt는 OpenAI와 유사
}
```

#### 2.5 Gemini 제공자 구현

```typescript
import { GoogleGenerativeAI } from '@google/generative-ai';

class GeminiProvider implements AIProvider {
  name = 'Gemini';
  modelId = 'gemini-pro';
  private client: GoogleGenerativeAI;

  constructor(apiKey: string) {
    this.client = new GoogleGenerativeAI(apiKey);
  }

  async clean(content: string, options: CleanOptions): Promise<CleanResult> {
    try {
      const model = this.client.getGenerativeModel({ model: this.modelId });
      const prompt = this.getSystemPrompt(options) + '\n\n' + this.buildPrompt(content, options);

      const result = await model.generateContent(prompt);
      const response = await result.response;

      return {
        success: true,
        cleanedContent: response.text(),
        tokensUsed: response.usageMetadata?.totalTokenCount,
        cost: 0 // Gemini Pro는 현재 무료
      };
    } catch (error) {
      return {
        success: false,
        cleanedContent: '',
        error: error.message
      };
    }
  }

  async estimateCost(content: string): Promise<CostEstimate> {
    return {
      estimatedTokens: Math.ceil(content.length / 4) * 2,
      estimatedCost: 0,
      currency: 'USD'
    };
  }
}
```

#### 2.6 폴백 동작
**설정**: 없음 (오류 표시만)

구현: AI 요청 실패 시 사용자에게 상세 오류 메시지 표시

#### 2.7 비용 경고
**설정**: 항상 표시

**구현**:
```typescript
class CostEstimator {
  async showCostWarning(provider: AIProvider, content: string): Promise<boolean> {
    const estimate = await provider.estimateCost(content);

    return new Promise((resolve) => {
      const modal = new Modal(this.app);
      modal.titleEl.setText('API 비용 확인');
      modal.contentEl.createEl('p', {
        text: `예상 토큰: ${estimate.estimatedTokens}개`
      });
      modal.contentEl.createEl('p', {
        text: `예상 비용: ${estimate.estimatedCost.toFixed(4)} ${estimate.currency}`
      });

      const buttonDiv = modal.contentEl.createDiv({ cls: 'modal-button-container' });

      buttonDiv.createEl('button', { text: '취소' })
        .addEventListener('click', () => {
          modal.close();
          resolve(false);
        });

      buttonDiv.createEl('button', { text: '계속', cls: 'mod-cta' })
        .addEventListener('click', () => {
          modal.close();
          resolve(true);
        });

      modal.open();
    });
  }
}
```

---

### 3. 출력 형식

#### 3.1 제목 구조
**설정**: 원본 유지 ("## 본문" 제목 유지, 내용만 정리)

**구현**:
```typescript
class ContentProcessor {
  replaceSection(originalContent: string, section: SectionInfo, cleanedContent: string): string {
    const before = originalContent.substring(0, section.start);
    const after = originalContent.substring(section.end);

    // "## 본문" 제목 유지, 내용만 교체
    return before + section.heading + '\n' + cleanedContent + '\n' + after;
  }
}
```

#### 3.2 보존할 요소
**설정**: lists, quotes, emphasis, links, images, tables, code

**프롬프트에 반영**:
```
보존할 요소:
- 목록 (불릿 포인트, 번호 목록)
- 인용구 (> 블록 인용)
- 강조 (**볼드**, *이탤릭*)
- 링크 ([텍스트](URL))
- 이미지 (![alt](url))
- 표 (마크다운 테이블)
- 코드 블록 (```언어)
```

#### 3.3 메타데이터 추가
**설정**: 없음

---

### 4. 사용자 경험

#### 4.1 진행 표시
**방식**: 알림 메시지 (Notice)

```typescript
class NoticeManager {
  showProcessing(): Notice {
    return new Notice('기사 정리 중...', 0);
  }

  showSuccess(notice: Notice) {
    notice.hide();
    new Notice('✅ 기사 정리 완료!', 3000);
  }

  showError(notice: Notice, message: string) {
    notice.hide();
    new Notice(`❌ 오류: ${message}`, 5000);
  }
}
```

#### 4.2 미리보기 모드
**설정**: 선택적 (설정에서 활성화/비활성화)

```typescript
class PreviewModal extends Modal {
  constructor(
    app: App,
    private original: string,
    private cleaned: string,
    private onApply: () => void
  ) {
    super(app);
  }

  onOpen() {
    this.titleEl.setText('정리 결과 미리보기');

    const container = this.contentEl.createDiv({ cls: 'article-clean-preview' });

    // 원본
    const originalDiv = container.createDiv({ cls: 'preview-column' });
    originalDiv.createEl('h3', { text: '원본' });
    originalDiv.createEl('pre', { text: this.original });

    // 정리된 내용
    const cleanedDiv = container.createDiv({ cls: 'preview-column' });
    cleanedDiv.createEl('h3', { text: '정리된 내용' });
    cleanedDiv.createEl('pre', { text: this.cleaned });

    // 버튼
    const buttonDiv = this.contentEl.createDiv({ cls: 'modal-button-container' });

    buttonDiv.createEl('button', { text: '취소' })
      .addEventListener('click', () => this.close());

    buttonDiv.createEl('button', { text: '적용', cls: 'mod-cta' })
      .addEventListener('click', () => {
        this.onApply();
        this.close();
      });
  }

  onClose() {
    this.contentEl.empty();
  }
}
```

#### 4.3 실행 취소 기능
**방식**: 실행 취소 명령어

```typescript
class UndoManager {
  private history: Map<string, string> = new Map();

  saveState(filePath: string, content: string) {
    this.history.set(filePath, content);
  }

  async undo(app: App): Promise<boolean> {
    const activeFile = app.workspace.getActiveFile();
    if (!activeFile) return false;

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
}
```

**명령어 등록**:
```typescript
this.addCommand({
  id: 'article-clean:undo',
  name: '기사 정리 실행 취소',
  callback: () => {
    this.undoManager.undo(this.app);
  }
});
```

#### 4.4 오류 처리
**설정**: 상세 오류 메시지

```typescript
class ErrorHandler {
  handleError(error: any, context: string): string {
    let message = '';

    if (error.message?.includes('API key')) {
      message = 'API 키가 올바르지 않습니다. 설정을 확인해주세요.';
    } else if (error.message?.includes('rate limit')) {
      message = 'API 요청 한도를 초과했습니다. 잠시 후 다시 시도해주세요.';
    } else if (error.message?.includes('network')) {
      message = '네트워크 오류가 발생했습니다. 인터넷 연결을 확인해주세요.';
    } else if (error.message?.includes('timeout')) {
      message = '요청 시간이 초과되었습니다. 다시 시도해주세요.';
    } else {
      message = `알 수 없는 오류: ${error.message}`;
    }

    console.error(`[Article-Clean] ${context}:`, error);
    return message;
  }
}
```

#### 4.5 일괄 처리
**설정**: 지원 안 함

---

### 5. 추가 기능

#### 5.1 커스텀 프롬프트
**설정**: 커스터마이징 가능

**설정 UI**:
```typescript
class ArticleCleanSettingTab extends PluginSettingTab {
  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    // ... 다른 설정들

    new Setting(containerEl)
      .setName('커스텀 프롬프트')
      .setDesc('AI에게 전달할 프롬프트를 직접 작성할 수 있습니다. {content}는 원본 내용으로 대체됩니다.')
      .addTextArea(text => text
        .setPlaceholder('다음 콘텐츠를 정리해주세요:\n{content}')
        .setValue(this.plugin.settings.customPrompt || '')
        .onChange(async (value) => {
          this.plugin.settings.customPrompt = value;
          await this.plugin.saveSettings();
        }));
  }
}
```

#### 5.2 언어 감지 및 번역
**설정**: 자동 언어 감지, 번역 옵션

```typescript
class LanguageDetector {
  detect(text: string): string {
    // 간단한 휴리스틱 기반 언어 감지
    const koreanRegex = /[ㄱ-ㅎ|ㅏ-ㅣ|가-힣]/;
    const japaneseRegex = /[\u3040-\u309F\u30A0-\u30FF]/;
    const chineseRegex = /[\u4E00-\u9FFF]/;

    if (koreanRegex.test(text)) return 'ko';
    if (japaneseRegex.test(text)) return 'ja';
    if (chineseRegex.test(text)) return 'zh';
    return 'en';
  }
}
```

**번역 옵션 UI**:
```typescript
new Setting(containerEl)
  .setName('번역 활성화')
  .setDesc('정리와 동시에 선택한 언어로 번역합니다.')
  .addToggle(toggle => toggle
    .setValue(this.plugin.settings.translateEnabled)
    .onChange(async (value) => {
      this.plugin.settings.translateEnabled = value;
      await this.plugin.saveSettings();
    }));

new Setting(containerEl)
  .setName('번역 대상 언어')
  .setDesc('번역할 언어를 선택하세요.')
  .addDropdown(dropdown => dropdown
    .addOption('ko', '한국어')
    .addOption('en', '영어')
    .addOption('ja', '일본어')
    .setValue(this.plugin.settings.targetLanguage)
    .onChange(async (value) => {
      this.plugin.settings.targetLanguage = value;
      await this.plugin.saveSettings();
    }));
```

#### 5.3 사용량 추적
**설정**: 사용량 추적

```typescript
interface UsageStats {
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

class UsageTracker {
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

**통계 UI**:
```typescript
// 설정 탭에 통계 섹션 추가
containerEl.createEl('h3', { text: '사용 통계' });

const statsDiv = containerEl.createDiv({ cls: 'article-clean-stats' });
const stats = this.plugin.usageTracker.getStats();

statsDiv.createEl('p', { text: `총 요청 횟수: ${stats.totalRequests}` });
statsDiv.createEl('p', { text: `총 토큰 사용량: ${stats.totalTokens.toLocaleString()}` });
statsDiv.createEl('p', { text: `총 비용: $${stats.totalCost.toFixed(4)}` });

// 제공자별 통계
for (const [provider, data] of Object.entries(stats.byProvider)) {
  const providerDiv = statsDiv.createDiv({ cls: 'provider-stats' });
  providerDiv.createEl('h4', { text: provider });
  providerDiv.createEl('p', { text: `요청: ${data.requests}, 토큰: ${data.tokens}, 비용: $${data.cost.toFixed(4)}` });
}

new Setting(containerEl)
  .setName('통계 초기화')
  .setDesc('모든 사용 통계를 초기화합니다.')
  .addButton(button => button
    .setButtonText('초기화')
    .setWarning()
    .onClick(() => {
      this.plugin.usageTracker.reset();
      this.display(); // 화면 새로고침
    }));
```

#### 5.4 콘텐츠 유형 지원
**설정**: news, blog, academic

**프롬프트에 반영**:
```typescript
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
```

**설정 UI**:
```typescript
new Setting(containerEl)
  .setName('콘텐츠 유형')
  .setDesc('처리할 콘텐츠의 유형을 선택하세요. AI가 유형에 맞게 최적화하여 정리합니다.')
  .addDropdown(dropdown => dropdown
    .addOption('news', '뉴스 기사')
    .addOption('blog', '블로그')
    .addOption('academic', '학술 논문')
    .addOption('general', '일반')
    .setValue(this.plugin.settings.contentType)
    .onChange(async (value) => {
      this.plugin.settings.contentType = value;
      await this.plugin.saveSettings();
    }));
```

#### 5.5 단축키
**설정**: 기본 단축키 없음 (사용자가 직접 설정)

Obsidian은 명령어를 등록하면 자동으로 설정 > 단축키에서 사용자가 할당할 수 있음

---

## 📱 사용자 인터페이스

### 설정 탭 레이아웃

```
┌─────────────────────────────────────────┐
│  Article-Clean 설정                      │
├─────────────────────────────────────────┤
│  AI 제공자 설정                          │
│  ┌─────────────────────────────────────┐│
│  │ [x] OpenAI                          ││
│  │     API 키: ************************││
│  │     모델: GPT-4o                    ││
│  │                                     ││
│  │ [x] Claude                          ││
│  │     API 키: ************************││
│  │     모델: Claude 3.5 Sonnet         ││
│  │                                     ││
│  │ [x] Gemini                          ││
│  │     API 키: ************************││
│  │     모델: Gemini Pro                ││
│  └─────────────────────────────────────┘│
│                                          │
│  기본 AI 제공자: [OpenAI ▼]              │
│                                          │
│  [ ] 비용 경고 표시                      │
│  [ ] 미리보기 활성화                     │
│                                          │
│  ─────────────────────────────────────  │
│  고급 설정                               │
│  ─────────────────────────────────────  │
│                                          │
│  커스텀 프롬프트                         │
│  ┌─────────────────────────────────────┐│
│  │ 다음 콘텐츠를 정리해주세요:          ││
│  │ {content}                           ││
│  │                                     ││
│  └─────────────────────────────────────┘│
│                                          │
│  콘텐츠 유형: [뉴스 기사 ▼]              │
│                                          │
│  [ ] 번역 활성화                         │
│  번역 대상 언어: [한국어 ▼]              │
│                                          │
│  ─────────────────────────────────────  │
│  사용 통계                               │
│  ─────────────────────────────────────  │
│                                          │
│  총 요청 횟수: 42                        │
│  총 토큰: 125,430                        │
│  총 비용: $0.6271                        │
│                                          │
│  OpenAI: 20회, $0.3142                   │
│  Claude: 15회, $0.2341                   │
│  Gemini: 7회, $0.0788                    │
│                                          │
│  [통계 초기화]                           │
└─────────────────────────────────────────┘
```

---

## 🔄 사용자 플로우

### 기본 사용 시나리오

```
1. 웹 클리퍼로 기사 가져오기
   ↓
2. "## 본문" 섹션에 지저분한 콘텐츠 확인
   ↓
3. 리본 아이콘(✨) 클릭 또는 명령어 실행
   ↓
4. [설정 활성화 시] 비용 경고 모달 표시
   - 예상 토큰: 2,500개
   - 예상 비용: $0.0125
   - [취소] [계속]
   ↓
5. [계속 선택 시] 알림 표시: "기사 정리 중..."
   ↓
6. AI 처리 (3-10초)
   ↓
7. [미리보기 활성화 시] 미리보기 모달 표시
   - 좌측: 원본
   - 우측: 정리된 내용
   - [취소] [적용]
   ↓
8. [적용 선택 시] 콘텐츠 교체
   ↓
9. 알림 표시: "✅ 기사 정리 완료!"
   ↓
10. [필요 시] 명령어로 실행 취소 가능
```

### 오류 시나리오

```
API 키 오류:
"❌ 오류: API 키가 올바르지 않습니다. 설정을 확인해주세요."

네트워크 오류:
"❌ 오류: 네트워크 오류가 발생했습니다. 인터넷 연결을 확인해주세요."

속도 제한:
"❌ 오류: API 요청 한도를 초과했습니다. 잠시 후 다시 시도해주세요."

섹션 없음:
"❌ 오류: '## 본문' 섹션을 찾을 수 없습니다."
```

---

## 🗂️ 설정 데이터 구조

```typescript
interface ArticleCleanSettings {
  // AI 제공자 설정
  providers: {
    openai: {
      enabled: boolean;
      apiKey: string;
      model: string;
    };
    claude: {
      enabled: boolean;
      apiKey: string;
      model: string;
    };
    gemini: {
      enabled: boolean;
      apiKey: string;
      model: string;
    };
  };

  defaultProvider: 'openai' | 'claude' | 'gemini';

  // UX 설정
  showCostWarning: boolean;
  showPreview: boolean;

  // 출력 설정
  preserveElements: string[];

  // 고급 설정
  customPrompt?: string;
  contentType: 'news' | 'blog' | 'academic' | 'general';

  // 번역 설정
  translateEnabled: boolean;
  targetLanguage: string;

  // 통계
  usageStats?: UsageStats;
}

const DEFAULT_SETTINGS: ArticleCleanSettings = {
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

---

## 🧪 테스트 시나리오

### 기능 테스트

1. **섹션 감지 테스트**
   - "## 본문" 섹션이 있는 노트 → 정상 처리
   - "## 본문" 섹션이 없는 노트 → 오류 메시지
   - 여러 "## 본문" 섹션 → 첫 번째만 처리

2. **AI 제공자 테스트**
   - OpenAI API 호출 → 성공
   - Claude API 호출 → 성공
   - Gemini API 호출 → 성공
   - 잘못된 API 키 → 오류 메시지
   - 네트워크 오류 → 오류 메시지

3. **비용 경고 테스트**
   - 비용 경고 활성화 → 모달 표시
   - 비용 경고 비활성화 → 바로 처리
   - 취소 버튼 → 처리 중단
   - 계속 버튼 → 처리 계속

4. **미리보기 테스트**
   - 미리보기 활성화 → 모달 표시
   - 미리보기 비활성화 → 바로 적용
   - 취소 버튼 → 적용 안 함
   - 적용 버튼 → 콘텐츠 교체

5. **실행 취소 테스트**
   - 정리 후 실행 취소 → 원본 복원
   - 실행 취소 이력 없이 실행 취소 → 안내 메시지

6. **사용량 추적 테스트**
   - AI 요청 → 통계 증가
   - 통계 초기화 → 0으로 리셋

### 성능 테스트

- 소형 문서 (1,000자) → 3초 이내
- 중형 문서 (5,000자) → 5초 이내
- 대형 문서 (10,000자) → 10초 이내

### 엣지 케이스

- 빈 "## 본문" 섹션 → 빈 내용으로 처리
- 매우 긴 문서 (50,000자+) → 토큰 제한 경고
- 특수 문자가 많은 문서 → 정상 처리
- 코드 블록이 많은 문서 → 코드 블록 보존

---

## 📦 배포 및 설치

### 필수 파일
- `manifest.json`: 플러그인 메타데이터
- `main.js`: 컴파일된 플러그인 코드
- `styles.css`: 플러그인 스타일

### manifest.json 예시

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

### package.json 의존성

```json
{
  "dependencies": {
    "openai": "^4.0.0",
    "@anthropic-ai/sdk": "^0.9.0",
    "@google/generative-ai": "^0.1.0"
  },
  "devDependencies": {
    "@types/node": "^20.0.0",
    "typescript": "^5.0.0",
    "esbuild": "^0.19.0",
    "obsidian": "latest"
  }
}
```

---

## 🚀 향후 개선 방향

### Phase 2 (v1.1.0)
- 일괄 처리 기능 (폴더 단위)
- 프롬프트 템플릿 시스템
- 처리 히스토리 뷰

### Phase 3 (v1.2.0)
- 자동 감지 및 제안 기능
- 커스텀 섹션 헤딩 지원
- 다국어 UI

### Phase 4 (v2.0.0)
- 로컬 AI 모델 지원 (Ollama)
- 고급 필터링 규칙
- 클라우드 동기화

---

## 📚 참고 자료

- [Obsidian Plugin API 문서](https://docs.obsidian.md/)
- [Obsidian Sample Plugin](https://github.com/obsidianmd/obsidian-sample-plugin)
- [OpenAI API 문서](https://platform.openai.com/docs)
- [Anthropic Claude API 문서](https://docs.anthropic.com/)
- [Google Gemini API 문서](https://ai.google.dev/docs)
- [TypeScript AI API Wrapper 패턴](https://kazblog.jp/en/ai-api-wrapper-openai-claude-gemini-comparison-typescript-en/)

---

**문서 버전**: 1.0
**작성일**: 2024-12-31
**최종 수정일**: 2024-12-31
