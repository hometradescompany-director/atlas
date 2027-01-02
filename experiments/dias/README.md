# Dias · receipt standing

Dias preserves a question, its prediction, a possible counterexample and the decision that depends on it. This first offline investigation uses the Atlas message-envelope receipt projection as its scoring reference. The August carrier question motivates the study. The short registry examples here are newly constructed fixtures.

With Node 24 or Bun, run `node experiments/dias/replay.mjs` from the repository root to score the recorded answers. To replicate, pin the study commit before collecting answers. Run `node experiments/dias/replay.mjs prompt trial_a` through `trial_d`, each in a fresh session with the same model, settings and tool access. Supply only the printed prompt. Save the answers under the matching case IDs in a fresh file following pilot.json. Record model revision, context source, token counts and cost when available. Run `node experiments/dias/replay.mjs score <run.json>`. Missing or incorrect answers cause a nonzero exit. Keep failures alongside successful replications; revise the version when the question or protocol changes.

The 6 December pilot is a single unrandomised comparison using synthetic receipts. Registry R1 was supplied in the prompt; the agents' context citations describe that supplied context. The pilot has no independent measurement of retrieval, compression, cost savings or repeatability. Its prediction preceded the runs in the conversation; the first Git commit contains both protocol and results.

For later integration, Heartbeat can record the first time prerequisites are satisfied, Witness can retain the versioned prediction and outcome, and Diamond owns any decision to change standing. This offline slice has no runtime hooks or authority to promote evidence.
