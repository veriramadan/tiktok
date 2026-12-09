const $ = (id) => document.getElementById(id);
const form = $("analyzeForm"), input = $("videoUrl"), button = $("analyzeBtn"), statusEl = $("status");
const HISTORY_KEY = "gavinka_tiktok_analyzer_history_v1";
let toastTimer;
function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2600)}
function validTikTokUrl(raw){try{const u=new URL(raw);return /(^|\.)tiktok\.com$/i.test(u.hostname)}catch{return false}}
function getHistory(){try{return JSON.parse(localStorage.getItem(HISTORY_KEY)||"[]")}catch{return []}}
function saveHistory(item){const list=getHistory().filter(x=>x.url!==item.url);list.unshift(item);localStorage.setItem(HISTORY_KEY,JSON.stringify(list.slice(0,30)));renderHistory()}
function renderHistory(){const list=getHistory(),wrap=$("historyList");if(!list.length){wrap.innerHTML='<div class="empty">Belum ada riwayat analisis.</div>';return}wrap.innerHTML=list.map((x,i)=>`<div class="history-item"><img class="history-thumb" src="${escapeAttr(x.thumbnail||"")}" onerror="this.style.display='none'" alt=""><div class="history-info"><strong>${escapeHtml(x.title||"Video TikTok")}</strong><small>${escapeHtml(x.author||"Kreator")} · ${new Date(x.date).toLocaleDateString("id-ID")}</small></div><button class="history-open" data-index="${i}">BUKA</button></div>`).join("");wrap.querySelectorAll("[data-index]").forEach(b=>b.addEventListener("click",()=>{const x=getHistory()[Number(b.dataset.index)];input.value=x.url;analyze(x.url)}))}
function escapeHtml(s){return String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function escapeAttr(s){return escapeHtml(s).replace(/`/g,"&#96;")}
function showResult(d){
 $("result").classList.remove("hidden");
 $("authorName").textContent=d.author_name||"Kreator TikTok";
 $("authorHandle").textContent=d.author_url?new URL(d.author_url).pathname:"Profil kreator";
 $("avatar").textContent=(d.author_name||"G").trim().slice(0,2).toUpperCase();
 $("videoTitle").textContent=d.title||"Judul tidak tersedia";
 $("videoAuthor").textContent=d.author_name||"Tidak tersedia";
 $("previewTitle").textContent=d.title||"Video TikTok";
 $("previewAuthor").textContent=d.author_name||"Kreator TikTok";
 $("views").textContent=$("likes").textContent=$("comments").textContent=$("shares").textContent=$("saves").textContent=$("downloads").textContent="—";
 const img=$("thumbnail");if(d.thumbnail_url){img.src=d.thumbnail_url;img.classList.remove("hidden")}else{img.classList.add("hidden")}
 $("openVideo").href=d.video_url;
 $("historyPanel").classList.remove("hidden");
}
async function analyze(raw){
 if(!validTikTokUrl(raw)){toast("Masukkan URL TikTok yang valid.");return}
 button.disabled=true;button.textContent="ANALYZING...";statusEl.textContent="Mengambil metadata publik TikTok...";
 try{
   const response=await fetch("/api/analyze",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({url:raw})});
   const data=await response.json();
   if(!response.ok)throw new Error(data.error||"Gagal mengambil data TikTok.");
   showResult(data);
   saveHistory({url:data.video_url,title:data.title,author:data.author_name,thumbnail:data.thumbnail_url,date:Date.now()});
   statusEl.textContent="Analisis metadata berhasil.";
   $("result").scrollIntoView({behavior:"smooth",block:"start"});
 }catch(err){statusEl.textContent=err.message;toast(err.message)}
 finally{button.disabled=false;button.textContent="GET MEDIA"}
}
form.addEventListener("submit",e=>{e.preventDefault();analyze(input.value.trim())});
$("focusInput").addEventListener("click",()=>{input.focus();window.scrollTo({top:0,behavior:"smooth"})});
$("clearHistory").addEventListener("click",()=>{localStorage.removeItem(HISTORY_KEY);renderHistory();toast("Riwayat di perangkat ini dihapus.")});
$("soundInfo").addEventListener("click",()=>toast("API gratis oEmbed hanya menyediakan metadata, bukan file audio."));
document.querySelectorAll(".nav-item").forEach(btn=>btn.addEventListener("click",()=>{document.querySelectorAll(".nav-item").forEach(x=>x.classList.remove("active"));btn.classList.add("active");const tab=btn.dataset.tab;if(tab==="history")$("historyPanel").scrollIntoView({behavior:"smooth"});else if(tab==="home")window.scrollTo({top:0,behavior:"smooth"});else if(tab==="download")toast("Unduhan media langsung memerlukan penyedia API media.");else if(tab==="profile")toast("TIKTOK ANALYZER By Gavinka²² · Free metadata analyzer.")}));
renderHistory();
