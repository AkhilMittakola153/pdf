// Copies qpdf (WebAssembly build, used by Unlock PDF) into /public so the
// browser loads it as plain files, only on that page. Runs automatically
// before `npm run dev` and `npm run build` (see package.json).
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";

const srcDir = path.join(process.cwd(), "node_modules", "@neslinesli93", "qpdf-wasm", "dist");
const destDir = path.join(process.cwd(), "public", "qpdf");

for (const f of ["qpdf.js", "qpdf.wasm"]) {
  if (!existsSync(path.join(srcDir, f))) {
    console.error("qpdf not found. Run: npm i @neslinesli93/qpdf-wasm");
    process.exit(1);
  }
}
mkdirSync(destDir, { recursive: true });
for (const f of ["qpdf.js", "qpdf.wasm"]) copyFileSync(path.join(srcDir, f), path.join(destDir, f));
console.log("Copied qpdf to public/qpdf/");
