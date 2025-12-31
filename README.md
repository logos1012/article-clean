# Article-Clean

> AI-powered web clipping content cleaner for Obsidian

[![GitHub release](https://img.shields.io/github/v/release/yourusername/article-clean)](https://github.com/yourusername/article-clean/releases)
[![License](https://img.shields.io/github/license/yourusername/article-clean)](LICENSE)

Article-Clean은 웹 클리핑한 콘텐츠에서 광고, 사이드바, 푸터 등의 노이즈를 AI로 제거하고, 깔끔한 본문만 남기는 Obsidian 플러그인입니다.

## ✨ 주요 기능

- 🤖 **AI 기반 콘텐츠 정리**: OpenAI, Claude, Gemini 지원
- ✂️ **선택 기반 처리**: 원하는 텍스트만 선택하여 정리
- 💰 **비용 추정**: API 호출 전 예상 비용 확인
- ⏮️ **실행 취소**: 원본 복원 지원
- 📊 **사용량 추적**: 토큰 및 비용 통계
- 🎯 **다양한 콘텐츠 타입**: 뉴스, 블로그, 학술 논문 지원

## 🚀 설치 방법

### BRAT를 통한 설치 (권장)

1. [BRAT 플러그인](https://github.com/TfTHacker/obsidian42-brat) 설치
2. BRAT 설정에서 "Add Beta plugin" 클릭
3. 다음 URL 입력: `yourusername/article-clean`
4. "Add Plugin" 클릭

### 수동 설치

1. [최신 릴리즈](https://github.com/yourusername/article-clean/releases) 다운로드
2. `main.js`, `manifest.json` 파일을 vault의 `.obsidian/plugins/article-clean/` 폴더에 복사
3. Obsidian에서 플러그인 활성화

## 📖 사용 방법

### 1️⃣ API 키 설정

**설정** → **Article-Clean**에서 API 키 입력:
- OpenAI API 키: `sk-...`
- Claude API 키: `sk-ant-...`
- Gemini API 키

### 2️⃣ 텍스트 정리하기

1. **정리할 텍스트 선택**
   - 웹에서 복사한 기사 전체를 드래그하여 선택

2. **실행** (3가지 방법)
   - **방법 1**: 왼쪽 사이드바 ✨ 아이콘 클릭
   - **방법 2**: `Ctrl/Cmd+P` → "선택된 텍스트 정리"
   - **방법 3**: 선택한 텍스트에서 우클릭 → "✨ 선택된 텍스트 정리"

3. **비용 확인 후 계속**

4. **결과 확인**
   - 광고, 사이드바, 푸터가 제거된 깔끔한 본문

## 🎬 사용 예시

### 입력 (웹 클리핑)
```markdown
[광고] 최고의 제품을 만나보세요!

서울, 2024년 12월 31일 - 새로운 AI 기술이 발표되었다.
이 기술은 자연어 처리 성능을 크게 향상시켰다.

주요 특징:
- 빠른 처리 속도
- 높은 정확도

> "획기적인 발전입니다" - 전문가

관련 기사 더보기:
- [링크] 이전 기사
- [링크] 다른 뉴스

[광고] 지금 구독하세요!
```

### 출력 (정리 후)
```markdown
서울, 2024년 12월 31일 - 새로운 AI 기술이 발표되었다.
이 기술은 자연어 처리 성능을 크게 향상시켰다.

주요 특징:
- 빠른 처리 속도
- 높은 정확도

> "획기적인 발전입니다" - 전문가
```

## ⚙️ 설정 옵션

| 설정 | 설명 | 기본값 |
|------|------|--------|
| 기본 AI 제공자 | 사용할 AI 모델 선택 | OpenAI |
| 비용 경고 표시 | API 호출 전 비용 확인 모달 | 활성화 |
| 콘텐츠 유형 | 뉴스/블로그/학술/일반 | 뉴스 |
| 보존 요소 | 유지할 마크다운 요소 | 목록, 인용구, 링크 등 |

## 🔑 지원 AI 모델

| 제공자 | 모델 | 비용 (per 1M tokens) |
|--------|------|---------------------|
| OpenAI | GPT-4o | ~$6.25 |
| Claude | Claude 3.5 Sonnet | $3-15 |
| Gemini | Gemini Pro | 무료 |

## 📝 프롬프트 원칙

Article-Clean은 다음 원칙으로 콘텐츠를 정리합니다:

**절대 변경하지 않음:**
- 기사 본문 내용 (한 글자도 수정하지 않음)
- 제목, 부제목, 저자, 날짜
- 인용구, 목록, 링크, 이미지

**제거 대상:**
- 광고 ([광고], [AD], [후원] 등)
- 사이드바 (인기 기사, 추천 기사)
- 푸터 (저작권, 연락처)
- 소셜 미디어 버튼
- 관련 기사 링크

## 🛠️ 개발

### 요구사항

- Node.js 18+
- npm

### 빌드

```bash
# 의존성 설치
npm install

# 개발 빌드
npm run dev

# 프로덕션 빌드
npm run build
```

### 프로젝트 구조

```
Article-Clean/
├── src/
│   ├── main.ts                 # 플러그인 진입점
│   ├── settings.ts             # 기본 설정
│   ├── types/                  # TypeScript 타입
│   ├── ui/                     # UI 컴포넌트
│   │   └── SettingsTab.ts
│   ├── core/                   # 핵심 로직
│   │   ├── ContentProcessor.ts
│   │   └── UndoManager.ts
│   ├── ai/                     # AI 통합
│   │   ├── OpenAIProvider.ts
│   │   ├── ClaudeProvider.ts
│   │   ├── GeminiProvider.ts
│   │   ├── PromptManager.ts
│   │   └── CostEstimator.ts
│   └── utils/                  # 유틸리티
│       └── UsageTracker.ts
├── manifest.json
├── package.json
└── README.md
```

## 🤝 기여

이슈와 PR을 환영합니다!

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 라이선스

MIT License - 자세한 내용은 [LICENSE](LICENSE) 파일을 참조하세요.

## 🙏 감사의 말

- [Obsidian](https://obsidian.md/) - 플랫폼 제공
- [OpenAI](https://openai.com/) - GPT API
- [Anthropic](https://anthropic.com/) - Claude API
- [Google](https://ai.google.dev/) - Gemini API

## 📧 문의

문제가 있거나 제안사항이 있으시면 [GitHub Issues](https://github.com/yourusername/article-clean/issues)에 등록해주세요.

---

Made with ❤️ for Obsidian users
