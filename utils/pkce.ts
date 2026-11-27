import { sha256 } from './sha256'

const b64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

export function randomString(length = 64): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~'
  const bytes = new Uint8Array(length)
  crypto.getRandomValues(bytes) // tersedia juga di http
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('')
}

export async function pkcePair(): Promise<{ verifier: string; challenge: string }> {
  const verifier = randomString(64)
  const data = new TextEncoder().encode(verifier)
  const digest = globalThis.crypto?.subtle
    ? new Uint8Array(await crypto.subtle.digest('SHA-256', data))
    : sha256(data)

  return { verifier, challenge: b64url(digest) }
}
