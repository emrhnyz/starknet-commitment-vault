"use client"

import { useEffect, useState, useTransition } from "react"
import { LockKeyhole, ShieldCheck, Sparkles, Unlock } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import {
  MAX_MESSAGE_BYTES,
  type VaultEntry,
  assertShortMessage,
  clearDemoStore,
  commitDemo,
  emptyEntry,
  hashCommitment,
  loadDemoStore,
  randomSalt,
  revealDemo,
  shortenHex,
} from "@/lib/commitment"
import { cn } from "@/lib/utils"

type Mode = "commit" | "reveal"

export function VaultApp() {
  const [mounted, setMounted] = useState(false)
  const [entry, setEntry] = useState<VaultEntry>(emptyEntry())
  const [mode, setMode] = useState<Mode>("commit")
  const [message, setMessage] = useState("Final: Starknet ships Cairo")
  const [salt, setSalt] = useState("")
  const [previewHash, setPreviewHash] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  useEffect(() => {
    setMounted(true)
    const stored = loadDemoStore().entry
    if (stored?.exists) {
      setEntry(stored)
      setMode(stored.revealed ? "commit" : "reveal")
      if (stored.salt) setSalt(stored.salt)
    } else {
      setSalt(randomSalt())
    }
  }, [])

  useEffect(() => {
    if (!mounted) return
    try {
      const next = hashCommitment(message, salt || "0x1")
      setPreviewHash(next)
      setError(null)
    } catch (err) {
      setPreviewHash(null)
      setError(err instanceof Error ? err.message : "Invalid message")
    }
  }, [message, salt, mounted])

  const byteCount = new TextEncoder().encode(message.trim()).length
  const sealed = entry.exists && !entry.revealed
  const opened = entry.exists && entry.revealed

  function onCommit() {
    setError(null)
    setStatus(null)
    startTransition(() => {
      try {
        assertShortMessage(message)
        if (!salt) throw new Error("Generate a salt before committing.")
        const next = commitDemo(message, salt)
        setEntry(next)
        setMode("reveal")
        setStatus("Commitment sealed. Keep your salt — you need it to reveal.")
      } catch (err) {
        setError(err instanceof Error ? err.message : "Commit failed")
      }
    })
  }

  function onReveal() {
    setError(null)
    setStatus(null)
    startTransition(() => {
      try {
        const next = revealDemo(message, salt)
        setEntry(next)
        setStatus("Reveal verified. The Poseidon hash matches the sealed commitment.")
      } catch (err) {
        setError(err instanceof Error ? err.message : "Reveal failed")
      }
    })
  }

  function onReset() {
    clearDemoStore()
    setEntry(emptyEntry())
    setMessage("Final: Starknet ships Cairo")
    setSalt(randomSalt())
    setMode("commit")
    setStatus("Demo vault cleared.")
    setError(null)
  }

  return (
    <div className="mx-auto w-full max-w-xl">
      <div
        className={cn(
          "vault-panel relative overflow-hidden rounded-2xl border border-[color:var(--vault-line)] bg-[color:var(--vault-panel)]/90 p-5 shadow-[0_24px_80px_-40px_rgba(20,16,12,0.55)] backdrop-blur-sm sm:p-7",
          sealed && "vault-sealed",
          opened && "vault-opened"
        )}
      >
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="rounded-md font-mono text-[0.65rem] tracking-[0.14em] uppercase">
              Demo mode
            </Badge>
            <span className="text-xs text-muted-foreground">
              local Poseidon · same scheme as the Cairo contract
            </span>
          </div>
          <div className="flex gap-1 rounded-lg bg-muted/70 p-1">
            <Button
              type="button"
              size="sm"
              variant={mode === "commit" ? "default" : "ghost"}
              onClick={() => setMode("commit")}
              disabled={sealed}
            >
              Commit
            </Button>
            <Button
              type="button"
              size="sm"
              variant={mode === "reveal" ? "default" : "ghost"}
              onClick={() => setMode("reveal")}
              disabled={!entry.exists}
            >
              Reveal
            </Button>
          </div>
        </div>

        <div className="mb-6 grid gap-3 sm:grid-cols-3">
          <StatusTile
            label="State"
            value={!mounted ? "…" : opened ? "Revealed" : sealed ? "Sealed" : "Empty"}
            icon={opened ? ShieldCheck : sealed ? LockKeyhole : Sparkles}
          />
          <StatusTile
            label="Hash"
            value={entry.exists ? shortenHex(entry.hash, 5) : "—"}
            mono
          />
          <StatusTile
            label="Message"
            value={opened && entry.message ? entry.message : sealed ? "hidden" : "—"}
          />
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-end justify-between gap-3">
              <Label htmlFor="message">Secret message</Label>
              <span
                className={cn(
                  "font-mono text-[0.7rem]",
                  byteCount > MAX_MESSAGE_BYTES ? "text-destructive" : "text-muted-foreground"
                )}
              >
                {byteCount}/{MAX_MESSAGE_BYTES} bytes
              </span>
            </div>
            <Textarea
              id="message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={3}
              className="min-h-24 resize-none font-mono text-sm"
              placeholder="Short ASCII message (Cairo short string)"
              disabled={pending || (mode === "reveal" && opened)}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-end justify-between gap-3">
              <Label htmlFor="salt">Salt</Label>
              <Button
                type="button"
                size="xs"
                variant="ghost"
                onClick={() => setSalt(randomSalt())}
                disabled={pending || sealed}
              >
                Regenerate
              </Button>
            </div>
            <Input
              id="salt"
              value={salt}
              onChange={(e) => setSalt(e.target.value)}
              className="font-mono text-xs"
              spellCheck={false}
              disabled={pending || (mode === "reveal" && opened)}
            />
            <p className="text-xs leading-relaxed text-muted-foreground">
              The salt stays off-chain until reveal. Without it, the sealed hash is useless to
              guess.
            </p>
          </div>

          <div className="rounded-xl border border-dashed border-[color:var(--vault-line)] bg-background/50 px-3 py-3">
            <p className="mb-1 text-[0.65rem] font-medium tracking-[0.16em] text-muted-foreground uppercase">
              Poseidon commitment
            </p>
            <p className="break-all font-mono text-[0.72rem] leading-5 text-foreground/90">
              {previewHash ?? "—"}
            </p>
          </div>

          {error ? (
            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>
          ) : null}
          {status ? (
            <p className="rounded-lg bg-[color:var(--vault-ember)]/10 px-3 py-2 text-sm text-[color:var(--vault-ink)]">
              {status}
            </p>
          ) : null}

          <div className="flex flex-wrap gap-2 pt-1">
            {mode === "commit" ? (
              <Button type="button" size="lg" onClick={onCommit} disabled={pending || sealed || !!error}>
                <LockKeyhole data-icon="inline-start" />
                Seal commitment
              </Button>
            ) : (
              <Button
                type="button"
                size="lg"
                onClick={onReveal}
                disabled={pending || !sealed || !!error}
              >
                <Unlock data-icon="inline-start" />
                Reveal & verify
              </Button>
            )}
            <Button type="button" size="lg" variant="outline" onClick={onReset} disabled={pending}>
              Reset demo
            </Button>
          </div>
        </div>

        <Separator className="my-6" />

        <p className="text-xs leading-relaxed text-muted-foreground">
          This playground mirrors the Cairo contract in <code className="font-mono">contracts/</code>
          : commit a Poseidon hash, then prove you knew the message by revealing it with the salt.
          Deploy the contract to Starknet Sepolia when you want the same flow on-chain.
        </p>
      </div>
    </div>
  )
}

function StatusTile({
  label,
  value,
  mono,
  icon: Icon,
}: {
  label: string
  value: string
  mono?: boolean
  icon?: typeof LockKeyhole
}) {
  return (
    <div className="rounded-xl border border-[color:var(--vault-line)] bg-background/40 px-3 py-3">
      <div className="mb-1 flex items-center gap-1.5 text-[0.65rem] tracking-[0.14em] text-muted-foreground uppercase">
        {Icon ? <Icon className="size-3.5" /> : null}
        {label}
      </div>
      <p className={cn("truncate text-sm font-medium", mono && "font-mono text-xs")}>{value}</p>
    </div>
  )
}
