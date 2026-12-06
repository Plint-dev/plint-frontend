import { FIGMA_KIND } from '@/types/code';

import type { FigmaKind } from '@/types/code';

export const FIGMA_KIND_LABEL: Record<FigmaKind, string> = {
  [FIGMA_KIND.DESIGN]: '디자인',
  [FIGMA_KIND.PROTOTYPE]: '프로토타입',
  [FIGMA_KIND.FIGJAM]: 'FigJam',
};

// 서버(FIG-01)와 같은 기준으로 먼저 걸러 피그마 링크가 아니면 묻지 않음: https://(www.)figma.com/{design|file|proto|board}/{파일 키}
export const isFigmaFileUrl = (value: string) =>
  /^https:\/\/(www\.)?figma\.com\/(design|file|proto|board)\/[0-9A-Za-z]{22,128}(\/|\?|#|$)/i.test(
    value.trim(),
  );

export const SHARE_NOTICE =
  '팀원도 보려면 피그마에서 공유를 "링크가 있는 누구나 보기"로 바꿔 주세요.\n공유가 막혀 있으면 미리보기 대신 피그마로 가는 링크만 보여요.';

// 같은 프로젝트에 같은 이름이 있을 때 (FIGMA_409_DUPLICATED_NAME)
export const DUPLICATED_NAME_ERROR = '같은 이름의 링크가 이미 있어요';
