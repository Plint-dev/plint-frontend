import { NOTICE_KIND } from '@/components/home/dashboard/noticeLabels';
import { cn } from '@/lib/cn';

import type { NoticeKind } from '@/features/home/types';

// 운영 콘솔 공지 종류 칩. 홈 공지 칩과 같은 색, 글자만 조금 큼
const AdminNoticeKindChip = ({ kind }: { kind: NoticeKind }) => (
  <span
    className={cn(
      'shrink-0 rounded px-1.5 py-px text-xs leading-normal font-medium',
      NOTICE_KIND[kind].className,
    )}
  >
    {NOTICE_KIND[kind].label}
  </span>
);

export default AdminNoticeKindChip;
