# Holonata Rolling Cipher v0 — 2026-09-21

## Purpose

Create a compact, speakable semantic-compression layer for Holonata without
creating a second truth system.

The founding example is Jarrod's prospective phrase:

> "a little blue birdie told me"

The phrase already has one defined semantic layer and one deliberately undefined
layer:

- **birdie** = something became salient to Jarrod, Jarrod noticed it, then
  interpreted it;
- **blue** = a future typed marker for a topology / causal-timeline / source
  lineage, explicitly **not yet mapped**.

The architecture must preserve that distinction.

## Architect gate

### What does it own?

Only the versioned vocabulary binding between a compact marker and references to
meanings owned elsewhere. It owns neither the referenced topology nor the causal
timeline nor the evidence.

### What does it know?

Opaque references to existing topology, timeline, relationship-path,
source-family and composite identities, plus provenance for who declared the
binding and when.

### What events does it emit?

None in v0. The first implementation is pure typed data with no storage and no
runtime write authority. If durable runtime bindings are later justified, they
must emit through the existing Atlas event spine rather than gaining a private
history.

### What relationships does it maintain?

- epoch -> predecessor epoch;
- binding -> meaning reference(s);
- rebinding -> superseded binding.

No new graph is authorised.

## Why this is not a Salience implementation

Atlas currently holds Salience under constitutional ratification and explicitly
says not to build against it. The cipher therefore uses "noticed salience" only
as epistemic/human language describing Jarrod's report. It has no dependency on
a Salience primitive, table, module or manifest.

If Salience is later promoted, demoted or renamed, the cipher remains valid.

## Channels

v0 defines four independent marker channels:

| Channel | Intended job | Example state in v0 |
| --- | --- | --- |
| colour | prime/topology family marker | `blue` reserved, unbound |
| number | compact branch, block or timeline discriminator | supported, no canonical tokens yet |
| acronym | compact named path/operator marker | supported, no canonical tokens yet |
| codename | memorable composite handle | supported, no canonical tokens yet |

The channel describes the *shape of the shorthand*, not the truth standing of
its meaning.

## Rolling semantics

"Rolling" is append-only vocabulary evolution.

1. Every set of bindings belongs to an epoch.
2. A new meaning for an existing marker is a new binding in a successor epoch.
3. Rebinding must explicitly name the binding it supersedes.
4. Historical utterances decode under the epoch active at their event time.
5. Unknown and reserved-but-unbound markers are valid states.
6. A codename can later reference a composite identity rather than copying all
   of its component meanings.

This prevents a phrase used today from silently acquiring tomorrow's meaning.

## Epistemic ceiling of "birdie"

The birdie envelope alone never asserts:

- a literal or external messenger;
- evidence;
- causality.

Its default ceiling is **interpretation**:

`noticed salience -> interpretation`

From there, the existing Holonata relationship/evidence machinery may advance a
claim through its normal epistemic ladder only when separate provenance and
evidence justify that move.

## Semantic-family gate

The rolling cipher may compress a semantic family, but it does not create family
membership. Semantic grouping belongs to the existing Atlas relationship
substrate.

Canonical flow:

`noticed relation -> typed semantic relation -> optional cipher binding`

The typed relation for an adopted grouping is
`shares_semantic_family_with` at **association** standing. By contract, this
relation does not assert common etymology, morphology, historical derivation,
evidence or causality.

### 2026-09-23 declaration — Tor belongs with Notice

Jarrod explicitly adopted the relation:

> "Tor belongs with Notice."

Preserve that as a user-declared semantic/topological grouping produced after a
noticed saliency overlap. It is not a claim that Tor historically derives from
`notice`, `notorious`, Latin `notus`, or any other member of that conceptual
neighbourhood.

The relation therefore sits below the cipher:

1. a relation is noticed;
2. the observer deliberately adopts it as semantic topology;
3. Atlas records the typed, provenanced association;
4. a later cipher epoch **may** bind an acronym, colour, number or codename to
   that semantic-family identity.

No `acronym:TOR` cipher binding is created merely because the family relation
exists. Compression remains an explicit later choice.

## Security non-goal

Despite the word "cipher", v0 is not encryption and must not be used to protect
secrets. It is a provenance-safe semantic compression protocol: fun enough to
say out loud, boring enough underneath to audit.

## Bootstrap

The bootstrap epoch is:

`holonata.cipher.epoch.2026-09-21.bootstrap`

It contains one prospective marker:

`color:blue -> RESERVED / UNBOUND`

No topology, timeline or source-family meaning is inferred for blue until Jarrod
explicitly names one.
