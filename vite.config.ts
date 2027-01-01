import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// GitHub Pages serves the app from /sanchay/ (see npm run build:pages)
export default defineConfig({ base: process.env.BASE_PATH || '/', plugins: [react()] });
