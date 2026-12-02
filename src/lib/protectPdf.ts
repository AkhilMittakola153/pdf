// Protect PDF: adds a password (AES-256) and optional restrictions with qpdf,
// entirely in the browser. The password never leaves the device.
import { lockState } from "@/lib/unlockPdf";
import { runQpdf } from "@/lib/qpdf";

export type Restrictions = { print: boolean; copy: boolean; edit: boolean }; // true = blocked

/** A long random password for the "owner" (permissions) password; never shown or stored. */
function randomOwnerPassword(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function protectPdf(file: File, password: string, block: Restrictions): Promise<Blob> {
  if ((await lockState(file)) === "locked") {
    throw new Error("This PDF already has a password or restrictions. Unlock it first with Unlock PDF, then protect it again.");
  }
  const restricted = block.print || block.copy || block.edit;
  // With restrictions, the owner password must differ from the open password,
  // otherwise anyone who can open the file could also lift the restrictions.
  const owner = restricted ? randomOwnerPassword() : password;
  const args = [
    "/in.pdf",
    "--encrypt",
    `--user-password=${password}`, // named options: a password starting with "-" is still read as a password
    `--owner-password=${owner}`,
    "--bits=256",
    ...(block.print ? ["--print=none"] : []),
    ...(block.copy ? ["--extract=n"] : []),
    ...(block.edit ? ["--modify=none"] : []),
    "--",
    "/out.pdf",
  ];
  const { ok, output } = await runQpdf(file, args);
  if (!ok || !output) throw new Error("This PDF could not be protected. It may be damaged; try Repair PDF first.");
  return new Blob([new Uint8Array(output)], { type: "application/pdf" });
}
