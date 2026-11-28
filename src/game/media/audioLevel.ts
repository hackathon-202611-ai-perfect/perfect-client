// Web Audio AnalyserNode로 마이크 입력 레벨을 측정한다. 스피커 재생 없음.
export function createAudioLevelMonitor(
  stream: MediaStream,
  onLevel: (level: number) => void,
  fps = 15,
): () => void {
  const ctx = new AudioContext();
  const source = ctx.createMediaStreamSource(stream);
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 256;
  // destination에 연결하지 않아 스피커로 재생되지 않음
  source.connect(analyser);

  const data = new Uint8Array(analyser.frequencyBinCount);
  const interval = 1000 / fps;
  let lastTime = 0;
  let rafId = 0;

  // AudioContext가 suspended 상태(자동재생 정책)이면 resume 시도
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {/* 실패해도 마이크는 유지 */});
  }

  function tick(now: number) {
    rafId = requestAnimationFrame(tick);
    if (now - lastTime < interval) return;
    lastTime = now;

    // suspended 상태 재시도
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {/* 무시 */});
      onLevel(0);
      return;
    }

    analyser.getByteFrequencyData(data);
    let sum = 0;
    for (let i = 0; i < data.length; i++) sum += data[i];
    const avg = sum / data.length / 255;
    onLevel(Math.min(1, avg * 3)); // 0~1, 약간 증폭
  }

  rafId = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(rafId);
    void ctx.close().catch(() => {/* 무시 */});
  };
}
