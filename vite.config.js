// Author : Zainul - Engineer PT. Elmecon Multikencana
import { defineConfig } from 'vite';
export default defineConfig({ base: './', build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 900 } });
