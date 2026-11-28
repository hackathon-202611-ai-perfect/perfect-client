// 화면 공유 video 엘리먼트의 현재 프레임을 캔버스에 그려 base64 JPEG로 돌려준다.
// 아바타 위 썸네일 용도이므로 작게 캡처 (160x90).

const MAX_W = 1280;
const MAX_H = 720;
const JPEG_QUALITY = 0.6;

let canvas: HTMLCanvasElement | null = null;

export function captureFrame(video: HTMLVideoElement): string | null {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return null;
  try {
    const scale = Math.min(1, MAX_W / vw, MAX_H / vh);
    const w = Math.max(1, Math.round(vw * scale));
    const h = Math.max(1, Math.round(vh * scale));
    canvas ??= document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, w, h);
    const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
    return dataUrl.replace(/^data:image\/jpeg;base64,/, '');
  } catch (err) {
    console.warn('[screen] 프레임 캡처 실패', err);
    return null;
  }
}
