import { ArrowDownRight, Hash, LockKeyhole } from "lucide-react"

import { VaultApp } from "@/components/vault-app"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export default function Home() {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="vault-hero-grid relative overflow-hidden border-b border-[color:var(--vault-line)]">
        <div
          aria-hidden
          className="vault-seal-pulse pointer-events-none absolute top-[18%] right-[12%] size-40 rounded-full border border-[color:var(--vault-ember)]/35 bg-[color:var(--vault-ember)]/10 blur-[1px] sm:size-56"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute bottom-[-20%] left-[-8%] size-72 rounded-full bg-[color:var(--vault-mist)]/80 blur-3xl"
        />

        <div className="relative mx-auto flex min-h-[100svh] w-full max-w-6xl flex-col px-5 py-6 sm:px-8 sm:py-8">
          <nav className="vault-fade-up flex items-center justify-between gap-4">
            <p className="font-heading text-sm font-bold tracking-[0.18em] text-[color:var(--vault-ink)] uppercase">
              Commitment Vault
            </p>
            <a
              href="#playground"
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              Open playground
            </a>
          </nav>

          <div className="flex flex-1 flex-col justify-center pb-16 pt-10 sm:pb-20">
            <p className="vault-fade-up mb-5 font-heading text-5xl leading-none font-extrabold tracking-tight text-[color:var(--vault-ink)] sm:text-7xl md:text-8xl">
              Commitment
              <span className="block text-[color:var(--vault-ember)]">Vault</span>
            </p>
            <h1 className="vault-fade-up-delay max-w-xl text-xl font-medium tracking-tight text-[color:var(--vault-ink)] sm:text-2xl">
              Seal a secret with Cairo Poseidon. Prove it later on Starknet.
            </h1>
            <p className="vault-fade-up-delay mt-4 max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
              A focused Starknet starter: commit-reveal vault contract, Foundry tests, and a
              browser playground that uses the same hash scheme.
            </p>
            <div className="vault-fade-up-delay-2 mt-8 flex flex-wrap gap-3">
              <a href="#playground" className={cn(buttonVariants({ size: "lg" }))}>
                Try the vault
                <ArrowDownRight data-icon="inline-end" />
              </a>
              <a
                href="#cairo"
                className={cn(buttonVariants({ size: "lg", variant: "outline" }))}
              >
                Inspect Cairo
              </a>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section
          id="playground"
          className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-20"
        >
          <div className="mb-8 max-w-2xl">
            <p className="mb-2 font-mono text-[0.7rem] tracking-[0.18em] text-[color:var(--vault-ember)] uppercase">
              Playground
            </p>
            <h2 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">
              Commit now. Reveal when it counts.
            </h2>
            <p className="mt-3 text-muted-foreground">
              Demo mode stores your sealed hash in this browser. The Poseidon output matches the
              Cairo contract helper byte-for-byte.
            </p>
          </div>
          <VaultApp />
        </section>

        <section
          id="cairo"
          className="border-t border-[color:var(--vault-line)] bg-[color:var(--vault-panel)]"
        >
          <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <p className="mb-2 font-mono text-[0.7rem] tracking-[0.18em] text-[color:var(--vault-ember)] uppercase">
                Cairo contract
              </p>
                <h2 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">
                Small surface. Real Starknet primitives.
              </h2>
              <p className="mt-3 max-w-xl text-muted-foreground">
                One commitment per account. Poseidon hash verification on reveal. Events for
                explorers. Six Foundry tests covering happy path, wrong salt, and recommit rules.
              </p>
              <ul className="mt-8 space-y-4">
                <li className="flex gap-3">
                  <LockKeyhole className="mt-0.5 size-5 shrink-0 text-[color:var(--vault-ember)]" />
                  <div>
                    <p className="font-medium">commit(hash)</p>
                    <p className="text-sm text-muted-foreground">
                      Locks a Poseidon commitment for the caller until reveal.
                    </p>
                  </div>
                </li>
                <li className="flex gap-3">
                  <Hash className="mt-0.5 size-5 shrink-0 text-[color:var(--vault-ember)]" />
                  <div>
                    <p className="font-medium">reveal(message, salt)</p>
                    <p className="text-sm text-muted-foreground">
                      Recomputes poseidon(message, salt) and opens the vault if it matches.
                    </p>
                  </div>
                </li>
              </ul>
            </div>

            <pre className="overflow-x-auto rounded-2xl border border-[color:var(--vault-line)] bg-[color:var(--vault-ink)] p-5 text-[0.78rem] leading-6 text-[#d7e0db] shadow-[0_24px_60px_-30px_rgba(20,16,12,0.7)] sm:p-6">
              <code>{`fn poseidon_commitment(
    message: felt252,
    salt: felt252,
) -> felt252 {
    PoseidonTrait::new()
        .update_with(message)
        .update_with(salt)
        .finalize()
}`}</code>
            </pre>
          </div>
        </section>
      </main>

      <footer className="border-t border-[color:var(--vault-line)] px-5 py-8 text-sm text-muted-foreground sm:px-8">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p>Commitment Vault · Cairo on Starknet</p>
          <p className="font-mono text-xs">scarb test · next dev · demo mode</p>
        </div>
      </footer>
    </div>
  )
}
