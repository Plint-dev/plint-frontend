import { JOB_LABEL } from '@/types/code';

import type { RoleCount } from '@/features/matching/types';

interface PostTitleProps {
  title: string | null;
  roles: RoleCount[];
}

// 공고 제목. 제목 없이 임시 저장한 공고(또는 제목이 생기기 전 공고)는 역할 이름 + 흐린 '제목 없음'
const PostTitle = ({ title, roles }: PostTitleProps) => {
  const trimmed = title?.trim();
  if (trimmed) return <>{trimmed}</>;
  const roleNames = roles.map((role) => JOB_LABEL[role.role]).join(' · ');
  return (
    <>
      {roleNames && `${roleNames} `}
      <span className="font-normal text-fg-sub">제목 없음</span>
    </>
  );
};

export default PostTitle;
