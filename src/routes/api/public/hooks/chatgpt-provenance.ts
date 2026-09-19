// Server-to-server intake seam for live ChatGPT turn provenance.
//
// This endpoint is intentionally narrow. It does not scrape ChatGPT and it does
// not grant Atlas account access. A separately authorised source adapter must
// deliver one completed turn at a time using an opaque account/conversation/message
// identity and the exact turn text.
//
// Authentication and authorization belong to the Atlas Gateway. This route must
// never grow a parallel route-local shared secret.

import { createFileRoute } from "@tanstack/react-router";
import {
  GatewayRefusal,
  readJson,
  serveGateway,
} from "@/modules/gateway/lib/pipeline.server";
import { captureChatTurn } from "@/modules/provenance-intake/chat-turn.server";
import {
  normalizeChatTurnCapture,
  type ChatTurnCaptureInput,
} from "@/modules/provenance-intake/chat-turn";

export const Route = createFileRoute("/api/public/hooks/chatgpt-provenance")({
  server: {
    handlers: {
      POST: async ({ request }) =>
        serveGateway(
          request,
          { verb: "observe", subjectKind: "continuity.chat_turn" },
          async () => {
            const body = await readJson(request);

            let input: ChatTurnCaptureInput;
            try {
              input = normalizeChatTurnCapture(body as unknown as ChatTurnCaptureInput);
            } catch (error) {
              const detail = error instanceof Error ? error.message : "invalid_capture";
              throw new GatewayRefusal({ reason: detail, stage: "input" }, 422);
            }

            const receipt = await captureChatTurn(input);
            return { receipt };
          },
        ),
    },
  },
});
