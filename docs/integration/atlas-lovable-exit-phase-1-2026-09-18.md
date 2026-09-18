# Atlas Lovable exit — phase 1

Date: 2026-09-18  
Branch: `infra/lovable-exit-phase-1`

## Governing observation

GitHub is now the newer Atlas source. At the start of this transition:

- GitHub `main`: `fb446ff1cba00d230ca14defd8a99c8f7182026f`
- Lovable project `d387b620-9214-499c-9e87-1890a12131ad`: `6f028d73b3727ce6e74332431434cd859b4b6aca`
- Lovable still reported the project as publicly published.

The two surfaces are therefore not treated as equivalent.

## Purpose

Remove Lovable from ownership of Atlas's build/deployment configuration without
changing data ownership, identity authority, application semantics, or the
Atlas↔HomeFlow contract.

This is an exit at the deployment seam, not a rewrite.

## Architecture gate

**Owns:** the Atlas repository owns its build graph, runtime adapter declaration,
Worker entry point, and deployment configuration.

**Knows:** host-independent build inputs, public configuration names, runtime
secret names, and the custom TanStack server entry.

**Emits:** build/test/deployment receipts through existing CI and the target
hosting provider. No new Atlas domain event type is introduced by this phase.

**Relationships:** GitHub commit -> CI verification -> independently hosted
runtime. Supabase remains the data/auth backend until separately reconciled.

## Changes in this phase

1. Replace `@lovable.dev/vite-tanstack-config` as the Vite configuration owner
   with explicit TanStack Start, React, Tailwind, tsconfig-path, and Cloudflare
   plugins.
2. Keep Atlas's existing `src/server.ts` custom server entry.
3. Give the Worker the stable name `atlas`, refresh the compatibility date,
   and enable runtime observability.
4. Preserve the existing Lovable MCP package for now. MCP package replacement
   and auth replacement are intentionally separate transitions.

## Explicit non-changes

This phase does **not**:

- migrate or rewrite Supabase schema/data;
- rotate credentials or change RLS policy;
- change user identity or OAuth behavior;
- enable HomeFlow sync;
- change Diamond authority;
- publish DNS;
- unpublish or delete the Lovable project;
- claim that a Cloudflare production deployment exists before a deployment
  receipt is available.

## Exit gates

Before Lovable hosting is retired:

1. GitHub CI passes on this branch.
2. An independent Atlas preview is deployed from the GitHub commit.
3. Core SSR, authenticated routes, public API routes, PWA registration and MCP
   surfaces are smoke-tested against that preview.
4. Environment/config values are supplied through the target host's secret and
   public-config mechanisms.
5. Only after the independent runtime is verified should Lovable publication be
   disabled. The Lovable project should remain retained as historical
   provenance unless a separate deletion decision is made.

## Typed absences at branch creation

- Independent hosting account authorization: not established in this change.
- Independent deployment receipt: absent until deployment.
- Production DNS cutover: not attempted.
- Full removal of Lovable auth/MCP packages: deliberately deferred.
- Supabase ownership transfer away from any Lovable-managed boundary: not
  established by this phase.
