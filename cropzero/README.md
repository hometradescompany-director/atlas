# CropZero

**Semantic reframing for images: when a rectangle and meaning conflict, meaning wins.**

CropZero is a platform-neutral TypeScript SDK for planning image derivatives
across many aspect ratios while preserving declared subjects, text, logos and
other protected regions.

The evaluation package contains:

- the protocol and deterministic planner;
- browser rendering and decoding helpers;
- detector and generic platform adapter contracts;
- conformance fixtures and benchmark harness;
- an interactive documentation site with SDK reference;
- a proprietary evaluation licence.

## Evaluation

```bash
bun install
bun test
bun run docs:dev
```

The package has no runtime dependencies and performs no network access in its
planning core. Network vision systems integrate through detector proposals.

## Commercial use

This evaluation package is proprietary. Evaluation does not grant production,
redistribution, resale, sublicensing, model-training, or competing-product
rights. See `LICENSE.md` and `EVALUATION-LICENSE.md`.

Commercial and platform licences are available separately from Home Trades
Company Pty Ltd.
