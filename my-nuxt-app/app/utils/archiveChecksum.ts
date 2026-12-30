// HTTP deployments may not provide Web Crypto. Verify the same pinned digest there.
export async function archiveChecksum(file: ArrayBuffer, subtle: SubtleCrypto | null = globalThis.crypto?.subtle ?? null) {
  if (subtle) {
    const digest = await subtle.digest('SHA-256', file)
    return Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('')
  }
  const { default: hash } = await import('hash.js')
  return hash.sha256().update(new Uint8Array(file)).digest('hex')
}
