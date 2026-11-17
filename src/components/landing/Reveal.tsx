import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

interface RevealProps {
  children: ReactNode;
  className?: string;
  // 같은 줄 안에서 조금 늦게 올라오게 (ms)
  delay?: number;
}

// 스크롤해서 화면에 들어오면 아래에서 살짝 올라오며 나타남 (한 번만)
// 움직임 줄이기 설정을 켠 사람에게는 처음부터 그대로 보임
const Reveal = ({ children, className, delay = 0 }: RevealProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const [isShown, setIsShown] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setIsShown(true);
        observer.disconnect();
      },
      { threshold: 0.2, rootMargin: '0px 0px -10% 0px' },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={cn(
        'transition-[opacity,translate] duration-700 ease-[cubic-bezier(0.25,1,0.5,1)]',
        !isShown && 'motion-safe:translate-y-6 motion-safe:opacity-0',
        className,
      )}
    >
      {children}
    </div>
  );
};

export default Reveal;
