import { createServer } from 'vite';
import { execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.dirname(fileURLToPath(import.meta.url));
const certDir = path.join(root, 'certs');
const keyPath = path.join(certDir, 'dev-key.pem');
const certPath = path.join(certDir, 'dev-cert.pem');

function lanAddresses() {
  const addresses = [];
  for (const entries of Object.values(os.networkInterfaces())) {
    for (const entry of entries || []) {
      if (entry.family === 'IPv4' && !entry.internal) addresses.push(entry.address);
    }
  }
  return addresses;
}

function opensslCandidates() {
  const names = ['openssl'];
  if (process.platform === 'win32') {
    names.push(
      'C:\\Program Files\\Git\\usr\\bin\\openssl.exe',
      'C:\\Program Files (x86)\\Git\\usr\\bin\\openssl.exe'
    );
  }
  return names;
}

function refreshCertificate() {
  fs.mkdirSync(certDir, { recursive: true });
  const names = ['DNS:localhost', 'IP:127.0.0.1', ...lanAddresses().map((address) => `IP:${address}`)];
  for (const bin of opensslCandidates()) {
    try {
      execFileSync(bin, [
        'req', '-x509', '-newkey', 'rsa:2048',
        '-keyout', keyPath,
        '-out', certPath,
        '-days', '825',
        '-nodes',
        '-subj', '/CN=PTMS Local',
        '-addext', `subjectAltName=${names.join(',')}`,
      ], { stdio: 'ignore' });
      return;
    } catch {
      // Try the next OpenSSL, then the certificate saved with the project.
    }
  }
  if (!fs.existsSync(keyPath) || !fs.existsSync(certPath)) {
    console.error('A local certificate could not be created. Install Git for Windows, then start the site again.');
    process.exit(1);
  }
}

refreshCertificate();

const server = await createServer({
  root,
  server: {
    host: true,
    port: 3000,
    https: {
      key: fs.readFileSync(keyPath),
      cert: fs.readFileSync(certPath),
    },
  },
});
await server.listen();
server.printUrls();
const addresses = lanAddresses();
console.log('');
console.log('Recording works on this secure address. The browser will warn that the certificate is unknown.');
console.log('Choose Advanced, then continue. On a phone, accept the warning before you tap Record voice.');
for (const address of addresses) {
  console.log(`Phone or other laptop: https://${address}:3000`);
}
