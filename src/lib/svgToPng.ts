// SVG 로고는 서버에 올리기 전에 PNG로 바꿈 (SVG 안의 스크립트가 실행될 수 있어 서버는 SVG를 받지 않음)

// 바꾼 PNG의 긴 변 (사이드바 · 설정 화면에서 선명하게 보일 만큼)
const LONG_SIDE = 1024;

const loadImage = (url: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('SVG를 읽지 못했어요'));
    image.src = url;
  });

export const isSvgFile = (file: File) =>
  file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg');

export const svgToPng = async (file: File): Promise<File> => {
  const url = URL.createObjectURL(file);
  try {
    const image = await loadImage(url);
    // 크기가 없는 SVG는 정사각형으로
    const width = image.naturalWidth || LONG_SIDE;
    const height = image.naturalHeight || LONG_SIDE;
    const scale = LONG_SIDE / Math.max(width, height);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const context = canvas.getContext('2d');
    if (!context) throw new Error('SVG를 바꾸지 못했어요');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/png'),
    );
    if (!blob) throw new Error('SVG를 바꾸지 못했어요');
    return new File([blob], file.name.replace(/\.svg$/i, '') + '.png', {
      type: 'image/png',
    });
  } finally {
    URL.revokeObjectURL(url);
  }
};
