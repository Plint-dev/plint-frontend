interface OpinionStatusIconProps {
  isAnswered: boolean;
}

// 의견 요청 답변 여부 (빈 동그라미 · 초록 체크)
const OpinionStatusIcon = ({ isAnswered }: OpinionStatusIconProps) => {
  return (
    <>
      <svg
        width={16}
        height={16}
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        {isAnswered ? (
          <>
            <path
              d="M8 14.6667C11.6819 14.6667 14.6667 11.6819 14.6667 8C14.6667 4.3181 11.6819 1.33333 8 1.33333C4.3181 1.33333 1.33333 4.3181 1.33333 8C1.33333 11.6819 4.3181 14.6667 8 14.6667Z"
              className="fill-success"
            />
            <path
              d="M5 8.33333L7 10.3333L11 6.33333"
              stroke="white"
              strokeWidth="1.46667"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        ) : (
          <path
            d="M14.3333 8C14.3333 11.4978 11.4978 14.3333 8 14.3333C4.5022 14.3333 1.66667 11.4978 1.66667 8C1.66667 4.5022 4.5022 1.66667 8 1.66667C11.4978 1.66667 14.3333 4.5022 14.3333 8Z"
            className="stroke-border-strong"
          />
        )}
      </svg>
      <span className="sr-only">{isAnswered ? '답변 완료' : '답변 전'}</span>
    </>
  );
};

export default OpinionStatusIcon;
