import { afterEach, describe, expect, it, vi } from "vitest";
import { deleteSavedSearch, loadSavedSearches, saveSearch } from "./saved-searches";
import { EMPTY_FILTERS } from "./search";

afterEach(() => vi.unstubAllGlobals());

describe("Software Hub saved searches", () => {
  it("keeps rendering when access to localStorage itself throws", () => {
    vi.stubGlobal("window", {
      get localStorage() {
        throw new Error("Storage access denied");
      },
    });

    expect(loadSavedSearches()).toEqual([]);
    expect(saveSearch("Example", EMPTY_FILTERS)).toHaveLength(1);
    expect(deleteSavedSearch("missing")).toEqual([]);
  });

  it("keeps normal storage round trips working", () => {
    let raw: string | null = null;
    vi.stubGlobal("window", {
      localStorage: {
        getItem: () => raw,
        setItem: (_key: string, value: string) => {
          raw = value;
        },
      },
    });

    const [saved] = saveSearch("Example", EMPTY_FILTERS);
    expect(loadSavedSearches()).toEqual([saved]);
    expect(deleteSavedSearch(saved.id)).toEqual([]);
    expect(loadSavedSearches()).toEqual([]);
  });
});
