import type { AuthorityBoundary } from "@/contracts/product-federation/v0";

/**
 * Default federation boundary: connection is a channel, never an authority grant.
 * Shared by every declaration so the invariant cannot drift between products.
 */
export const DEFAULT_FEDERATION_AUTHORITY: AuthorityBoundary = {
  grantsAuthority: false,
  atlasMayNot: [
    "model the product's domain",
    "hand out a database handle, service role or table name",
    "override the product's release decisions",
  ],
  productMayNot: [
    "read Atlas registries beyond its declared narrow scopes",
    "treat a connection as a permission grant",
  ],
};
