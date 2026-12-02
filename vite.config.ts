import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Output to build-web so /dist/shipuai.apk and /dist/shipuai.aab are never overwritten
export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'build-web',
    emptyOutDir: true
  }
});
