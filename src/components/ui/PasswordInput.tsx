import { useState } from 'react';
import type { ComponentProps } from 'react';

import Input from '@/components/ui/Input';

type PasswordInputProps = Omit<
  ComponentProps<typeof Input>,
  'type' | 'trailing'
>;

// 비밀번호 칸: 오른쪽 눈 버튼으로 입력한 비밀번호를 보거나 숨김 (처음에는 숨김, 칸마다 따로)
const PasswordInput = (props: PasswordInputProps) => {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <Input
      {...props}
      type={isVisible ? 'text' : 'password'}
      // 보일 때 일반 글자 칸이 되므로 첫 글자 대문자 · 맞춤법 검사를 끔
      autoCapitalize="none"
      spellCheck={false}
      trailing={
        <button
          type="button"
          aria-label={isVisible ? '비밀번호 숨기기' : '비밀번호 보기'}
          // 입력하던 칸의 포커스 · 커서 위치를 그대로 둠
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => setIsVisible((prev) => !prev)}
          className="flex size-8 cursor-pointer items-center justify-center rounded-md text-fg-sub hover:text-fg focus-visible:outline-2 focus-visible:outline-primary"
        >
          <svg
            aria-hidden="true"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
            <circle cx="12" cy="12" r="3" />
            {isVisible && <path d="M4 4l16 16" />}
          </svg>
        </button>
      }
    />
  );
};

export default PasswordInput;
