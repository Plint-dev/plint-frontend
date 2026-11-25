// 기술 고르기 기본 목록 (공식 표기 그대로). 목록에 없는 건 '기타'로 직접 입력
export const SKILL_GROUPS: { label: string; skills: string[] }[] = [
  {
    label: '언어',
    skills: [
      'JavaScript',
      'TypeScript',
      'Java',
      'Kotlin',
      'Python',
      'Swift',
      'Go',
      'C',
      'C++',
      'C#',
    ],
  },
  { label: '프론트엔드', skills: ['React', 'Next.js', 'Vue', 'Svelte'] },
  {
    label: '백엔드',
    skills: ['Spring', 'Node.js', 'NestJS', 'Express', 'Django', 'FastAPI'],
  },
  {
    label: '모바일',
    skills: ['Flutter', 'React Native', 'Android', 'iOS'],
  },
  {
    label: '데이터 · 인프라',
    skills: [
      'MySQL',
      'PostgreSQL',
      'MongoDB',
      'Redis',
      'AWS',
      'Docker',
      'Kubernetes',
    ],
  },
  { label: '디자인 · 협업', skills: ['Figma', 'Git'] },
];

const PRESET_SKILLS = SKILL_GROUPS.flatMap((group) => group.skills);

// 'react' → 'React'. 기본 목록에 없으면 undefined
export const findPresetSkill = (value: string) => {
  const key = value.trim().toLowerCase();
  return PRESET_SKILLS.find((skill) => skill.toLowerCase() === key);
};

export const isSameSkill = (a: string, b: string) =>
  a.trim().toLowerCase() === b.trim().toLowerCase();
