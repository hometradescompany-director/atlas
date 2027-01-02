/** Contextual creation projection. No provider authority is granted here. */
export type CreationId = "custody-bucket" | "customer" | "lead" | "property" | "registry" | "quote";
type CreationAction = { id: CreationId; label: string; mode: "local-form" | "route" };
const contextual: Readonly<Record<string, CreationAction>> = {
  "/more/cloud": { id: "custody-bucket", label: "Create private custody bucket", mode: "local-form" },
  "/customers": { id: "customer", label: "New customer", mode: "local-form" },
  "/more/leads": { id: "lead", label: "New lead", mode: "local-form" },
  "/more/properties": { id: "property", label: "New property", mode: "local-form" },
  "/more/registry": { id: "registry", label: "Birth registry", mode: "local-form" },
  "/quotes": { id: "quote", label: "New quote", mode: "route" },
};
export function contextualCreation(path: string): CreationAction | null {
  const key = path.replace(/\/+$/, "") || "/";
  return Object.prototype.hasOwnProperty.call(contextual, key) ? contextual[key] : null;
}
