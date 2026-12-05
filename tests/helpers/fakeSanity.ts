import { createHash } from "crypto";
import { evaluate, parse } from "groq-js";

type Doc = { _id: string; _type: string; [key: string]: unknown };

class FakeClientError extends Error {
  constructor(message: string, public statusCode: number) {
    super(message);
  }
}

/**
 * Stands in for @sanity/client: runs real GROQ (via groq-js) against an in-memory dataset and
 * applies mutations to it, mimicking the API's 409 on duplicate `create`.
 */
export function createFakeSanity(
  initial: Doc[] = [],
  // Real Sanity reads image dimensions from the file; tests supply them by filename.
  imageDimensions: (filename: string) => { width: number; height: number } = () => ({ width: 100, height: 100 }),
) {
  const docs = new Map<string, Doc>(initial.map((d) => [d._id, d]));

  const stamp = (doc: Doc): Doc => {
    const now = new Date().toISOString();
    return { _createdAt: now, _updatedAt: now, _rev: "rev", ...doc };
  };

  async function fetch<T = unknown>(query: string, params: Record<string, unknown> = {}): Promise<T> {
    // perspective: "published" — drafts are invisible to the site.
    const dataset = [...docs.values()].filter((d) => !d._id.startsWith("drafts."));
    const result = await evaluate(parse(query, { params }), { dataset, params });
    return (await result.get()) as T;
  }

  const client = {
    fetch,
    async getDocument(id: string) {
      return docs.get(id);
    },
    async create(doc: Doc) {
      if (docs.has(doc._id)) throw new FakeClientError(`Document by ID "${doc._id}" already exists`, 409);
      const stored = stamp(doc);
      docs.set(doc._id, stored);
      return stored;
    },
    async createOrReplace(doc: Doc) {
      const stored = stamp(doc);
      docs.set(doc._id, stored);
      return stored;
    },
    assets: {
      // Like Sanity, identical bytes produce the same asset document.
      async upload(kind: "image" | "file", body: Buffer, { filename, contentType }: { filename?: string; contentType?: string } = {}) {
        const sha1 = createHash("sha1").update(body).digest("hex");
        const ext = filename?.split(".").pop() ?? "bin";
        const _id = `${kind}-${sha1}-${ext}`;
        const asset: Doc = {
          _id,
          _type: kind === "image" ? "sanity.imageAsset" : "sanity.fileAsset",
          url: `https://cdn.sanity.io/${kind}s/test/production/${sha1}.${ext}`,
          originalFilename: filename,
          mimeType: contentType,
          sha1hash: sha1,
          ...(kind === "image" && filename ? { metadata: { dimensions: imageDimensions(filename) } } : {}),
        };
        if (!docs.has(_id)) docs.set(_id, stamp(asset));
        return docs.get(_id)!;
      },
    },
    async createIfNotExists(doc: Doc) {
      const existing = docs.get(doc._id);
      if (existing) return existing;
      const stored = stamp(doc);
      docs.set(doc._id, stored);
      return stored;
    },
  };

  return {
    client,
    docs,
    reset(next: Doc[] = []) {
      docs.clear();
      next.forEach((d) => docs.set(d._id, d));
    },
    ofType(type: string) {
      return [...docs.values()].filter((d) => d._type === type);
    },
  };
}

export type FakeSanity = ReturnType<typeof createFakeSanity>;
