import { mkdir, access } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const target = join(root, "..", "public", "engine");
const files = [
  ["stockfish-19-single.js", "https://github.com/nmrugg/stockfish.js/releases/download/v19.0.1/stockfish-19-single.js"],
  ["stockfish-19-single.wasm", "https://github.com/nmrugg/stockfish.js/releases/download/v19.0.1/stockfish-19-single.wasm"],
];
await mkdir(target, { recursive: true });
for (const [name, url] of files) {
  const path = join(target, name);
  try { await access(path); console.log("Já existe:", name); continue; } catch {}
  console.log("Baixando", name, "...");
  const response = await fetch(url, { redirect: "follow" });
  if (!response.ok) throw new Error(`Falha ao baixar ${name}: HTTP ${response.status}`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.byteLength < 1000) throw new Error(`Arquivo inválido: ${name}`);
  const { writeFile } = await import("node:fs/promises");
  await writeFile(path, bytes);
  console.log(name, (bytes.byteLength / 1048576).toFixed(2), "MiB");
}
console.log("Stockfish 19 Full single-thread pronto em public/engine.");
