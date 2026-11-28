/* Vite 설정: API_URL(기본 http://localhost:3001)로 /api, /socket.io 프록시 */
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const api = env.API_URL || 'http://localhost:3001';
  return {
    plugins: [react()],
    build: { chunkSizeWarningLimit: 1600 }, // Phaser(~1.5MB)는 /office 청크로 분리됨
    server: {
      host: true,
      port: Number(env.PORT) || 5173,
      fs: { allow: ['.'] }, // ./shared 서브모듈 소스 접근 허용
      proxy: {
        '/api': api,
        '/socket.io': { target: api, ws: true },
      },
    },
    preview: { proxy: { '/api': api, '/socket.io': { target: api, ws: true } } },
  };
});
