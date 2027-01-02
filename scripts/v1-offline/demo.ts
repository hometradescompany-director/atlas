import { baseline, run } from "./lifecycle.ts";

const result = run(baseline);
if (!result.ok) throw new Error(result.reason);
console.log(
  JSON.stringify(
    {
      ...result,
      refusals: [
        run({ ...baseline, actor: "Alice" }),
        run({ ...baseline, receiver: null }),
        run({ ...baseline, decision: null }),
      ],
    },
    null,
    2,
  ),
);
