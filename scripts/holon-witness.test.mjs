// Node 24 needs transform mode for the SDK’s TypeScript parameter properties.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks, stripTypeScriptTypes } from "node:module";
import test from "node:test";
import { prepareConsoleDraft, prepareReviewPreview } from "../src/modules/holons/review-preview.ts";

const hooks = registerHooks({
  load(url, context, next) {
    if (!url.includes("/src/witness/") || !url.endsWith(".ts")) return next(url, context);
    const source = stripTypeScriptTypes(readFileSync(new URL(url), "utf8"), { mode: "transform" });
    return { format: "module", shortCircuit: true, source };
  },
  resolve(specifier, context, next) {
    if (context.parentURL?.includes("/src/witness/") && specifier.startsWith(".")) {
      return next(specifier + ".ts", context);
    }
    return next(specifier, context);
  },
});
const { Recorder } = await import("../src/witness/sdk.ts");
const { IndexedDbStore } = await import("../src/witness/storage/indexeddb-store.ts");
const { MemoryStore } = await import("../src/witness/storage/memory-store.ts");
hooks.deregister();

test("real SDK with no signing key refuses drafts before appending", async () => {
  const store = new MemoryStore();
  // Existing device metadata only. Never open an empty store, which would mint keys.
  await store.saveDevice({ deviceId: "unsigned-fixture" }, null);
  const recorder = await Recorder.open(store);
  assert.equal(recorder.signingStatus.absent, true);
  await assert.rejects(
    prepareConsoleDraft("email", ["Topic", "Reader", "News", "reply"], recorder),
    /Witness unavailable/,
  );
  assert.deepEqual(await recorder.entries(), []);
});

test("real SDK stores a content-free observation and flags an unsigned chain", async () => {
  const store = new MemoryStore();
  await store.saveDevice({ deviceId: "unsigned-fixture" }, null);
  const recorder = await Recorder.open(store);
  const result = await prepareReviewPreview(
    {
      kind: "email",
      subject: "Private topic",
      greeting: "Hello",
      message: "News",
      nextStep: "Reply",
    },
    recorder,
  );
  const [entry] = await recorder.entries();
  assert.equal(entry.entryId, result.witnessEntryId);
  assert.equal(entry.type, "OBSERVATION");
  assert.match(entry.observation.note.value, /^SHA-256 [a-f0-9]{64}$/);
  assert.equal(JSON.stringify(entry).includes("Private topic"), false);
  assert.equal((await recorder.verify()).intact, false);
});

// Model serialized IDB request callbacks and a later transaction completion or abort.
function database(rows, abort = false) {
  return {
    open() {
      const request = {
        result: {
          close() {},
          transaction() {
            const transaction = {
              objectStore: () => ({
                transaction,
                getAll: () => respond([...rows]),
                add(entry) {
                  const result = respond(entry.entryId);
                  setImmediate(() => {
                    if (abort) transaction.onabort?.();
                    else {
                      rows.push(entry);
                      transaction.oncomplete?.();
                    }
                  });
                  return result;
                },
              }),
            };
            return transaction;
          },
        },
      };
      queueMicrotask(() => request.onsuccess());
      return request;
    },
  };
}

function respond(result) {
  const request = { result };
  queueMicrotask(() => request.onsuccess?.());
  return request;
}

const first = { sequence: 0, entryId: "first", entryHash: "a", previousEntryHash: null };
test("IndexedDbStore rejects a competing seal and wrong predecessor", async () => {
  const rows = [first];
  globalThis.indexedDB = database(rows);
  const store = new IndexedDbStore();
  await assert.rejects(store.appendEntry({ ...first, entryId: "competitor" }), /CHAIN_BROKEN/);
  await assert.rejects(
    store.appendEntry({ ...first, sequence: 1, previousEntryHash: "wrong" }),
    /CHAIN_BROKEN/,
  );
  const second = { sequence: 1, entryId: "second", entryHash: "b", previousEntryHash: "a" };
  await store.appendEntry(second);
  assert.deepEqual(rows, [first, second]);
});

test("IndexedDbStore does not acknowledge a rolled back write", async () => {
  const rows = [];
  globalThis.indexedDB = database(rows, true);
  await assert.rejects(new IndexedDbStore().appendEntry(first), /STORE_FAILURE/);
  assert.deepEqual(rows, []);
});
