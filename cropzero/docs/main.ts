import {
  cropZero,
  explicitSizeFrame,
  planForPlatformIntegration,
  type IntegrityMode,
} from "../src/index";

const source = {
  protocolVersion: cropZero.protocolVersion,
  sourceId: "docs-live-example",
  width: 1600,
  height: 900,
  mimeType: "image/jpeg" as const,
};

const detections = [{
  detectorId: "docs.synthetic-vision/1",
  usedNetwork: false,
  proposals: [
    {
      kind: "primary_subject" as const,
      rect: { x: 0.34, y: 0.12, w: 0.32, h: 0.72 },
      confidence: 0.98,
      label: "primary subject",
    },
    {
      kind: "text" as const,
      rect: { x: 0.16, y: 0.83, w: 0.68, h: 0.09 },
      confidence: 0.94,
      label: "lower-third text",
    },
  ],
  focalPoint: { x: 0.5, y: 0.46 },
}];

const targets = [
  { surface: "square", frame: explicitSizeFrame("square", 1080, 1080), verificationStatus: "verified" as const },
  { surface: "portrait", frame: explicitSizeFrame("portrait", 1080, 1350), verificationStatus: "verified" as const },
  { surface: "vertical", frame: explicitSizeFrame("vertical", 1080, 1920), verificationStatus: "verified" as const },
  { surface: "landscape", frame: explicitSizeFrame("landscape", 1920, 1080), verificationStatus: "verified" as const },
];

function run() {
  const mode = (document.querySelector("#mode") as HTMLSelectElement).value as IntegrityMode;
  const result = planForPlatformIntegration({ source, detections, targets, mode });
  const flagged = result.outcomes.filter((outcome) => !["SAFE", "SAFE_WITH_REFRAME"].includes(outcome.status));

  document.querySelector("#summary")!.textContent =
    `${result.outcomes.length} frames planned · ${flagged.length} require review/refusal · protocol ${cropZero.protocolVersion}`;

  document.querySelector("#plans")!.innerHTML = result.outcomes.map((outcome) => `
    <article class="plan-card">
      <div class="plan-top"><strong>${outcome.surface}</strong><span class="status">${outcome.status}</span></div>
      <div class="ratio" style="aspect-ratio:${outcome.plan.output.width}/${outcome.plan.output.height}">
        <span>${outcome.plan.output.width}×${outcome.plan.output.height}</span>
      </div>
      <dl>
        <div><dt>Strategy</dt><dd>${outcome.plan.strategy}</dd></div>
        <div><dt>Integrity</dt><dd>${outcome.plan.integrity.score.toFixed(3)}</dd></div>
        <div><dt>Plan</dt><dd>${outcome.plan.planId}</dd></div>
      </dl>
    </article>
  `).join("");

  document.querySelector("#raw")!.textContent = JSON.stringify(result, null, 2);
}

document.querySelector("#run")!.addEventListener("click", run);
run();
