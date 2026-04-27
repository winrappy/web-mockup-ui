// Simple nginx.conf parser for extracting server_name and proxy_pass
export function parseNginxConf(conf: string) {
  const serverBlocks = conf.split(/server\s*\{/g).slice(1)
  const mappings: { serverName: string; proxyPass: string }[] = []
  for (const block of serverBlocks) {
    const serverNameMatch = block.match(/server_name\s+([^;]+);/)
    const upstreamMatch = block.match(/set\s+\$gateway_upstream\s+([^;\s]+);/)
    const proxyPassMatch = block.match(/proxy_pass\s+([^;\s]+);/)
    const resolvedProxyPass = upstreamMatch?.[1] || proxyPassMatch?.[1]
    if (serverNameMatch && resolvedProxyPass) {
      const serverNames = serverNameMatch[1]
        .split(/\s+/)
        .map((name) => name.trim())
        .filter(Boolean)

      for (const serverName of serverNames) {
        mappings.push({
          serverName,
          proxyPass: resolvedProxyPass,
        })
      }
    }
  }
  return mappings
}
