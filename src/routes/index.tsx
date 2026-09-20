import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowRight,
  Boxes,
  Braces,
  GitBranch,
  Landmark,
  Network,
  ScanSearch,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/AuthProvider";
import { PublicAtlasTopology } from "@/components/atlas-public/PublicAtlasTopology";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Atlas — Continuity Infrastructure" },
      {
        name: "description",
        content:
          "Atlas governs identity, events, relationships and evidence across changing systems while keeping authority, provenance and product truth explicit.",
      },
      { property: "og:title", content: "Atlas — Continuity Infrastructure" },
      {
        property: "og:description",
        content:
          "A constitutional orchestration layer for continuity across changing systems, with explicit authority and truth boundaries.",
      },
      { property: "og:url", content: "/" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/" }],
  }),
  component: IndexPage,
});

const CAPABILITIES = [
  {
    icon: GitBranch,
    title: "Continuity",
    body: "Carry identity and consequence through change without reducing a system to its latest snapshot.",
  },
  {
    icon: Network,
    title: "Federation",
    body: "Connect independent products through versioned contracts while their canonical truth remains where it belongs.",
  },
  {
    icon: ShieldCheck,
    title: "Governance",
    body: "Make permissions, boundaries and reconciliation explicit. A connection never grants authority by itself.",
  },
  {
    icon: ScanSearch,
    title: "Provenance & evidence",
    body: "Keep claims attributable, preserve prior states and leave unknowns typed instead of filling gaps with certainty.",
  },
] as const;

const FEDERATED_SYSTEMS = [
  { label: "Independent products", detail: "Product truth stays bounded" },
  { label: "Guest systems", detail: "Narrow capabilities only" },
  { label: "HomeFlow", detail: "Independent product truth" },
  { label: "Hubs", detail: "Operational domains" },
] as const;

const ARCHITECTURE = [
  ["Identity", "Stable identity survives renames, moves and changing implementations."],
  ["Event spine", "Meaningful transitions remain attributable and replayable."],
  ["Governed contracts", "Versioned interfaces declare capabilities, compatibility and limits."],
  ["Gateway boundaries", "Every crossing keeps source, permission and consequence visible."],
] as const;

function IndexPage() {
  const { user, loading, isStaff, isCustomer } = useAuth();

  const primary = !user
    ? { to: "/login" as const, label: "Sign in to Atlas" }
    : isStaff
      ? { to: "/atlas" as const, label: "Enter Atlas" }
      : isCustomer
        ? { to: "/portal" as const, label: "Open your portal" }
        : { to: "/login" as const, label: "Sign in" };

  return (
    <div className="min-h-screen overflow-hidden bg-background text-foreground">
      <header className="safe-top relative z-20 border-b border-border/60 bg-background/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 lg:px-8">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-semibold uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Atlas home"
          >
            <span className="grid h-7 w-7 place-items-center border border-primary/40 text-primary">
              <Braces className="h-3.5 w-3.5" aria-hidden />
            </span>
            <span>Atlas</span>
          </Link>

          <nav className="hidden items-center gap-6 md:flex" aria-label="Page sections">
            <a
              className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              href="#architecture"
            >
              Architecture
            </a>
            <a
              className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              href="#principles"
            >
              Principles
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <Link
              to="/more/software"
              className="hidden items-center gap-1.5 px-2 py-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:inline-flex"
            >
              <Boxes className="h-3.5 w-3.5" aria-hidden />
              Software Hub
            </Link>
            <Button asChild size="sm">
              <Link to={primary.to}>{loading ? "Loading…" : primary.label}</Link>
            </Button>
          </div>
        </div>
      </header>

      <main>
        <PublicAtlasTopology primary={primary} loading={loading} />

        <section id="architecture" className="scroll-mt-20 border-b border-border/60 py-20 md:py-28">
          <div className="mx-auto max-w-6xl px-5 lg:px-8">
            <div className="grid gap-8 md:grid-cols-[0.75fr_1.25fr] md:gap-16">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Architecture</p>
                <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
                  A host for boundaries, not a container for every truth.
                </h2>
              </div>
              <div className="grid gap-px border border-border bg-border sm:grid-cols-2">
                {ARCHITECTURE.map(([title, body]) => (
                  <article key={title} className="bg-background p-6">
                    <p className="text-sm font-semibold">{title}</p>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">{body}</p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="py-20 md:py-28" aria-labelledby="capabilities-heading">
          <div className="mx-auto max-w-6xl px-5 lg:px-8">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Capabilities</p>
            <h2
              id="capabilities-heading"
              className="mt-4 max-w-xl text-3xl font-semibold leading-tight tracking-tight sm:text-4xl"
            >
              Preserve continuity without collapsing independence.
            </h2>
            <div className="mt-12 grid gap-px border border-border bg-border md:grid-cols-2 lg:grid-cols-4">
              {CAPABILITIES.map((capability) => {
                const Icon = capability.icon;
                return (
                  <article key={capability.title} className="min-h-64 bg-background p-6">
                    <span className="grid h-9 w-9 place-items-center border border-border text-primary">
                      <Icon className="h-4 w-4" aria-hidden />
                    </span>
                    <h3 className="mt-12 text-lg font-semibold">{capability.title}</h3>
                    <p className="mt-3 text-sm leading-6 text-muted-foreground">{capability.body}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section
          id="principles"
          className="scroll-mt-20 border-y border-border/60 bg-card/20 py-20 md:py-28"
        >
          <div className="mx-auto grid max-w-6xl gap-8 px-5 md:grid-cols-[0.6fr_1.4fr] lg:px-8">
            <div className="flex items-start gap-3 text-primary">
              <Landmark className="mt-0.5 h-5 w-5" aria-hidden />
              <p className="text-xs font-semibold uppercase tracking-[0.2em]">Principles</p>
            </div>
            <div>
              <p className="max-w-3xl text-2xl font-medium leading-snug sm:text-3xl">
                Relationships before objects. Events before state. Preserve enough of the path to
                explain the present.
              </p>
              <p className="mt-6 max-w-2xl text-base leading-7 text-muted-foreground">
                Evidence keeps its source. Products keep their authority. Unknown remains unknown
                until observation supports a stronger claim.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/60">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-8 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <p className="font-medium text-foreground">Atlas by Endless Technologies</p>
          <p>Continuity, boundaries and evidence.</p>
        </div>
      </footer>
    </div>
  );
}
