# Article-Clean 아키텍처 문서

## 시스템 아키텍처 개요

```
┌─────────────────────────────────────────────────────────────────┐
│                        Obsidian App                             │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │              Article-Clean Plugin                         │  │
│  │                                                           │  │
│  │  ┌─────────────┐  ┌──────────────┐  ┌─────────────────┐ │  │
│  │  │ UI Layer    │  │ Core Logic   │  │ AI Integration  │ │  │
│  │  │             │  │              │  │                 │ │  │
│  │  │ • Settings  │◄─┤ • Processor  │◄─┤ • Providers    │ │  │
│  │  │ • Preview   │  │ • Detector   │  │ • Prompt Mgr   │ │  │
│  │  │ • Notice    │  │ • Undo Mgr   │  │ • Cost Est.    │ │  │
│  │  └─────────────┘  └──────────────┘  └─────────────────┘ │  │
│  │         ▲                ▲                    ▲          │  │
│  │         │                │                    │          │  │
│  │         ▼                ▼                    ▼          │  │
│  │  ┌──────────────────────────────────────────────────┐   │  │
│  │  │           Utility Layer                          │   │  │
│  │  │  • Language Detector                            │   │  │
│  │  │  • Usage Tracker                                │   │  │
│  │  │  • Error Handler                                │   │  │
│  │  │  • Logger                                       │   │  │
│  │  └──────────────────────────────────────────────────┘   │  │
│  └───────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
         ┌────────────────────────────────────────┐
         │         External AI Services           │
         │                                        │
         │  ┌──────────┐  ┌──────────┐  ┌──────┐ │
         │  │ OpenAI   │  │ Claude   │  │Gemini│ │
         │  │  API     │  │   API    │  │ API  │ │
         │  └──────────┘  └──────────┘  └──────┘ │
         └────────────────────────────────────────┘
```

---

## 클래스 다이어그램

```
┌─────────────────────────────────────────────────┐
│           ArticleCleanPlugin                    │
│  (extends Plugin)                               │
├─────────────────────────────────────────────────┤
│ - settings: ArticleCleanSettings                │
│ - undoManager: UndoManager                      │
│ - usageTracker: UsageTracker                    │
│ - contentProcessor: ContentProcessor            │
│ - providers: Map<string, AIProvider>            │
├─────────────────────────────────────────────────┤
│ + onload(): void                                │
│ + onunload(): void                              │
│ + loadSettings(): Promise<void>                 │
│ + saveSettings(): Promise<void>                 │
│ + cleanCurrentFile(): Promise<void>             │
└─────────────────────────────────────────────────┘
               │
               │ uses
               ▼
┌─────────────────────────────────────────────────┐
│          ContentProcessor                       │
├─────────────────────────────────────────────────┤
│ - sectionDetector: SectionDetector              │
│ - noticeManager: NoticeManager                  │
│ - costEstimator: CostEstimator                  │
├─────────────────────────────────────────────────┤
│ + process(file: TFile): Promise<void>           │
│ + replaceSection(...): string                   │
└─────────────────────────────────────────────────┘
               │
               │ uses
               ▼
┌─────────────────────────────────────────────────┐
│          <<interface>>                          │
│           AIProvider                            │
├─────────────────────────────────────────────────┤
│ + name: string                                  │
│ + modelId: string                               │
├─────────────────────────────────────────────────┤
│ + clean(content, options): Promise<CleanResult> │
│ + estimateCost(content): Promise<CostEstimate>  │
└─────────────────────────────────────────────────┘
               ▲
               │ implements
       ┌───────┴───────┬───────────────┐
       │               │               │
┌──────────────┐ ┌─────────────┐ ┌──────────────┐
│OpenAIProvider│ │ClaudeProvider│ │GeminiProvider│
└──────────────┘ └─────────────┘ └──────────────┘
```

---

## 데이터 플로우

### 1. 기본 처리 플로우

```
[사용자 클릭] → [리본/명령어]
       │
       ▼
[cleanCurrentFile()]
       │
       ▼
[파일 읽기] → [SectionDetector.detectSection()]
       │
       ▼
[섹션 발견 여부 확인]
       │
       ├─ NO → [오류 알림] → [종료]
       │
       └─ YES
           │
           ▼
[비용 추정] → [CostEstimator.showCostWarning()]
           │
           ├─ 취소 → [종료]
           │
           └─ 계속
               │
               ▼
[알림: "처리 중..."]
               │
               ▼
[AIProvider.clean()] → [API 호출]
               │
               ├─ 실패 → [오류 처리] → [상세 오류 알림] → [종료]
               │
               └─ 성공
                   │
                   ▼
[미리보기 활성화?]
                   │
                   ├─ YES → [PreviewModal 표시]
                   │           │
                   │           ├─ 취소 → [종료]
                   │           │
                   │           └─ 적용 → [다음 단계]
                   │
                   └─ NO → [다음 단계]
                       │
                       ▼
[UndoManager.saveState()] → [원본 저장]
                       │
                       ▼
[ContentProcessor.replaceSection()] → [콘텐츠 교체]
                       │
                       ▼
[파일 쓰기]
                       │
                       ▼
[UsageTracker.track()] → [통계 업데이트]
                       │
                       ▼
[알림: "완료!"]
                       │
                       ▼
[종료]
```

### 2. 실행 취소 플로우

```
[사용자] → [실행 취소 명령어 실행]
     │
     ▼
[UndoManager.undo()]
     │
     ▼
[이력 확인]
     │
     ├─ 없음 → [안내 알림] → [종료]
     │
     └─ 있음
         │
         ▼
[원본 콘텐츠 복원]
         │
         ▼
[파일 쓰기]
         │
         ▼
[이력 삭제]
         │
         ▼
[알림: "실행 취소 완료"]
         │
         ▼
[종료]
```

---

## 상태 다이어그램

```
                    [초기 상태]
                         │
                         ▼
                    [대기 중]
                         │
         ┌───────────────┴───────────────┐
         │                               │
    [리본 클릭]                    [명령어 실행]
         │                               │
         └───────────────┬───────────────┘
                         │
                         ▼
                  [파일 검증 중]
                         │
         ┌───────────────┴───────────────┐
         │                               │
    [섹션 없음]                      [섹션 발견]
         │                               │
         ▼                               ▼
    [오류 표시]                     [비용 추정 중]
         │                               │
         ▼                               │
    [대기 중]          ┌────────────────┴────────────────┐
                       │                                 │
                  [사용자 취소]                      [사용자 확인]
                       │                                 │
                       ▼                                 ▼
                  [대기 중]                         [AI 처리 중]
                                                          │
                                      ┌───────────────────┴───────────────────┐
                                      │                                       │
                                 [API 실패]                                [API 성공]
                                      │                                       │
                                      ▼                                       │
                                 [오류 표시]                                  │
                                      │                                       │
                                      ▼                           ┌───────────┴───────────┐
                                 [대기 중]                        │                       │
                                                          [미리보기 비활성화]        [미리보기 활성화]
                                                                  │                       │
                                                                  ▼                       ▼
                                                           [콘텐츠 교체]            [미리보기 표시]
                                                                  │                       │
                                                                  │           ┌───────────┴───────────┐
                                                                  │           │                       │
                                                                  │      [사용자 취소]            [사용자 적용]
                                                                  │           │                       │
                                                                  │           ▼                       ▼
                                                                  │      [대기 중]              [콘텐츠 교체]
                                                                  │                                   │
                                                                  └───────────────┬───────────────────┘
                                                                                  │
                                                                                  ▼
                                                                            [통계 업데이트]
                                                                                  │
                                                                                  ▼
                                                                            [완료 알림]
                                                                                  │
                                                                                  ▼
                                                                             [대기 중]
```

---

## 시퀀스 다이어그램

### 성공적인 처리 시나리오

```
사용자    Plugin    ContentProcessor    AIProvider    NoticeManager    File
  │         │              │                │               │           │
  │ 클릭    │              │                │               │           │
  ├────────>│              │                │               │           │
  │         │ process()    │                │               │           │
  │         ├─────────────>│                │               │           │
  │         │              │ read()         │               │           │
  │         │              ├────────────────┼───────────────┼──────────>│
  │         │              │<───────────────┼───────────────┼───────────┤
  │         │              │                │               │           │
  │         │              │ detectSection()│               │           │
  │         │              ├───────────────>│               │           │
  │         │              │<───────────────┤               │           │
  │         │              │                │               │           │
  │         │              │ showProcessing()               │           │
  │         │              ├────────────────┼──────────────>│           │
  │<────────┼──────────────┼────────────────┼───────────────┤           │
  │ "처리 중..." │              │                │               │           │
  │         │              │                │               │           │
  │         │              │ clean()        │               │           │
  │         │              ├───────────────>│               │           │
  │         │              │    API 호출     │               │           │
  │         │              │                │───┐           │           │
  │         │              │                │<──┘           │           │
  │         │              │<───────────────┤               │           │
  │         │              │                │               │           │
  │         │              │ replaceSection()               │           │
  │         │              ├───────────────>│               │           │
  │         │              │                │               │           │
  │         │              │ write()        │               │           │
  │         │              ├────────────────┼───────────────┼──────────>│
  │         │              │                │               │           │
  │         │              │ showSuccess()  │               │           │
  │         │              ├────────────────┼──────────────>│           │
  │<────────┼──────────────┼────────────────┼───────────────┤           │
  │ "완료!"  │              │                │               │           │
```

---

## 모듈 의존성 그래프

```
                    main.ts (ArticleCleanPlugin)
                            │
            ┌───────────────┼───────────────┐
            │               │               │
            ▼               ▼               ▼
      settings.ts    ContentProcessor   SettingsTab
                            │               │
                ┌───────────┼───────────┐   │
                │           │           │   │
                ▼           ▼           ▼   ▼
        SectionDetector  AIProvider  PreviewModal
                            │
            ┌───────────────┼───────────────┐
            │               │               │
            ▼               ▼               ▼
    OpenAIProvider  ClaudeProvider  GeminiProvider
            │               │               │
            └───────────────┼───────────────┘
                            │
                            ▼
                      PromptManager

                    UndoManager
                            │
                            ▼
                      UsageTracker

                   NoticeManager
                            │
                            ▼
                    CostEstimator

                  LanguageDetector
```

---

## 에러 처리 전략

```
┌──────────────────────────────────────────────────────┐
│              에러 유형별 처리                          │
├──────────────────────────────────────────────────────┤
│                                                      │
│  1. API 키 오류                                      │
│     - 감지: "API key" in error.message              │
│     - 처리: 설정 페이지 안내 + 상세 메시지            │
│                                                      │
│  2. 네트워크 오류                                     │
│     - 감지: "network" in error.message              │
│     - 처리: 네트워크 확인 안내 + 재시도 제안          │
│                                                      │
│  3. 속도 제한 오류                                    │
│     - 감지: "rate limit" in error.message           │
│     - 처리: 대기 시간 안내 + 재시도 제안              │
│                                                      │
│  4. 타임아웃 오류                                     │
│     - 감지: "timeout" in error.message              │
│     - 처리: 재시도 안내                              │
│                                                      │
│  5. 섹션 없음 오류                                    │
│     - 감지: !section.found                          │
│     - 처리: "## 본문 섹션 없음" 안내                 │
│                                                      │
│  6. 기타 오류                                        │
│     - 감지: catch (error)                           │
│     - 처리: 로그 기록 + 일반 오류 메시지              │
│                                                      │
└──────────────────────────────────────────────────────┘
```

---

## 성능 최적화 전략

### 1. 토큰 사용 최적화

```typescript
// 불필요한 공백 제거
function optimizeContent(content: string): string {
  return content
    .replace(/\n{3,}/g, '\n\n')  // 연속된 빈 줄 제거
    .replace(/  +/g, ' ')         // 연속된 공백 제거
    .trim();
}
```

### 2. 캐싱 전략

```typescript
// 동일한 콘텐츠 재처리 방지
class CacheManager {
  private cache = new Map<string, { result: string; timestamp: number }>();
  private TTL = 1000 * 60 * 60; // 1시간

  getHash(content: string): string {
    // 간단한 해시 함수
    return btoa(content).substring(0, 32);
  }

  get(content: string): string | null {
    const hash = this.getHash(content);
    const cached = this.cache.get(hash);

    if (cached && Date.now() - cached.timestamp < this.TTL) {
      return cached.result;
    }

    this.cache.delete(hash);
    return null;
  }

  set(content: string, result: string) {
    const hash = this.getHash(content);
    this.cache.set(hash, { result, timestamp: Date.now() });
  }
}
```

### 3. 비동기 처리

```typescript
// 모든 I/O 작업은 비동기로
async function cleanCurrentFile() {
  const file = this.app.workspace.getActiveFile();
  if (!file) return;

  // 비동기로 파일 읽기
  const content = await this.app.vault.read(file);

  // 비동기로 AI 처리
  const result = await this.provider.clean(content, options);

  // 비동기로 파일 쓰기
  await this.app.vault.modify(file, newContent);
}
```

---

## 보안 고려사항

### 1. API 키 관리

```typescript
// API 키는 Obsidian의 data.json에 암호화되지 않고 저장됨
// 사용자에게 경고 표시

class SecurityWarning {
  showApiKeyWarning() {
    new Notice(
      '⚠️ API 키는 로컬에 저장됩니다. 민감한 정보이므로 주의하세요.',
      5000
    );
  }
}
```

### 2. 입력 검증

```typescript
// AI 제공자 선택 시 검증
function validateProvider(provider: string): boolean {
  const validProviders = ['openai', 'claude', 'gemini'];
  return validProviders.includes(provider);
}

// API 키 형식 검증
function validateApiKey(provider: string, key: string): boolean {
  if (!key || key.trim().length === 0) return false;

  switch (provider) {
    case 'openai':
      return key.startsWith('sk-');
    case 'claude':
      return key.startsWith('sk-ant-');
    case 'gemini':
      return key.length > 20; // 기본 길이 체크
    default:
      return false;
  }
}
```

### 3. 콘텐츠 검증

```typescript
// 결과 검증
function validateCleanedContent(content: string): boolean {
  // 최소 길이 확인
  if (content.trim().length < 10) return false;

  // 의심스러운 패턴 확인
  const suspiciousPatterns = [
    /<script>/i,
    /javascript:/i,
    /onclick=/i
  ];

  return !suspiciousPatterns.some(pattern => pattern.test(content));
}
```

---

## 확장성 설계

### 1. 새로운 AI 제공자 추가

```typescript
// 1. AIProvider 인터페이스 구현
class NewAIProvider implements AIProvider {
  name = 'NewAI';
  modelId = 'new-model-v1';

  async clean(content: string, options: CleanOptions): Promise<CleanResult> {
    // 구현
  }

  async estimateCost(content: string): Promise<CostEstimate> {
    // 구현
  }
}

// 2. 플러그인에 등록
this.providers.set('newai', new NewAIProvider(apiKey));

// 3. 설정에 추가
interface ArticleCleanSettings {
  providers: {
    // ...
    newai: {
      enabled: boolean;
      apiKey: string;
      model: string;
    };
  };
}
```

### 2. 새로운 콘텐츠 유형 추가

```typescript
// PromptManager에 새로운 유형 추가
class PromptManager {
  getContentTypeInstructions(type: string): string {
    switch (type) {
      // ... 기존 케이스들
      case 'recipe':
        return '레시피 형식으로 정리하세요. 재료, 조리 순서, 팁을 명확히 구분하세요.';
      case 'tutorial':
        return '튜토리얼 형식으로 정리하세요. 단계별 지침을 명확히 하세요.';
      default:
        return '일반 기사 형식으로 정리하세요.';
    }
  }
}
```

---

## 테스트 아키텍처

```
tests/
├── unit/
│   ├── SectionDetector.test.ts
│   ├── ContentProcessor.test.ts
│   ├── PromptManager.test.ts
│   └── UsageTracker.test.ts
├── integration/
│   ├── OpenAIProvider.test.ts
│   ├── ClaudeProvider.test.ts
│   └── GeminiProvider.test.ts
└── e2e/
    ├── full-workflow.test.ts
    └── error-scenarios.test.ts
```

---

## 빌드 및 배포 파이프라인

```
┌─────────────────────────────────────────────────┐
│              개발 환경                           │
│  - TypeScript 소스 코드                         │
│  - npm install                                  │
│  - npm run dev (watch mode)                     │
└─────────────────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────────────┐
│              빌드 단계                           │
│  - TypeScript 컴파일                            │
│  - esbuild 번들링                               │
│  - 코드 최소화                                   │
│  - manifest.json 생성                           │
└─────────────────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────────────┐
│              테스트 단계                         │
│  - Unit tests                                   │
│  - Integration tests                            │
│  - Lint 검사                                     │
└─────────────────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────────────┐
│              패키징                              │
│  - main.js                                      │
│  - manifest.json                                │
│  - styles.css                                   │
│  - README.md                                    │
└─────────────────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────────────┐
│              배포                                │
│  - GitHub Release                               │
│  - Obsidian Community Plugin 제출              │
└─────────────────────────────────────────────────┘
```

---

**문서 버전**: 1.0
**작성일**: 2024-12-31
