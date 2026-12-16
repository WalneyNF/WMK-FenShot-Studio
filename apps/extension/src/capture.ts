type Rect = { x: number; y: number; w: number; h: number };
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = $("screen") as HTMLCanvasElement;
const ctx = canvas.getContext("2d")!;
const statusEl = $("statusEl");
const saveButton = $("save") as HTMLButtonElement;
const folderInput = $("folder") as HTMLInputElement;
let source = new Image();
let naturalWidth = 0;
let naturalHeight = 0;
let selection: Rect | null = null;
let dragStart: {x:number;y:number} | null = null;
let displayScale = 1;

function point(event: PointerEvent) {
  const bounds = canvas.getBoundingClientRect();
  return {
    x: Math.max(0, Math.min(canvas.width, (event.clientX - bounds.left) * canvas.width / bounds.width)),
    y: Math.max(0, Math.min(canvas.height, (event.clientY - bounds.top) * canvas.height / bounds.height)),
  };
}
function paint() {
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(source,0,0,canvas.width,canvas.height);
  if (!selection || selection.w < 2 || selection.h < 2) return;
  ctx.save();
  ctx.fillStyle = "rgba(3,8,18,.58)";
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.clearRect(selection.x,selection.y,selection.w,selection.h);
  ctx.drawImage(source,selection.x,selection.y,selection.w,selection.h,selection.x,selection.y,selection.w,selection.h);
  ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = Math.max(2, canvas.width / 900);
  ctx.strokeRect(selection.x,selection.y,selection.w,selection.h);
  ctx.restore();
}
canvas.addEventListener("pointerdown", event => {
  dragStart = point(event); selection = {x:dragStart.x,y:dragStart.y,w:0,h:0}; canvas.setPointerCapture(event.pointerId); paint();
});
canvas.addEventListener("pointermove", event => {
  if (!dragStart) return;
  const p = point(event);
  selection = {x:Math.min(dragStart.x,p.x),y:Math.min(dragStart.y,p.y),w:Math.abs(p.x-dragStart.x),h:Math.abs(p.y-dragStart.y)};
  paint();
});
canvas.addEventListener("pointerup", () => {
  dragStart = null;
  if (selection && (selection.w < 8 || selection.h < 8)) selection = null;
  paint();
  statusEl.textContent = selection ? "RegiÃ£o selecionada. Clique em Salvar captura." : "Tela inteira selecionada.";
});
$("reset").addEventListener("click", () => { selection = null; paint(); statusEl.textContent = "Tela inteira selecionada."; });
$("close").addEventListener("click", () => window.close());

saveButton.addEventListener("click", async () => {
  saveButton.disabled = true;
  try {
    const crop = selection && selection.w >= 8 && selection.h >= 8 ? selection : {x:0,y:0,w:canvas.width,h:canvas.height};
    const output = document.createElement("canvas");
    output.width = Math.round(crop.w * naturalWidth / canvas.width);
    output.height = Math.round(crop.h * naturalHeight / canvas.height);
    const out = output.getContext("2d")!;
    out.drawImage(source, crop.x * naturalWidth / canvas.width, crop.y * naturalHeight / canvas.height, output.width, output.height, 0,0,output.width,output.height);
    const blob = await new Promise<Blob>((resolve,reject) => output.toBlob(b => b ? resolve(b) : reject(new Error("NÃ£o foi possÃ­vel gerar PNG.")), "image/png"));
    const dataUrl = await new Promise<string>((resolve,reject) => { const reader = new FileReader(); reader.onload=()=>resolve(String(reader.result)); reader.onerror=()=>reject(reader.error); reader.readAsDataURL(blob); });
    const folder = folderInput.value.trim().replace(/[<>:"/\\|?*]/g,"-").replace(/^\.+|\.+$/g,"") || "WMK-FenShot";
    const stamp = new Date().toISOString().replace(/[:.]/g,"-");
    const downloadId = await chrome.downloads.download({url:dataUrl,filename:folder + "/partida-" + stamp + ".png",saveAs:false, conflictAction:"uniquify"});
    statusEl.textContent = "Captura enviada para Downloads/" + folder + ". ID: " + downloadId;
  } catch (error) {
    statusEl.textContent = "Erro ao salvar: " + (error instanceof Error ? error.message : String(error));
  } finally { saveButton.disabled = false; }
});

async function init() {
  const stored = await chrome.storage.local.get("wmkPendingCapture");
  const dataUrl = stored.wmkPendingCapture as string | undefined;
  if (!dataUrl) { statusEl.textContent = "Nenhuma captura recebida. Volte ao monitor e tente novamente."; saveButton.disabled = true; return; }
  source.onload = () => {
    naturalWidth = source.naturalWidth; naturalHeight = source.naturalHeight;
    const maxWidth = Math.min(1400, window.innerWidth - 50);
    displayScale = Math.min(1, maxWidth / naturalWidth);
    canvas.width = Math.round(naturalWidth * displayScale);
    canvas.height = Math.round(naturalHeight * displayScale);
    paint();
    statusEl.textContent = naturalWidth + " Ã— " + naturalHeight + " pixels. Arraste para recortar.";
    void chrome.storage.local.remove("wmkPendingCapture");
  };
  source.onerror = () => { statusEl.textContent = "NÃ£o foi possÃ­vel carregar a imagem capturada."; saveButton.disabled = true; };
  source.src = dataUrl;
}
void init();
