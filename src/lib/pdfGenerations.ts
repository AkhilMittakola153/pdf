// Fixes PDFs that were changed after they were first made (an "incremental update",
// e.g. when an app appends Content Credentials or a signature). Such files can hold
// two versions of the same object: an old one (generation 0) and the current one
// (generation 1 or higher). pdf-lib keeps both and writes both out under the same
// object number, and packs generation-1 objects into object streams, where only
// generation 0 exists. Strict readers such as Adobe Acrobat then can't find the
// document's root ("The root object is missing or invalid").
// Fix: right after loading, give every object with a generation above 0 a fresh
// object number (generation 0) and update all references to it, including the
// trailer. The stale old copy keeps its number and is simply never used.
import type { PDFDocument, PDFObject } from "pdf-lib";

/** Call right after PDFDocument.load(), before reading pages or forms. Returns how many objects were renumbered. */
export async function renumberUpdatedObjects(doc: PDFDocument): Promise<number> {
  const { PDFRef, PDFArray, PDFDict, PDFStream } = await import("pdf-lib");
  const ctx = doc.context;
  const moved = new Map<string, PDFObject>();
  for (const [ref, obj] of ctx.enumerateIndirectObjects()) {
    if (ref.generationNumber === 0) continue;
    const fresh = ctx.nextRef();
    ctx.assign(fresh, obj);
    ctx.delete(ref);
    moved.set(ref.tag, fresh);
  }
  if (moved.size === 0) return 0; // the usual case: nothing to do

  const fix = (o: PDFObject): PDFObject => {
    if (o instanceof PDFRef) return moved.get(o.tag) ?? o;
    if (o instanceof PDFStream) fix(o.dict);
    else if (o instanceof PDFArray) for (let i = 0; i < o.size(); i++) o.set(i, fix(o.get(i)));
    else if (o instanceof PDFDict) for (const [key, value] of o.entries()) o.set(key, fix(value));
    return o;
  };
  for (const [, obj] of ctx.enumerateIndirectObjects()) fix(obj);
  const t = ctx.trailerInfo;
  if (t.Root) t.Root = fix(t.Root);
  if (t.Info) t.Info = fix(t.Info);
  if (t.Encrypt) t.Encrypt = fix(t.Encrypt);
  if (t.ID) t.ID = fix(t.ID);
  return moved.size;
}
