import { CairoBytes31, hash } from "starknet"

export const MAX_MESSAGE_BYTES = 31
export const DEMO_STORAGE_KEY = "commitment-vault:demo-v1"

export type VaultEntry = {
  hash: string
  message: string | null
  salt: string | null
  revealed: boolean
  exists: boolean
  committedAt: string
  revealedAt?: string
}

export type DemoStore = {
  entry: VaultEntry | null
}

export function assertShortMessage(message: string): string {
  const trimmed = message.trim()
  if (!trimmed) {
    throw new Error("Message cannot be empty.")
  }
  const bytes = new TextEncoder().encode(trimmed)
  if (bytes.length > MAX_MESSAGE_BYTES) {
    throw new Error(
      `Message is too long for a Cairo short string (${bytes.length}/${MAX_MESSAGE_BYTES} bytes).`
    )
  }
  return trimmed
}

export function messageToFelt(message: string): string {
  return CairoBytes31.fromText(assertShortMessage(message)).toHexString()
}

/** Same sponge as Cairo: PoseidonTrait.update(message).update(salt).finalize() */
export function hashCommitment(message: string, salt: string): string {
  const messageFelt = messageToFelt(message)
  return hash.computePoseidonHashOnElements([messageFelt, salt])
}

export function randomSalt(): string {
  const bytes = new Uint8Array(31)
  crypto.getRandomValues(bytes)
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")
  return `0x${hex}`
}

export function emptyEntry(): VaultEntry {
  return {
    hash: "0x0",
    message: null,
    salt: null,
    revealed: false,
    exists: false,
    committedAt: "",
  }
}

export function loadDemoStore(): DemoStore {
  if (typeof window === "undefined") {
    return { entry: null }
  }
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY)
    if (!raw) return { entry: null }
    return JSON.parse(raw) as DemoStore
  } catch {
    return { entry: null }
  }
}

export function saveDemoStore(store: DemoStore) {
  window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(store))
}

export function clearDemoStore() {
  window.localStorage.removeItem(DEMO_STORAGE_KEY)
}

export function commitDemo(message: string, salt: string): VaultEntry {
  const current = loadDemoStore().entry
  if (current?.exists && !current.revealed) {
    throw new Error("Reveal your current commitment before locking a new one.")
  }

  const commitmentHash = hashCommitment(message, salt)
  const entry: VaultEntry = {
    hash: commitmentHash,
    message: null,
    salt,
    revealed: false,
    exists: true,
    committedAt: new Date().toISOString(),
  }
  saveDemoStore({ entry })
  return entry
}

export function revealDemo(message: string, salt: string): VaultEntry {
  const current = loadDemoStore().entry
  if (!current?.exists) {
    throw new Error("No commitment found. Lock a message first.")
  }
  if (current.revealed) {
    throw new Error("This commitment is already revealed.")
  }

  const expected = hashCommitment(message, salt)
  if (expected.toLowerCase() !== current.hash.toLowerCase()) {
    throw new Error("Invalid reveal — message or salt does not match the locked hash.")
  }

  const entry: VaultEntry = {
    ...current,
    message: assertShortMessage(message),
    salt,
    revealed: true,
    revealedAt: new Date().toISOString(),
  }
  saveDemoStore({ entry })
  return entry
}

export function shortenHex(value: string, size = 6): string {
  if (value.length <= size * 2 + 2) return value
  return `${value.slice(0, size + 2)}…${value.slice(-size)}`
}
