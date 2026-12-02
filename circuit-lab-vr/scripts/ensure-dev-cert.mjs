import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CERT_MAX_AGE_MS = 200 * 24 * 60 * 60 * 1000;

export function getLanIPv4Addresses() {
  const interfaces = os.networkInterfaces();
  const preferred = [];
  const others = [];
  for (const [name, list] of Object.entries(interfaces)) {
    for (const info of list || []) {
      if (info.family !== 'IPv4' || info.internal) continue;
      if (/^(en0|en1|wlan|wi-fi)/i.test(name)) preferred.push(info.address);
      else others.push(info.address);
    }
  }
  return [...new Set([...preferred, ...others])];
}

function sameIPs(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
  const sa = [...a].sort();
  const sb = [...b].sort();
  return sa.every((ip, i) => ip === sb[i]);
}

function buildOpenSSLConfig(ips) {
  const altLines = ['DNS.1 = localhost', 'IP.1 = 127.0.0.1'];
  ips.forEach((ip, idx) => {
    altLines.push(`IP.${idx + 2} = ${ip}`);
  });
  return `[req]
default_bits = 2048
prompt = no
default_md = sha256
distinguished_name = dn
x509_extensions = v3_req

[dn]
CN = VOLT SPACE Local VR Dev

[v3_req]
basicConstraints = CA:FALSE
keyUsage = digitalSignature, keyEncipherment
extendedKeyUsage = serverAuth
subjectAltName = @alt_names

[alt_names]
${altLines.join('\n')}
`;
}

export function ensureDevCert(certDir) {
  fs.mkdirSync(certDir, { recursive: true });
  const keyPath = path.join(certDir, 'dev.key');
  const certPath = path.join(certDir, 'dev.crt');
  const metaPath = path.join(certDir, 'meta.json');
  const ips = getLanIPv4Addresses();

  let reuse = false;
  if (fs.existsSync(keyPath) && fs.existsSync(certPath) && fs.existsSync(metaPath)) {
    try {
      const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
      const fresh = typeof meta.createdAt === 'number' && Date.now() - meta.createdAt < CERT_MAX_AGE_MS;
      if (fresh && sameIPs(meta.ips, ips)) reuse = true;
    } catch {
      reuse = false;
    }
  }

  if (!reuse) {
    const confPath = path.join(certDir, 'openssl.cnf');
    fs.writeFileSync(confPath, buildOpenSSLConfig(ips), 'utf8');
    try {
      execFileSync(
        'openssl',
        [
          'req',
          '-x509',
          '-nodes',
          '-newkey',
          'rsa:2048',
          '-keyout',
          keyPath,
          '-out',
          certPath,
          '-days',
          '365',
          '-config',
          confPath,
        ],
        { stdio: 'pipe' },
      );
      fs.writeFileSync(metaPath, JSON.stringify({ ips, createdAt: Date.now() }, null, 2), 'utf8');
    } finally {
      if (fs.existsSync(confPath)) fs.unlinkSync(confPath);
    }
  }

  return {
    key: fs.readFileSync(keyPath),
    cert: fs.readFileSync(certPath),
    ips,
    keyPath,
    certPath,
  };
}
