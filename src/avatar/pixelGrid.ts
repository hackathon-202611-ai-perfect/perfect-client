// 논리 픽셀 버퍼. 아바타를 먼저 여기에 그린 뒤 외곽선을 자동으로 두르고 캔버스로 옮긴다.
export type Px = string | null;

export class PixelGrid {
  readonly px: Px[];
  /** 이후 그리기 호출에 더해지는 오프셋 (걷기 바운스용) */
  dx = 0;
  dy = 0;

  constructor(readonly w: number, readonly h: number) {
    this.px = new Array(w * h).fill(null);
  }

  set(x: number, y: number, c: Px) {
    const X = x + this.dx;
    const Y = y + this.dy;
    if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) return;
    this.px[Y * this.w + X] = c;
  }

  get(x: number, y: number): Px {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null;
    return this.px[y * this.w + x];
  }

  rect(x: number, y: number, w: number, h: number, c: Px) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
  }

  /** 모서리를 계단식으로 깎은 사각형. r = 깎는 칸 수 */
  roundRect(x: number, y: number, w: number, h: number, r: number, c: Px) {
    for (let j = 0; j < h; j++) {
      const fromEdge = Math.min(j, h - 1 - j);
      const cut = Math.max(0, r - fromEdge);
      this.rect(x + cut, y + j, w - cut * 2, 1, c);
    }
  }

  /** 테두리만 있는 사각형 */
  ring(x: number, y: number, w: number, h: number, c: Px) {
    this.rect(x, y, w, 1, c);
    this.rect(x, y + h - 1, w, 1, c);
    this.rect(x, y, 1, h, c);
    this.rect(x + w - 1, y, 1, h, c);
  }

  /** 위쪽이 뾰족한 삼각형 머리카락 한 가닥 (cx 중심, top 에서 시작, rows 줄) */
  spike(cx: number, top: number, rows: number, c: Px) {
    for (let j = 0; j < rows; j++) {
      const half = Math.floor((j + 1) / 2);
      this.rect(cx - half, top + j, half * 2 + 1, 1, c);
    }
  }

  /** 오프셋을 무시하고 위쪽 줄들을 지운다 */
  clearAbove(y: number) {
    for (let i = 0; i < y * this.w; i++) this.px[i] = null;
  }

  mirrorX(): PixelGrid {
    const g = new PixelGrid(this.w, this.h);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) g.px[y * this.w + x] = this.get(this.w - 1 - x, y);
    return g;
  }

  /** 칠해진 칸과 상하좌우로 맞닿은 빈 칸을 외곽선 색으로 채운다 */
  outline(color: string) {
    const src = this.px.slice();
    const filled = (x: number, y: number) => x >= 0 && y >= 0 && x < this.w && y < this.h && src[y * this.w + x] !== null;
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (src[y * this.w + x] !== null) continue;
        if (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)) this.px[y * this.w + x] = color;
      }
    }
  }

  /** 같은 색이 이어지는 가로 구간을 묶어 fillRect 로 그린다 */
  blit(ctx: CanvasRenderingContext2D, ox: number, oy: number, s: number) {
    for (let y = 0; y < this.h; y++) {
      let x = 0;
      while (x < this.w) {
        const c = this.px[y * this.w + x];
        let end = x + 1;
        while (end < this.w && this.px[y * this.w + end] === c) end++;
        if (c) {
          ctx.fillStyle = c;
          ctx.fillRect(ox + x * s, oy + y * s, (end - x) * s, s);
        }
        x = end;
      }
    }
  }
}
