const gamesEl = document.getElementById("games");
const searchEl = document.getElementById("search");
const sortEl = document.getElementById("sort");
const countEl = document.getElementById("game-count");
let games = [];
const icons = ["🕹️","🚀","🧩","🏎️","🐉","⭐","🎯","👾"];
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
async function loadGames(){
  try{const r=await fetch("/api/games");games=await r.json();render();}
  catch{gamesEl.innerHTML='<div class="empty">Oyunlar şu anda yüklenemedi. Sunucuyu kontrol et.</div>';countEl.textContent="Bağlantı yok";}
}
function render(){
  const q=searchEl.value.toLocaleLowerCase("tr");
  let list=games.filter(g=>(g.title+" "+g.description).toLocaleLowerCase("tr").includes(q));
  if(sortEl.value==="popular")list.sort((a,b)=>(b.plays||0)-(a.plays||0));
  if(sortEl.value==="az")list.sort((a,b)=>a.title.localeCompare(b.title,"tr"));
  else if(sortEl.value==="new")list.sort((a,b)=>b.createdAt-a.createdAt);
  countEl.textContent=`${list.length} oyun`;
  if(!list.length){gamesEl.innerHTML='<div class="empty">Henüz burada oyun yok. İlk oyunu sen yayınla! 🎮</div>';return;}
  gamesEl.innerHTML=list.map((g,i)=>`<article class="game-card"><div class="game-cover">${icons[i%icons.length]}</div><div class="game-info"><h3>${esc(g.title)}</h3><p>${esc(g.description)}</p><div class="game-meta"><span>▶ ${g.plays||0} oynanma</span><button class="play-btn" data-play="${esc(g.id)}">Oyna →</button></div></div></article>`).join("");
  gamesEl.querySelectorAll("[data-play]").forEach(btn=>btn.addEventListener("click",()=>playGame(btn.dataset.play)));
}
async function playGame(id){
  const game=games.find(g=>g.id===id);if(!game)return;
  document.getElementById("modal-title").textContent=game.title;
  document.getElementById("game-frame").src=game.url;
  document.getElementById("game-modal").classList.add("open");
  document.getElementById("game-modal").setAttribute("aria-hidden","false");
  try{const r=await fetch(`/api/games/${encodeURIComponent(id)}/play`,{method:"POST"});const d=await r.json();game.plays=d.plays;render();}catch{}
}
function closeGame(){document.getElementById("game-modal").classList.remove("open");document.getElementById("game-modal").setAttribute("aria-hidden","true");document.getElementById("game-frame").src="about:blank";}
document.getElementById("close-modal").addEventListener("click",closeGame);
document.getElementById("game-modal").addEventListener("click",e=>{if(e.target.id==="game-modal")closeGame();});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeGame();});
searchEl.addEventListener("input",render);sortEl.addEventListener("change",render);
document.getElementById("publish-form").addEventListener("submit",async e=>{
  e.preventDefault();const form=e.currentTarget;const status=document.getElementById("form-status");const data=new FormData(form);const key=data.get("key");data.delete("key");
  status.textContent="Oyun yükleniyor…";
  try{const r=await fetch("/api/games",{method:"POST",headers:{"x-admin-key":key},body:data});const result=await r.json();if(!r.ok)throw new Error(result.error||"Yayınlama başarısız.");
    status.textContent="🎉 Oyunun yayınlandı! Artık herkes oyunlar bölümünden ulaşabilir.";form.reset();await loadGames();document.getElementById("kesfet").scrollIntoView({behavior:"smooth"});
  }catch(err){status.textContent="Hata: "+err.message;}
});
loadGames();
