// Unlock PDF: removes a PDF's password and restrictions with qpdf (WebAssembly,
// see lib/qpdf.ts), entirely in the browser.

import { runQpdf } from "@/lib/qpdf";

export type PdfLockState = "none" | "locked";

/** "none" = not encrypted at all (nothing to unlock), "locked" = has a password or restrictions. */
export async function lockState(file: File): Promise<PdfLockState> {
  const { PDFDocument, EncryptedPDFError } = await import("pdf-lib");
  try {
    await PDFDocument.load(await file.arrayBuffer(), { updateMetadata: false });
    return "none";
  } catch (e) {
    if (e instanceof EncryptedPDFError || (e instanceof Error && e.message.toLowerCase().includes("encrypt"))) return "locked";
    throw new Error("This file is damaged or not a valid PDF.");
  }
}

export type UnlockResult = { ok: true; blob: Blob } | { ok: false; reason: "password" };

/**
 * Remove encryption. Without a password this works for PDFs that open freely
 * but block printing or copying. With a password it unlocks PDFs that ask for
 * one when opened. Returns reason "password" if a (correct) password is needed.
 */
export async function unlockPdf(file: File, password?: string): Promise<UnlockResult> {
  const args = ["/in.pdf", "--decrypt", "/out.pdf"];
  if (password) args.unshift(`--password=${password}`);
  const { ok, output } = await runQpdf(file, args);
  // Failure here means a (correct) password is needed
  if (!ok || !output) return { ok: false, reason: "password" };
  return { ok: true, blob: new Blob([new Uint8Array(output)], { type: "application/pdf" }) };
}
