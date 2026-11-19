// 이름 뒤 '으로/로'. 한글은 받침(ㄹ 받침은 '로'), 숫자 · 영문은 끝 글자를 읽은 소리로 고름
const DIGIT_HAS_BATCHIM: Record<string, boolean> = {
  '0': true, // 영
  '1': false, // 일 (ㄹ)
  '2': false,
  '3': true, // 삼
  '4': false,
  '5': false,
  '6': true, // 육
  '7': false, // 칠 (ㄹ)
  '8': false, // 팔 (ㄹ)
  '9': false,
};

// 영문 끝 글자가 받침 소리로 끝나는 경우 (liaison → 리에종으로, app → 앱으로)
const LATIN_BATCHIM = /[bcdgkmnpqt]$/i;

const needsEuro = (name: string) => {
  const last = name.trim().slice(-1);
  if (!last) return false;
  const code = last.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) {
    const batchim = (code - 0xac00) % 28;
    return batchim !== 0 && batchim !== 8;
  }
  if (last in DIGIT_HAS_BATCHIM) return DIGIT_HAS_BATCHIM[last];
  return LATIN_BATCHIM.test(last);
};

export const withEuro = (name: string) =>
  `${name}${needsEuro(name) ? '으로' : '로'}`;
