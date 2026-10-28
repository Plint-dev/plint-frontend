import { useId } from 'react';
import type { ReactNode } from 'react';

interface HomeSectionProps {
  title: string;
  children: ReactNode;
}

// 홈의 '결정해 주세요' · '내 태스크' 같은 제목 + 내용 묶음
const HomeSection = ({ title, children }: HomeSectionProps) => {
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3">
      <h2 id={titleId} className="text-[15px] leading-normal font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
};

export default HomeSection;
