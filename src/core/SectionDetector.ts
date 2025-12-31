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

    // 다음 ## 또는 # 헤딩 찾기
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
