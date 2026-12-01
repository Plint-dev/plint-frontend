// 회사 색상 하나로 라이트 · 다크에 쓸 포인트 색과 사이드바 색을 만듦. 오류 · 성공 같은 상태 색은 바꾸지 않음

type Rgb = [number, number, number];

// 글자가 잘 보이는 최소 대비 (WCAG AA)
const MIN_CONTRAST = 4.5;
const WHITE: Rgb = [255, 255, 255];
const BLACK: Rgb = [0, 0, 0];

// globals.css의 바탕 색과 같게. 포인트 색 글자가 놓이는 바탕 중 대비가 가장 낮은 것
const LIGHT_PAGE: Rgb = [242, 243, 245];
const LIGHT_SECONDARY: Rgb = [230, 233, 240];
const DARK_PAGE: Rgb = [15, 17, 21];
const DARK_SURFACE: Rgb = [22, 24, 29];
const DARK_SECONDARY: Rgb = [42, 46, 55];
const DARK_TEXT = '#0f1420';

const HEX_PATTERN = /^#[0-9a-f]{6}$/i;
export const isHexColor = (value: string) => HEX_PATTERN.test(value);

const toRgb = (hex: string): Rgb => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

const toHex = (rgb: Rgb) =>
  `#${rgb.map((value) => Math.round(value).toString(16).padStart(2, '0')).join('')}`;

// amount만큼 color를 base에 섞음 (1이면 color 그대로)
const mix = (color: Rgb, base: Rgb, amount: number): Rgb => [
  color[0] * amount + base[0] * (1 - amount),
  color[1] * amount + base[1] * (1 - amount),
  color[2] * amount + base[2] * (1 - amount),
];

const luminance = (rgb: Rgb) => {
  const [r, g, b] = rgb.map((value) => {
    const ratio = value / 255;
    return ratio <= 0.03928 ? ratio / 12.92 : ((ratio + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a: Rgb, b: Rgb) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};

// 바탕들 위에서 잘 보일 때까지 toward(검정 · 흰색) 쪽으로 조금씩 옮김
const adjust = (
  color: Rgb,
  toward: Rgb,
  getBackgrounds: (candidate: Rgb) => Rgb[],
) => {
  for (let amount = 1; amount > 0; amount -= 0.02) {
    const candidate = mix(color, toward, amount);
    if (
      getBackgrounds(candidate).every(
        (background) => contrast(candidate, background) >= MIN_CONTRAST,
      )
    ) {
      return candidate;
    }
  }
  return toward;
};

// 다크에서 사이드바가 바탕에 묻히지 않을 만큼의 차이
const MIN_SIDEBAR_GAP = 1.6;

// 다크 바탕과 구분될 때까지 밝힘 (검정 · 먹색처럼 아주 어두운 색만). 흰 글자가 읽히는 만큼만
const liftForDark = (color: Rgb) => {
  for (let amount = 0; amount < 1; amount += 0.02) {
    const candidate = mix(WHITE, color, amount);
    if (contrast(WHITE, candidate) < MIN_CONTRAST) break;
    if (contrast(candidate, DARK_PAGE) >= MIN_SIDEBAR_GAP) return candidate;
  }
  return color;
};

// 칠한 바탕 위 글자: 흰색이 이만큼 읽히면 흰색, 아니면 검정 (메뉴 · 버튼 글자는 굵어서 3이면 충분)
const MIN_WHITE_TEXT = 3;

const SIDEBAR_TEXT = {
  white: { fg: '#ffffff', tone: '255 255 255' },
  black: { fg: '#17181a', tone: '0 0 0' },
};

// 고른 색으로 칠한 바탕 위 글자: 흰색이 읽히면 흰색, 아니면 검정
const textOn = (background: Rgb) =>
  contrast(WHITE, background) >= MIN_WHITE_TEXT
    ? SIDEBAR_TEXT.white
    : SIDEBAR_TEXT.black;

// 버튼처럼 칠하는 바탕: 글자로도 읽히게 맞춘 진한 포인트 색 (사이드바의 지금 메뉴와 같은 색)
const getFillVars = (fill: Rgb, onFill: string) => `
  --color-primary-fill: ${toHex(fill)};
  --color-on-primary-fill: ${onFill};
`;

// 지금 메뉴 칸이 사이드바 바탕과 이만큼은 달라야 보임
const MIN_ACTIVE_GAP = 1.25;

// 사이드바는 고른 색 그대로 칠하고 글자색만 맞춤. 지금 메뉴 칸은 버튼과 같은 색
// (고른 색이 이미 진해 버튼 색과 같으면 글자색 쪽으로 조금 옮겨 구분)
const getSidebarVars = (background: Rgb, fill: Rgb, onFill: string) => {
  const text = textOn(background);
  const isFillVisible = contrast(fill, background) >= MIN_ACTIVE_GAP;
  const active = isFillVisible
    ? fill
    : mix(background, text === SIDEBAR_TEXT.white ? WHITE : BLACK, 0.8);
  return `
  --color-sidebar: ${toHex(background)};
  --color-sidebar-line: ${toHex(mix(background, BLACK, 0.85))};
  --color-sidebar-hover: rgb(${text.tone} / 0.1);
  --color-nav-active: ${toHex(active)};
  --nav-active-fg: ${isFillVisible ? onFill : text.fg};
  --color-fg: ${text.fg};
  --color-fg-sub: rgb(${text.tone} / 0.75);
  --color-fg-muted: rgb(${text.tone} / 0.7);
  --color-fg-faint: rgb(${text.tone} / 0.7);
  --color-line: rgb(${text.tone} / 0.2);
  --color-avatar: rgb(${text.tone} / 0.18);
  --color-primary: ${text.fg};
`;
};

const lightSoft = (color: Rgb) => mix(color, WHITE, 0.1);
const darkSoft = (color: Rgb) => mix(color, DARK_SURFACE, 0.2);

type BrandTheme = 'light' | 'dark';

// 테마 하나의 포인트 색 · 사이드바 값
const getThemeVars = (hex: string, theme: BrandTheme) => {
  const base = toRgb(hex);
  if (theme === 'light') {
    const light = adjust(base, BLACK, (color) => [
      LIGHT_PAGE,
      LIGHT_SECONDARY,
      lightSoft(color),
    ]);
    return {
      main: `
  --color-primary: ${toHex(light)};
  --color-on-primary: #ffffff;
  --color-primary-soft: ${toHex(lightSoft(light))};
  --color-nav-active: ${toHex(mix(light, LIGHT_PAGE, 0.14))};
${getFillVars(light, '#ffffff')}`,
      sidebar: getSidebarVars(base, light, '#ffffff'),
    };
  }
  const dark = adjust(base, WHITE, (color) => [
    DARK_SECONDARY,
    darkSoft(color),
  ]);
  return {
    main: `
  --color-primary: ${toHex(dark)};
  --color-on-primary: ${DARK_TEXT};
  --color-primary-soft: ${toHex(darkSoft(dark))};
  --color-nav-active: ${toHex(mix(dark, DARK_SURFACE, 0.18))};
${getFillVars(dark, DARK_TEXT)}`,
    // 다크에서는 아주 어두운 색만 바탕과 구분되게 밝힘
    sidebar: getSidebarVars(liftForDark(base), dark, DARK_TEXT),
  };
};

// 화면 전체 (html의 테마를 따라감). 사이드바는 고른 색 그대로
export const getBrandCss = (hex: string) => {
  const light = getThemeVars(hex, 'light');
  const dark = getThemeVars(hex, 'dark');
  return `:root {${light.main}}
:root[data-theme='dark'] {${dark.main}}
:root [data-brand-sidebar] {${light.sidebar}}
:root[data-theme='dark'] [data-brand-sidebar] {${dark.sidebar}}`;
};

// 미리 보기처럼 화면 일부만 (scope 안의 data-brand-preview가 사이드바). 화면 전체 색보다 우선
export const getScopedBrandCss = (
  hex: string,
  scope: string,
  theme: BrandTheme,
) => {
  const vars = getThemeVars(hex, theme);
  return `${scope} {${vars.main}}
${scope} [data-brand-preview] {${vars.sidebar}}`;
};

const STYLE_ID = 'brand-color';

// 색을 화면 전체에 적용 (null이면 기본 색). 라이트 · 다크 값을 같이 넣어 테마를 바꿔도 따라감
export const applyBrandColor = (hex: string | null) => {
  const current = document.getElementById(STYLE_ID);
  if (!hex || !isHexColor(hex)) {
    current?.remove();
    return;
  }
  const style = current ?? document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = getBrandCss(hex);
  if (!current) document.head.append(style);
};
