import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import siteData from './plugin/site-data.js';

export default defineConfig(({ isPreview }) => ({
  // Relatieve adressen: de site werkt ook in een submap op de server.
  base: './',
  plugins: [react(), siteData()],
  // "assets" is al van de foto's en PDF's van de site.
  build: { assetsDir: 'app' },
  // In "preview" bestaat elke pagina als bestand, in "dev" vangt index.html alles op.
  appType: isPreview ? 'mpa' : 'spa',
}));
