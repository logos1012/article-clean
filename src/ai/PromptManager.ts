import { CleanOptions } from '../types';

export class PromptManager {
  buildPrompt(content: string, options: CleanOptions): string {
    if (options.customPrompt) {
      return options.customPrompt.replace('{content}', content);
    }

    const contentTypeInstructions = this.getContentTypeInstructions(options.contentType || 'general');

    return `⚠️ 중요: 기사 본문 내용은 한 글자도 변경하지 마세요. 절대로 요약, 의역, 재작성하지 마세요!

다음 웹 클리핑 콘텐츠에서 광고, 사이드바, 푸터, 네비게이션 등의 노이즈만 제거하세요.
기사의 제목, 부제목, 본문 내용은 원본 그대로 100% 유지해야 합니다.

${contentTypeInstructions}

보존할 요소: ${options.preserveElements.join(', ')}

**반드시 지켜야 할 규칙:**
1. 기사 본문의 모든 문장은 원본 그대로 유지 (한 글자도 바꾸지 말 것)
2. 광고, 사이드바, 푸터, 관련 기사 링크, 소셜 미디어 버튼 등만 제거
3. 제목, 부제목, 저자, 날짜, 본문 내용은 절대 수정 금지
4. 요약하거나 의역하지 말고 원문 그대로 복사

원본 콘텐츠:
${content}

정리된 마크다운으로 출력해주세요. 다른 설명이나 주석 없이 정리된 콘텐츠만 반환하세요.`;
  }

  getSystemPrompt(options: CleanOptions): string {
    return `당신은 웹 기사 클리닝 전문가입니다.

**핵심 원칙:**
- 기사 본문 내용은 절대 변경하지 마세요 (요약, 의역, 재작성 금지)
- 광고, 사이드바, 푸터, 관련 기사 링크 등 노이즈만 제거합니다
- 제목, 부제목, 저자, 날짜, 본문은 원본 그대로 100% 보존합니다

**제거 대상:**
- 광고 ([광고], [AD], [후원] 등)
- 사이드바 (인기 기사, 추천 기사 등)
- 푸터 (저작권, 연락처 등)
- 네비게이션 (메뉴, 버튼 등)
- 소셜 미디어 공유 버튼
- 관련 기사 링크 목록

**반드시 보존:**
- 기사 제목, 부제목
- 본문의 모든 문장 (한 글자도 변경 금지)
- 저자, 날짜, 출처
- 다음 마크다운 요소: ${options.preserveElements.join(', ')}

출력은 깔끔한 마크다운 형식이어야 하며, 다른 설명 없이 정리된 콘텐츠만 반환합니다.`;
  }

  private getContentTypeInstructions(type: string): string {
    switch (type) {
      case 'news':
        return '뉴스 기사입니다. 인용구와 5W1H 정보는 원문 그대로 유지하세요. 본문 내용을 절대 변경하지 마세요.';
      case 'blog':
        return '블로그 포스트입니다. 저자의 어조와 표현을 원본 그대로 유지하세요. 문체를 바꾸지 마세요.';
      case 'academic':
        return '학술 논문입니다. 인용, 참고문헌, 수식, 표, 그림을 정확히 보존하세요. 학술적 표현을 절대 바꾸지 마세요.';
      default:
        return '일반 기사입니다. 원본 내용을 그대로 유지하고 노이즈만 제거하세요.';
    }
  }
}
