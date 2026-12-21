import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        'lucide-react',
        '@cloudscape-design/global-styles',
        '@cloudscape-design/collection-hooks',
        '@cloudscape-design/components/alert',
        '@cloudscape-design/components/app-layout',
        '@cloudscape-design/components/autosuggest',
        '@cloudscape-design/components/badge',
        '@cloudscape-design/components/bar-chart',
        '@cloudscape-design/components/box',
        '@cloudscape-design/components/button',
        '@cloudscape-design/components/checkbox',
        '@cloudscape-design/components/collection-preferences',
        '@cloudscape-design/components/column-layout',
        '@cloudscape-design/components/container',
        '@cloudscape-design/components/flashbar',
        '@cloudscape-design/components/form-field',
        '@cloudscape-design/components/grid',
        '@cloudscape-design/components/header',
        '@cloudscape-design/components/i18n',
        '@cloudscape-design/components/i18n/messages/all.ar',
        '@cloudscape-design/components/i18n/messages/all.de',
        '@cloudscape-design/components/i18n/messages/all.en',
        '@cloudscape-design/components/i18n/messages/all.es',
        '@cloudscape-design/components/i18n/messages/all.fr',
        '@cloudscape-design/components/i18n/messages/all.it',
        '@cloudscape-design/components/i18n/messages/all.ja',
        '@cloudscape-design/components/i18n/messages/all.pt-BR',
        '@cloudscape-design/components/input',
        '@cloudscape-design/components/key-value-pairs',
        '@cloudscape-design/components/line-chart',
        '@cloudscape-design/components/modal',
        '@cloudscape-design/components/pagination',
        '@cloudscape-design/components/pie-chart',
        '@cloudscape-design/components/progress-bar',
        '@cloudscape-design/components/segmented-control',
        '@cloudscape-design/components/select',
        '@cloudscape-design/components/side-navigation',
        '@cloudscape-design/components/space-between',
        '@cloudscape-design/components/status-indicator',
        '@cloudscape-design/components/table',
        '@cloudscape-design/components/tabs',
        '@cloudscape-design/components/textarea',
        '@cloudscape-design/components/text-filter',
        '@cloudscape-design/components/theming',
        '@cloudscape-design/components/toggle',
        '@cloudscape-design/components/top-navigation',
      ],
    },
    build: { chunkSizeWarningLimit: 5000 },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
