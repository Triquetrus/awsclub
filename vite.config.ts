import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';
import {siteConfig} from './src/config/siteConfig';
import {resolveApplyAction} from './src/lib/applyRedirect';

function applyRedirectPlugin(): Plugin {
  const attachMiddleware = (middlewares: {
    use: (
      handler: (
        req: {url?: string},
        res: {statusCode: number; setHeader: (k: string, v: string) => void; end: (body?: string) => void},
        next: () => void,
      ) => void,
    ) => void;
  }) => {
    middlewares.use((req, res, next) => {
      if (!req.url) return next();
      const parsed = new URL(req.url, 'http://localhost');
      if (parsed.pathname !== '/apply' && parsed.pathname !== '/apply/') {
        return next();
      }
      if (parsed.searchParams.get('preview') === '1') {
        return next();
      }
      const resolution = resolveApplyAction(siteConfig);
      if (resolution.kind === 'redirect') {
        res.statusCode = 302;
        res.setHeader('Location', resolution.location);
        res.setHeader('Cache-Control', 'no-store');
        res.end();
        return;
      }
      return next();
    });
  };

  return {
    name: 'apply-redirect-middleware',
    configureServer(server) {
      attachMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares);
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      applyRedirectPlugin(),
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
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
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
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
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
