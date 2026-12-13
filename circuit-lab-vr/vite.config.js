import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { ensureDevCert, getLanIPv4Addresses } from './scripts/ensure-dev-cert.mjs';
import { mirrorSignalingPlugin } from './scripts/mirror-signaling-plugin.mjs';

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const useHttps = process.env.VITE_HTTPS === '1' || process.env.VITE_HTTPS === 'true';

export default defineConfig(({ command }) => {
  const enableHttps = useHttps && command !== 'build';
  const tls = enableHttps ? ensureDevCert(path.join(rootDir, '.cert')) : null;
  const httpsConfig = tls ? { key: tls.key, cert: tls.cert } : undefined;
  const ips = tls ? tls.ips : getLanIPv4Addresses();

  const base = process.env.VITE_BASE || '/';

  return {
    base,
    plugins: [mirrorSignalingPlugin({ https: enableHttps, ips })],
    server: {
      https: httpsConfig,
      watch: { usePolling: true, interval: 250 },
    },
    preview: {
      https: httpsConfig,
    },
  };
});
