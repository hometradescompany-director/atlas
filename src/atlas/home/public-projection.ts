// Public Atlas topology projection.
//
// This file owns no truth. It is a pure, deterministic view over Atlas Home:
// declared identities -> AtlasHomeModel -> AtlasSpace -> public 3D coordinates.
//
// The public renderer must never invent nodes or edges. If the living Atlas
// model changes, this projection changes with it; if Atlas does not know a
// relationship, this layer does not draw one.

import {
  SPACE_CENTER,
  STANDING_LIGHT,
  layoutAtlasSpace,
  signalsFor,
  type SpatialLuminosity,
} from "./spatial";
import type {
  AtlasHomeModel,
  AtlasObjectKind,
  AtlasSignal,
  AtlasStanding,
  SignalTone,
} from "./model";
import type { AbsenceKind } from "@/modules/software/types";

export type PublicAtlasPoint = readonly [number, number, number];

export interface PublicAtlasSignal {
  id: string;
  label: string;
  detail: string;
  tone: SignalTone;
  basis: string;
}

export interface PublicAtlasNode {
  id: string;
  kind: AtlasObjectKind;
  label: string;
  blurb: string;
  standing: AtlasStanding;
  source: string;
  to?: string;
  absence?: AbsenceKind;
  parentId?: string;
  position: PublicAtlasPoint;
  luminosity: SpatialLuminosity;
  tone: SignalTone | null;
  signals: PublicAtlasSignal[];
}

export interface PublicAtlasEdge {
  id: string;
  fromId: string;
  toId: string;
  kind: "contains";
  strained: boolean;
}

export interface PublicAtlasProjection {
  root: PublicAtlasNode;
  nodes: PublicAtlasNode[];
  edges: PublicAtlasEdge[];
}

const WORLD_SCALE = 0.021;

const KIND_HEIGHT: Record<AtlasObjectKind, number> = {
  atlas: 2.6,
  hub: 1.35,
  domain: 0.72,
  building: 0.12,
};

function publicSignals(signals: AtlasSignal[]): PublicAtlasSignal[] {
  return signals.map((signal) => ({
    id: signal.id,
    label: signal.label,
    detail: signal.detail,
    tone: signal.tone,
    basis: signal.basis,
  }));
}

/**
 * Project the exact Atlas Home model into a small 3D world.
 *
 * Geometry is derived only from the deterministic AtlasSpace layout and object
 * kind. Standing and signal tone affect representation later, never position
 * or authority.
 */
export function projectPublicAtlas(model: AtlasHomeModel): PublicAtlasProjection {
  const space = layoutAtlasSpace(model);
  const rootSignals = signalsFor(model, model.root.id);

  const root: PublicAtlasNode = {
    id: model.root.id,
    kind: model.root.kind,
    label: model.root.label,
    blurb: model.root.blurb,
    standing: model.root.standing,
    source: model.root.source,
    ...(model.root.to ? { to: model.root.to } : {}),
    ...(model.root.absence ? { absence: model.root.absence } : {}),
    ...(model.root.parentId ? { parentId: model.root.parentId } : {}),
    position: [0, KIND_HEIGHT.atlas, 0],
    luminosity: STANDING_LIGHT[model.root.standing],
    tone: rootSignals[0]?.tone ?? null,
    signals: publicSignals(rootSignals),
  };

  const nodes: PublicAtlasNode[] = [
    root,
    ...space.bodies.map((body) => ({
      id: body.object.id,
      kind: body.object.kind,
      label: body.object.label,
      blurb: body.object.blurb,
      standing: body.object.standing,
      source: body.object.source,
      ...(body.object.to ? { to: body.object.to } : {}),
      ...(body.object.absence ? { absence: body.object.absence } : {}),
      ...(body.object.parentId ? { parentId: body.object.parentId } : {}),
      position: [
        (body.x - SPACE_CENTER) * WORLD_SCALE,
        KIND_HEIGHT[body.object.kind],
        (body.y - SPACE_CENTER) * WORLD_SCALE,
      ] as const,
      luminosity: body.luminosity,
      tone: body.tone,
      signals: publicSignals(body.signals),
    })),
  ];

  const edges: PublicAtlasEdge[] = space.edges.map((edge) => ({
    id: edge.id,
    fromId: edge.fromId,
    toId: edge.toId,
    kind: edge.kind,
    strained: edge.strained,
  }));

  return { root, nodes, edges };
}

export function publicAtlasNode(
  projection: PublicAtlasProjection,
  id: string | null,
): PublicAtlasNode | null {
  if (!id) return null;
  return projection.nodes.find((node) => node.id === id) ?? null;
}
