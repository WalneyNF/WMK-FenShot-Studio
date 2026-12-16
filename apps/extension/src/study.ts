import { Chess, type Square } from "chess.js";

const $ = <T extends HTMLElement>(id:string) => document.getElementById(id) as T;
const input = (id:string) => document.getElementById(id) as HTMLInputElement;
const boardEl=$<HTMLDivElement>("board"), fenInput=$<HTMLInputElement>("fen");
const statusEl=$<HTMLParagraphElement>("engine-status"), evalEl=$<HTMLDivElement>("evaluation");
const bestEl=$<HTMLElement>("best-move"), lineEl=$<HTMLParagraphElement>("best-line");
const analyzeBtn=$<HTMLButtonElement>("analyze"), stopBtn=$<HTMLButtonElement>("stop");
const sideSelect=$<HTMLSelectElement>("side-to-move");
const chess=new Chess();
let flipped=false, selected:Square|null=null, lastMove:{from:Square;to:Square}|null=null;
let bestMove:{from:Square;to:Square}|null=null, worker:Worker|null=null, searching=false;

function squarePoint(square:Square){
  const file=square.charCodeAt(0)-97, rank=Number(square[1])-1;
  const col=flipped?7-file:file, row=flipped?rank:7-rank;
  return {x:(col+.5)*100,y:(row+.5)*100};
}
function render(){
  boardEl.replaceChildren();
  const files=flipped?["h","g","f","e","d","c","b","a"]:["a","b","c","d","e","f","g","h"];
  const ranks=flipped?[1,2,3,4,5,6,7,8]:[8,7,6,5,4,3,2,1];
  for(let ri=0;ri<8;ri++)for(let fi=0;fi<8;fi++){
    const rank=ranks[ri],file=files[fi],sq=(file+rank) as Square,piece=chess.get(sq);
    const cell=document.createElement("button");cell.className="square "+((fi+ri)%2===0?"dark":"light");cell.dataset.square=sq;
    if(selected===sq)cell.classList.add("selected");
    if(lastMove&&(lastMove.from===sq||lastMove.to===sq)&&input("show-last").checked)cell.classList.add("last-from");
    if(bestMove&&input("show-best").checked&&(bestMove.from===sq||bestMove.to===sq))cell.classList.add("best-from");
    if(piece){const img=document.createElement("img");img.src=chrome.runtime.getURL("src/pieces-svg/"+(piece.color==="w"?"w":"b")+piece.type.toUpperCase()+".svg");img.alt=piece.type;cell.append(img);}
    if(fi===0||ri===7){const c=document.createElement("span");c.className="coord";c.textContent=fi===0?String(rank):file;cell.append(c);}
    cell.addEventListener("click",()=>onSquare(sq));boardEl.append(cell);
  }
  if(bestMove&&input("show-best").checked){
    const a=squarePoint(bestMove.from),b=squarePoint(bestMove.to);
    const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.setAttribute("viewBox","0 0 800 800");svg.setAttribute("class","arrow-layer");
    const defs=document.createElementNS(svg.namespaceURI,"defs"),marker=document.createElementNS(svg.namespaceURI,"marker");
    marker.setAttribute("id","best-arrow-head");marker.setAttribute("markerWidth","8");marker.setAttribute("markerHeight","8");marker.setAttribute("refX","5");marker.setAttribute("refY","3");marker.setAttribute("orient","auto");
    const head=document.createElementNS(svg.namespaceURI,"path");head.setAttribute("d","M0,0 L0,6 L6,3 z");head.setAttribute("fill","#16c784");marker.append(head);defs.append(marker);svg.append(defs);
    const line=document.createElementNS(svg.namespaceURI,"line");line.setAttribute("x1",String(a.x*8));line.setAttribute("y1",String(a.y*8));line.setAttribute("x2",String(b.x*8));line.setAttribute("y2",String(b.y*8));line.setAttribute("stroke","#16c784");line.setAttribute("stroke-width","13");line.setAttribute("stroke-linecap","round");line.setAttribute("marker-end","url(#best-arrow-head)");line.setAttribute("opacity",".9");svg.append(line);boardEl.append(svg);
  }
  $("turn-label").textContent=chess.turn()==="w"?"Brancas jogam":"Pretas jogam";
  sideSelect.value=chess.turn();fenInput.value=chess.fen();
}
function onSquare(sq:Square){
  const p=chess.get(sq);
  if(selected){try{const m=chess.move({from:selected,to:sq,promotion:"q"});lastMove={from:m.from,to:m.to};selected=null;bestMove=null;render();return;}catch{/* movimento ilegal */}}
  selected=p&&p.color===chess.turn()?sq:null;render();
}
function send(command:string){worker?.postMessage(command);}
function ensureEngine(){
  if(worker)return;
  worker=new Worker(chrome.runtime.getURL("engine/stockfish-19-single.js"));
  worker.onmessage=(ev:MessageEvent)=>{
    const line=String(ev.data??"");
    if(line==="uciok"){send("setoption name Hash value 128");send("isready");return;}
    if(line==="readyok"){statusEl.textContent="Stockfish 19 pronto · WebAssembly";return;}
    const depth=/\bdepth (\d+)/.exec(line)?.[1],score=/score (cp|mate) (-?\d+)/.exec(line),pv=/\bpv (.+)$/.exec(line);
    if(line.startsWith("info ")&&score){
      const value=score[1]==="mate"?"M"+score[2]:(Number(score[2])/100*(chess.turn()==="w"?1:-1)).toFixed(2);
      evalEl.textContent=value.startsWith("M")?value:(Number(value)>0?"+":"")+value;
      if(depth)statusEl.textContent="Analisando · profundidade "+depth;
      if(pv){const moves=pv[1].split(" ");lineEl.textContent=moves.slice(0,8).join(" ");const uci=moves[0];if(uci&&uci.length>=4){bestMove={from:uci.slice(0,2) as Square,to:uci.slice(2,4) as Square};bestEl.textContent=uci;render();}}
    }
    if(line.startsWith("bestmove ")){searching=false;analyzeBtn.disabled=false;stopBtn.disabled=true;statusEl.textContent="Análise concluída.";const uci=line.split(/\s+/)[1];if(uci&&uci!=="(none)"){bestMove={from:uci.slice(0,2) as Square,to:uci.slice(2,4) as Square};bestEl.textContent=uci;render();}}
  };
  worker.postMessage("uci");
}
function analyze(){
  ensureEngine();if(searching)send("stop");
  bestMove=null;evalEl.textContent="…";bestEl.textContent="Calculando";lineEl.textContent="Buscando variantes...";
  analyzeBtn.disabled=true;stopBtn.disabled=false;searching=true;
  send("ucinewgame");send("position fen "+chess.fen());send("go depth "+$<HTMLSelectElement>("depth").value);
}
analyzeBtn.addEventListener("click",analyze);
stopBtn.addEventListener("click",()=>{send("stop");searching=false;analyzeBtn.disabled=false;stopBtn.disabled=true;statusEl.textContent="Análise interrompida.";});
$("flip").addEventListener("click",()=>{flipped=!flipped;render();});
$("undo").addEventListener("click",()=>{chess.undo();lastMove=null;bestMove=null;render();});
$("reset").addEventListener("click",()=>{chess.reset();lastMove=null;bestMove=null;render();});
$("load-fen").addEventListener("click",()=>{try{chess.load(fenInput.value.trim());lastMove=null;bestMove=null;render();statusEl.textContent="FEN carregada. Confira turno e direitos de roque."; }catch{statusEl.textContent="FEN inválida. Informe os seis campos."; }});
sideSelect.addEventListener("change",()=>{const f=chess.fen().split(" ");f[1]=sideSelect.value;try{chess.load(f.join(" "));lastMove=null;bestMove=null;render();}catch{statusEl.textContent="Não foi possível alterar o turno desta posição."; }});
for(const id of ["show-best","show-last"])$(id).addEventListener("change",render);
async function loadInitial(){
  const data=await chrome.storage.local.get("wmkStudyPlacement");
  const placement=typeof data.wmkStudyPlacement==="string"?data.wmkStudyPlacement:"";
  if(placement){try{chess.load(placement+" w - - 0 1");}catch{/* mantém posição inicial */}}
  render();ensureEngine();
}
void loadInitial();
window.addEventListener("beforeunload",()=>{send("quit");worker?.terminate();});

