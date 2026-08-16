const KEY="og-radar-trades-v1";
let trades=JSON.parse(localStorage.getItem(KEY)||"[]");
let selectedId=null;
const $=s=>document.querySelector(s);
const $$=s=>document.querySelectorAll(s);
const money=n=>new Intl.NumberFormat("en-US",{maximumFractionDigits:2}).format(Number(n)||0);
const pct=n=>(Number(n)||0).toFixed(1)+"%";
function save(){localStorage.setItem(KEY,JSON.stringify(trades));render();}
function toast(t){const x=$("#toast");x.textContent=t;x.classList.add("show");setTimeout(()=>x.classList.remove("show"),1800)}
function show(name){
  $$(".view").forEach(v=>v.classList.remove("active"));
  $("#"+name).classList.add("active");
  $$(".nav-item").forEach(n=>n.classList.toggle("active",n.dataset.action===name));
  if(name==="dashboard")renderDashboard();
  if(name==="history")renderHistory();
  if(name==="stats")renderStats();
}
function pnl(t,mc){
  if(!mc||!t.mc) return 0;
  return ((Number(mc)/Number(t.mc))-1)*100;
}
function card(t){
  const p=t.closed?pnl(t,t.exitMc):pnl(t,t.currentMc);
  return `<button class="trade-card" onclick="openTrade('${t.id}')">
    <div class="trade-main"><div class="trade-name">${esc(t.og)}</div>
    <div class="trade-meta">${esc(t.main)} · Entrada ${money(t.mc)} MC · ${t.entrySol} SOL</div></div>
    <div class="trade-pnl ${p>0?"positive":p<0?"negative":"neutral"}">${t.closed?(p>0?"+":"")+pct(p):t.currentMc?(p>0?"+":"")+pct(p):"OPEN"}</div>
  </button>`;
}
function renderDashboard(){
  const closed=trades.filter(t=>t.closed);
  const total=closed.reduce((s,t)=>s+t.entrySol*(pnl(t,t.exitMc)/100),0);
  $("#totalPnl").textContent=(total>=0?"+":"")+total.toFixed(3)+" SOL";
  $("#totalPnl").className="hero-number "+(total>=0?"positive":"negative");
  $("#tradeCount").textContent=trades.length;
  $("#winRate").textContent=closed.length?Math.round(closed.filter(t=>pnl(t,t.exitMc)>0).length/closed.length*100)+"%":"0%";
  const open=trades.filter(t=>!t.closed).slice().reverse();
  $("#openTrades").innerHTML=open.length?open.map(card).join():"<div class='trade-card'><div class='trade-meta'>No hay operaciones abiertas. Encuentra una narrativa, encuentra su OG y registra la entrada.</div></div>";
  $("#recentTrades").innerHTML=trades.slice().reverse().slice(0,5).map(card).join()||"<div class='trade-card'><div class='trade-meta'>Todavía no hay trades.</div></div>";
}
function openTrade(id){selectedId=id;const t=trades.find(x=>x.id===id);$("#tradeTitle").textContent=t.og;$("#currentMc").value=t.currentMc||"";renderDetail(t);show("trade")}
function renderDetail(t){
 const p=t.closed?pnl(t,t.exitMc):pnl(t,t.currentMc);
 $("#tradeDetail").innerHTML=`<div class="detail-grid">
 <div class="metric"><span>MC entrada</span><strong>$${money(t.mc)}</strong></div>
 <div class="metric"><span>MC actual</span><strong>${t.currentMc?"$"+money(t.currentMc):"—"}</strong></div>
 <div class="metric"><span>Liquidez</span><strong>${t.liquidity?"$"+money(t.liquidity):"—"}</strong></div>
 <div class="metric"><span>Volumen</span><strong>${t.volume?"$"+money(t.volume):"—"}</strong></div>
 <div class="metric"><span>Entrada</span><strong>${t.entrySol} SOL</strong></div>
 <div class="metric"><span>PnL</span><strong class="${p>0?"positive":p<0?"negative":""}">${t.currentMc?(p>0?"+":"")+pct(p):"—"}</strong></div>
 </div><div class="reason"><b>Motivo:</b> ${esc(t.reason)}</div>
 ${t.closed?`<div class="reason"><b>Salida:</b> $${money(t.exitMc)} MC · ${esc(t.exitReason||"")}</div>`:""}`;
}
$("#tradeForm").addEventListener("submit",e=>{
 e.preventDefault();
 const t={id:crypto.randomUUID(),date:new Date().toISOString(),main:$("#main").value.trim(),og:$("#og").value.trim(),ca:$("#ca").value.trim(),mc:Number($("#mc").value),liquidity:Number($("#liquidity").value)||0,volume:Number($("#volume").value)||0,buyers:Number($("#buyers").value)||0,entrySol:Number($("#entrySol").value),reason:$("#reason").value.trim(),currentMc:null,closed:false};
 trades.push(t);save();e.target.reset();$("#entrySol").value="0.03";selectedId=t.id;toast("Paper buy registrado");openTrade(t.id);
});
$("#updateBtn").onclick=()=>{const t=trades.find(x=>x.id===selectedId);const mc=Number($("#currentMc").value);if(!t||!mc)return;t.currentMc=mc;save();renderDetail(t);toast("MC actualizada")};
$("#sellBtn").onclick=()=>{const t=trades.find(x=>x.id===selectedId);if(!t)return;const mc=Number($("#currentMc").value);if(!mc){toast("Introduce la MC de salida");return}const why=prompt("¿Por qué sales?");t.exitMc=mc;t.currentMc=mc;t.exitReason=why||"No especificado";t.closed=true;t.closedAt=new Date().toISOString();save();toast("Paper sell registrado");setTimeout(()=>show("dashboard"),500)};
function renderHistory(){$("#historyList").innerHTML=trades.slice().reverse().map(card).join()||"<div class='trade-card'><div class='trade-meta'>Sin operaciones.</div></div>"}
function renderStats(){
 const closed=trades.filter(t=>t.closed), wins=closed.filter(t=>pnl(t,t.exitMc)>0), losses=closed.filter(t=>pnl(t,t.exitMc)<0);
 const avg=a=>a.length?a.reduce((s,t)=>s+pnl(t,t.exitMc),0)/a.length:0;
 const best=closed.length?Math.max(...closed.map(t=>pnl(t,t.exitMc))):0;
 const worst=closed.length?Math.min(...closed.map(t=>pnl(t,t.exitMc))):0;
 $("#statsGrid").innerHTML=[
  ["Trades",trades.length],["Win rate",closed.length?Math.round(wins.length/closed.length*100)+"%":"—"],
  ["Ganancia media",pct(avg(wins))],["Pérdida media",pct(avg(losses))],
  ["Mejor trade","+"+pct(best)],["Peor trade",pct(worst)],
  ["Abiertas",trades.filter(t=>!t.closed).length],["Cerradas",closed.length]
 ].map(x=>`<div class="stat"><small>${x[0].toUpperCase()}</small><strong>${x[1]}</strong></div>`).join("");
}
function render(){renderDashboard();renderHistory();renderStats()}
function esc(s){return String(s??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[m]))}
document.addEventListener("click",e=>{const a=e.target.closest("[data-action]");if(a)show(a.dataset.action)});
$("#exportBtn").onclick=()=>{
 const cols=["Fecha","Main","OG","CA","MC entrada","Liquidez","Volumen","Compradores","Entrada SOL","MC salida","PnL %","Motivo entrada","Motivo salida"];
 const rows=trades.map(t=>[t.date,t.main,t.og,t.ca,t.mc,t.liquidity,t.volume,t.buyers,t.entrySol,t.exitMc||"",t.closed?pnl(t,t.exitMc).toFixed(2):"",t.reason,t.exitReason||""]);
 const csv=[cols,...rows].map(r=>r.map(v=>`"${String(v??"").replaceAll('"','""')}"`).join(",")).join("\n");
 const blob=new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"}),u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download="og-radar-trades.csv";a.click();URL.revokeObjectURL(u);
};
$("#clearBtn").onclick=()=>{if(confirm("¿Borrar TODAS las operaciones? Esta acción no se puede deshacer.")){trades=[];save();toast("Datos borrados")}};
let deferredPrompt=null;
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredPrompt=e;$("#installBtn").classList.remove("hidden")});
$("#installBtn").onclick=async()=>{if(deferredPrompt){deferredPrompt.prompt();deferredPrompt=null;$("#installBtn").classList.add("hidden")}};
if("serviceWorker" in navigator) window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
render();