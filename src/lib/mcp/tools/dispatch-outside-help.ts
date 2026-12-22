import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { dispatchOutsideHelp } from "../../../modules/communications/lib/outside-help.server";
import { fail, ok, requireStaff, supabaseForUser, unauthenticated } from "./job-write-helpers";

export default defineTool({
  name: "dispatch_outside_help",
  title: "Dispatch outside help",
  description:
    "Send an explicitly-authorised SMS or voice message to a trusted external contact for the signed-in user. " +
    "This tool does not call emergency short codes or emergency services; those remain a separate live-operator boundary.",
  inputSchema: {
    channel: z.enum(["sms", "voice"]),
    destination: z.string().trim().min(8).max(20)
      .describe("Trusted contact phone number in E.164 format, e.g. +614..."),
    destination_kind: z.enum(["trusted_contact", "care_provider", "legal_contact", "other"]).default("trusted_contact"),
    message: z.string().trim().min(1).max(4000),
    purpose: z.string().trim().min(1).max(300),
    urgency: z.enum(["routine", "urgent", "emergency"]).default("urgent"),
    authority_ref: z.string().trim().min(1).max(300)
      .describe("Current authority/provenance reference for this dispatch."),
    confirmed_external_dispatch: z.literal(true)
      .describe("Must be true for this invocation; external dispatch never inherits authority from prior turns."),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
  handler: async (input, ctx) => {
    if (!ctx.isAuthenticated()) return unauthenticated();

    const supabase = supabaseForUser(ctx);
    const denial = await requireStaff(supabase, ctx.getUserId());
    if (denial) return fail(denial);

    try {
      const receipt = await dispatchOutsideHelp({
        channel: input.channel,
        destination: input.destination,
        destinationKind: input.destination_kind,
        message: input.message,
        purpose: input.purpose,
        urgency: input.urgency,
        authorityRef: input.authority_ref,
        confirmedExternalDispatch: input.confirmed_external_dispatch,
      });

      const occurredAt = receipt.dispatchedAt;
      const source = receipt.provider + "_outside_help";
      const dedupHash = [source, receipt.channel, receipt.sid, occurredAt].join(":");

      const { data: communication, error: communicationError } = await supabase
        .from("communications")
        .insert({
          customer_id: null,
          property_id: null,
          job_id: null,
          channel: receipt.channel === "voice" ? "call" : "sms",
          direction: "outbound",
          contact_handle: input.destination,
          body: input.message,
          occurred_at: occurredAt,
          source,
          external_id: receipt.sid,
          dedup_hash: dedupHash,
          attachments: [],
          raw: {
            provider: receipt.provider,
            provider_sid: receipt.sid,
            provider_status: receipt.status,
            purpose: receipt.purpose,
            urgency: receipt.urgency,
            authority_ref: receipt.authorityRef,
            destination_kind: receipt.destinationKind,
          },
          created_by: ctx.getUserId() ?? null,
        })
        .select("id")
        .maybeSingle();

      if (communicationError || !communication) {
        return fail(
          "Message dispatched but Atlas could not record the communication: " +
          (communicationError?.message ?? "communication receipt missing"),
        );
      }

      const { adminEmitEvents } = await import("../../../modules/steward/lib/admin-emit");
      await adminEmitEvents({
        name: receipt.channel === "voice"
          ? "communication.call.logged"
          : "communication.sms.sent",
        pillar: "communications",
        cellKind: "communication",
        cellId: communication.id,
        occurredAt,
        dedupKey: `outside-help:${receipt.provider}:${receipt.sid}`,
        payload: {
          communication_id: communication.id,
          source,
          provider: receipt.provider,
          provider_sid: receipt.sid,
          provider_status: receipt.status,
          purpose: receipt.purpose,
          urgency: receipt.urgency,
          authority_ref: receipt.authorityRef,
          destination_kind: receipt.destinationKind,
        },
      }, { actorUserId: ctx.getUserId() ?? null });

      return ok({
        dispatched: true,
        provider: receipt.provider,
        channel: receipt.channel,
        provider_sid: receipt.sid,
        provider_status: receipt.status,
        dispatched_at: receipt.dispatchedAt,
        communication_id: communication.id,
        destination_kind: receipt.destinationKind,
        urgency: receipt.urgency,
        purpose: receipt.purpose,
        authority_ref: receipt.authorityRef,
      });
    } catch (error) {
      return fail(error instanceof Error ? error.message : "Outside-help dispatch failed");
    }
  },
});
