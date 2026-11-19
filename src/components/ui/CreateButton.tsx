import Button from '@/components/ui/Button';
import PlusIcon from '@/components/ui/PlusIcon';

import type { ComponentProps } from 'react';

interface CreateButtonProps extends Omit<
  ComponentProps<typeof Button>,
  'variant' | 'size'
> {
  // 목록에 항목을 더하는 버튼이면 + 아이콘 (파일 올리기처럼 다른 동작이면 false)
  hasPlus?: boolean;
}

// 목록 화면 '새로 만들기' 버튼 (모든 목록 공통): 파란 채움 · 작은 크기(높이 32px · 13px, 필터 칩과 같은 높이), 고정 영역 제목 줄 오른쪽 끝에 둠
// 문구는 '{대상} 추가'. 초대 · 올리기처럼 추가가 아닌 동작은 그 동사 그대로
const CreateButton = ({
  hasPlus = true,
  children,
  ...props
}: CreateButtonProps) => (
  <Button variant="primary" size="sm" {...props}>
    {hasPlus && <PlusIcon />}
    {children}
  </Button>
);

export default CreateButton;
