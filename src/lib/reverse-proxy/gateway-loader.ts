import { promises as fs } from 'node:fs'
import path from 'node:path'

import { parseNginxConf } from '@/lib/reverse-proxy/nginx-parser'

const GATEWAYS_DIR = path.resolve(process.cwd(), 'gateways')
const PRIMARY_GATEWAY_FILE = path.join(GATEWAYS_DIR, 'nginx.conf')

export type NginxGatewayMapping = {
  serverName: string
  proxyPass: string
}

async function collectConfigFiles(dir: string): Promise<string[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true })
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const fullPath = path.join(dir, entry.name)
      if (entry.isDirectory()) {
        return collectConfigFiles(fullPath)
      }

      if (
        entry.isFile() &&
        entry.name.endsWith('.conf') &&
        !entry.name.endsWith('.example.conf') &&
        !entry.name.endsWith('.runtime.conf')
      ) {
        return [fullPath]
      }

      return []
    }),
  )

  return nested.flat().sort()
}

export async function loadNginxMappings() {
  const configFiles = await collectConfigFiles(GATEWAYS_DIR)
  const contents = await Promise.all(configFiles.map((filePath) => fs.readFile(filePath, 'utf8')))
  return contents.flatMap((content) => parseNginxConf(content))
}

export async function saveNginxMappings(mappings: NginxGatewayMapping[]) {
  const normalized = mappings
    .map((mapping) => ({
      proxyPass: mapping.proxyPass.trim(),
      serverName: mapping.serverName.trim(),
    }))
    .filter((mapping) => mapping.serverName && mapping.proxyPass)

  const serverBlocks = normalized
    .map(
      (mapping) => `    server {
        listen 80;
        server_name ${mapping.serverName};
        set $gateway_upstream ${mapping.proxyPass};

        location / {
            proxy_set_header Host $host;
            proxy_set_header X-Forwarded-Host $host;
            proxy_set_header X-Forwarded-Proto $scheme;
            proxy_set_header X-Gateway-Upstream $gateway_upstream;
            proxy_pass http://web:18888;
        }
    }`,
    )
    .join('\n\n')

  const nextConfig = `events {}

http {
    sendfile on;
    include /etc/nginx/conf.d/*.conf;
    log_format gateway_json escape=json '{"time":"$time_iso8601","host":"$host","method":"$request_method","request_uri":"$request_uri","status":$status,"upstream":"$upstream_addr"}';
    access_log /etc/nginx/logs/access.jsonl gateway_json;

${serverBlocks}
}
`

  await fs.writeFile(PRIMARY_GATEWAY_FILE, nextConfig, 'utf8')
  return normalized
}
