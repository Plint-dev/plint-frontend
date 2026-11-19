import PageTop from '@/components/layout/PageTop';

interface HomeHeadingProps {
  title: string;
  description?: string;
}

// 02 홈 인사말 (상단 고정). 문구는 화면마다 가장 급한 일 하나로 정함
const HomeHeading = ({ title, description }: HomeHeadingProps) => {
  return (
    <PageTop>
      <div className="flex flex-col gap-0.5 leading-normal">
        <h1 className="text-[26px] font-semibold tracking-[-0.02em]">
          {title}
        </h1>
        {description && (
          <p className="text-[13px] text-fg-sub">{description}</p>
        )}
      </div>
    </PageTop>
  );
};

export default HomeHeading;
