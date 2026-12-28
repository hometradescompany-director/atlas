# P0 Voice-to-Text Integrity — 2026-09-21

## Priority pivot

Voice-to-text is now a P0 integrity problem, not a convenience feature.

Repeated dictation errors can mutate identity, emotion, project terms and causal
meaning before downstream reasoning sees the utterance. A transcript therefore
cannot be treated as if it were the speaker's original speech.

This lane turns the existing Atlas/Witness doctrine into an executable
transcription boundary.

## Existing architecture found first

- `src/witness/*` already makes originals immutable and treats transcripts as
  separately provenanced derivatives.
- `src/modules/communications/*` already owns communication intake and supports
  `call` / `voicemail` channels.
- `docs/integration/p1-interaction-capture-2026-09-15.md` already states that
  transcripts are derivative evidence and asks for a Twilio Voice seam.
- PR #19 merged that implementation brief only. It did not implement the voice
  or transcript integrity layer.
- No existing speech-to-text correction or phonetic lexicon implementation was
  found in Atlas.

## System Architect gate

### What does it own?

The **interpretation boundary** between provider STT output and the current
speaker-confirmed transcript projection.

It does not own audio bytes, communication storage, speaker identity, provider
infrastructure, or canonical domain truth.

### What does it know?

- transcript identity;
- provider and production time;
- immutable raw provider text;
- optional Witness audio artifact reference;
- correction events;
- confirmed vocabulary entries and their scope.

### What events does it emit?

The first slice is deliberately pure and persistence-free. When wired to the
event spine, accepted state transitions should use narrowly scoped events such
as:

- `transcript.correction.asserted`;
- `transcript.correction.accepted`;
- `transcript.lexicon.confirmed`.

A candidate suggestion is not a truth transition.

### What relationships does it maintain?

- transcript → source audio/Witness artifact;
- correction → transcript;
- lexicon entry → speaker/project/global scope;
- governing projection → ordered accepted correction events.

No source text is copied into a second canonical store merely to create a new
registry.

## Invariants

1. **Speech/audio outranks STT.**
2. **Raw provider transcript is immutable.**
3. **Corrections append; they do not rewrite history.**
4. **Speaker-confirmed corrections outrank model/provider guesses.**
5. **Contextual and lexicon matches begin as candidates.**
6. **Ambiguity fails closed.** If a fragment occurs more than once, Atlas does
   not guess which occurrence the correction targeted.
7. **Learning is scoped.** A local phonetic correction must not silently become
   a universal rewrite rule.
8. **Downstream reasoning consumes the governing projection while provenance can
   always reconstruct the raw provider output and every correction event.**

## Pipeline

```
audio / spoken source
        ↓
provider STT derivative (immutable)
        ↓
candidate lexical/context matches
        ↓
speaker/provider correction events
        ↓
governing transcript projection
        ↓
reasoning / extraction / provenance
```

## First executable slice

`src/modules/communications/lib/transcript-integrity.ts` adds:

- immutable transcript source contracts;
- append-only correction contracts;
- candidate vs accepted standing;
- deterministic projection of accepted corrections;
- fail-closed ambiguity findings;
- scoped speaker-confirmed lexicon candidate detection.

The lexicon detector **never mutates text itself**. Promotion from candidate to
accepted correction remains an attributable transition.

## Next wiring slices

1. Persist correction events through the existing event spine.
2. Add a voice/STT provider adapter seam rather than hard-coding one vendor.
3. Connect provider transcript + retained audio to Witness evidence references.
4. Add a fast mobile correction gesture that can promote a correction and,
   separately, a scoped lexicon entry.
5. Feed accepted corrections back into provider prompting/custom vocabulary
   where the provider supports it.
6. Benchmark providers against a retained, consented corpus of real corrections:
   named entities, Atlas vocabulary, Australian speech, profanity, technical
   terminology, and rapid conversational speech.
7. Track word/phrase error rates **before and after learned corrections** so
   "better voice-to-text" is measurable rather than vibes.

## Explicit non-claim

This does not modify ChatGPT's built-in dictation engine. Atlas can stop trusting
raw STT, preserve the source/derivative distinction, learn corrections, and
provide a better transcription path on surfaces Atlas controls.
