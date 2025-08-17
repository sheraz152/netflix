const SAMPLE_VIDEOS = {
  bunny: "https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
  elephants: "https://storage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
  sintel: "https://storage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4",
};

const seedTitles = [
  {
    id: "t1",
    type: "movie",
    title: "Crimson Horizon",
    description: "A pilot fights to save a drifting colony above Jupiter.",
    year: 2024, rating: 8.7, duration: "2h 12m",
    genres: ["Sci-Fi","Action"], cast: ["A. Reyes","M. Tanaka","L. Brooks"],
    poster: "https://picsum.photos/300/450?random=101",
    backdrop: "https://picsum.photos/1200/600?random=201",
    trailer: SAMPLE_VIDEOS.bunny
  },
  {
    id: "t2",
    type: "series",
    title: "Neon District",
    description: "Detectives trace a cyber-heist through a city that never sleeps.",
    year: 2025, rating: 8.3, seasons: 1,
    genres: ["Thriller","Drama"], cast: ["H. Patel","J. Becker","S. Noor"],
    poster: "https://picsum.photos/300/450?random=102",
    backdrop: "https://picsum.photos/1200/600?random=202",
    episodes: [
      { season:1, number:1, title:"Boot Sequence", video:SAMPLE_VIDEOS.elephants },
      { season:1, number:2, title:"Proxy",          video:SAMPLE_VIDEOS.sintel },
    ]
  },
  {
    id: "t3",
    type: "movie",
    title: "Arc Light",
    description: "A rogue physicist weaponizes auroras to hijack satellites.",
    year: 2023, rating: 8.1, duration: "1h 56m",
    genres: ["Action","Thriller"], cast: ["M. Khan","R. Silva","Y. Chen"],
    poster: "https://picsum.photos/300/450?random=103",
    backdrop: "https://picsum.photos/1200/600?random=203",
    trailer: SAMPLE_VIDEOS.sintel
  }
];

const store = {
  getTitles() {
    const local = JSON.parse(localStorage.getItem("sf.titles") || "null");
    return local?.length ? local : seedTitles;
  },
  setTitles(all) {
    localStorage.setItem("sf.titles", JSON.stringify(all));
  },
  get myList(){ return new Set(JSON.parse(localStorage.getItem("sf.mylist") || "[]")); },
  set myListSet(s){ localStorage.setItem("sf.mylist", JSON.stringify([...s])); },
  history(){ return JSON.parse(localStorage.getItem("sf.history") || "[]"); },
  pushHistory(entry){
    const arr = this.history().filter(x => !(x.id===entry.id && x.when===entry.when));
    arr.unshift(entry);
    localStorage.setItem("sf.history", JSON.stringify(arr.slice(0,50)));
  },
  get user(){ return JSON.parse(localStorage.getItem("sf.user") || "null"); },
  set user(val){ val ? localStorage.setItem("sf.user", JSON.stringify(val)) : localStorage.removeItem("sf.user"); },
};

/* --------------------------
   DOM helpers
---------------------------*/
const $ = (sel, parent=document) => parent.querySelector(sel);
const $$ = (sel, parent=document) => [...parent.querySelectorAll(sel)];
const byId = id => document.getElementById(id);

function setActiveRoute(route){
  $$(".nav .link").forEach(b => b.classList.toggle("is-active", b.dataset.route===route));
  // Show/hide sections
  $("#profile").classList.add("hidden");
  $("#admin").classList.add("hidden");
  if (route==="mylist") $("#profile").classList.remove("hidden");
  if (route==="admin") $("#admin").classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* --------------------------
   Render: hero & rows
---------------------------*/
let ALL = store.getTitles();

function pickHero(){
  return ALL[0];
}

function renderHero(item){
  byId("heroImg").src = item.backdrop;
  byId("heroImg").alt = item.title;
  byId("heroTitle").textContent = item.title;
  byId("heroDesc").textContent = item.description;
  byId("heroWatch").onclick = () => openPlayer(item);
  byId("heroMore").onclick = () => openDetail(item);
}

function cardHTML(t){
  return `
    <article class="card-tile" role="listitem">
      <button class="card-tile__media" data-action="open" data-id="${t.id}" aria-label="Open ${t.title}">
        <img src="${t.poster}" alt="${t.title}" loading="lazy">
      </button>
      <div class="card-tile__body">
        <div class="card-tile__title" title="${t.title}">${t.title}</div>
        <div class="card-tile__meta">${t.year} • ${t.rating}/10</div>
      </div>
    </article>`;
}

function renderRow(el, list){
  el.innerHTML = list.map(cardHTML).join("");
  // delegate click
  el.onclick = (e) => {
    const btn = e.target.closest("[data-action='open']");
    if (!btn) return;
    const id = btn.dataset.id;
    const t = ALL.find(x => x.id===id);
    if (t) openDetail(t);
  };
}

// Row scroll buttons
function wireRowChevrons(){
  $$(".row").forEach(row => {
    const track = $(".row__track", row);
    $(".row__chev--left", row).onclick = () => track.scrollBy({left:-600, behavior:"smooth"});
    $(".row__chev--right", row).onclick = () => track.scrollBy({left:600, behavior:"smooth"});
  });
}

/* --------------------------
   Search / filtering / routes
---------------------------*/
function applySearch(){
  const q = byId("searchInput").value.trim().toLowerCase();
  const filter = t => t.title.toLowerCase().includes(q);
  const trending = ALL.filter((_,i)=> i%3===0).filter(filter);
  const top = ALL.filter((_,i)=> i%3===1).filter(filter);
  const fresh = ALL.filter((_,i)=> i%3===2).filter(filter);

  renderRow(byId("row-trending"), trending);
  renderRow(byId("row-top"), top);
  renderRow(byId("row-new"), fresh);
  wireRowChevrons();
}

function routeTo(kind){
  setActiveRoute(kind);
  if (kind==="mylist") renderProfile();
  if (kind==="admin") ; // nothing extra
  if (kind==="tv") filterByType("series");
  if (kind==="movies") filterByType("movie");
  if (["home","tv","movies"].includes(kind)) applySearch();
}

function filterByType(type){
  const list = ALL.filter(t => t.type===type);
  renderRow(byId("row-trending"), list.slice(0,8));
  renderRow(byId("row-top"), list.slice(8,16));
  renderRow(byId("row-new"), list.slice(16,24));
  wireRowChevrons();
}

/* --------------------------
   Detail modal
---------------------------*/
const detailDialog = byId("detailModal");
let currentDetail = null;

function openDetail(t){
  currentDetail = t;
  byId("detailPoster").src = t.poster;
  byId("detailPoster").alt = t.title;
  byId("detailTitle").textContent = t.title;
  byId("detailMeta").textContent =
    `${t.year} • ${(t.genres||[]).join(", ")} • ${t.rating}/10`;
  byId("detailDesc").textContent = t.description || "";
  byId("detailCast").textContent = t.cast?.length ? `Cast: ${t.cast.join(" • ")}` : "";

  // My List btn
  const addBtn = byId("detailAdd");
  addBtn.textContent = inMyList(t.id) ? "✓ In My List" : "+ My List";
  addBtn.onclick = () => { toggleMyList(t.id); openDetail(t); };

  // Watch
  byId("detailWatch").onclick = () => openPlayer(t);

  // Episodes
  const wrap = byId("episodesWrap");
  const list = byId("episodesList");
  if (t.type==="series" && t.episodes?.length){
    wrap.classList.remove("hidden");
    list.innerHTML = t.episodes.map(ep => `
      <div class="ep">
        <div>S${ep.season} · E${ep.number} — ${ep.title}</div>
        <button class="btn btn--ghost" data-ep="${ep.season}:${ep.number}">Play</button>
      </div>`).join("");
    list.onclick = (e) => {
      const btn = e.target.closest("[data-ep]");
      if(!btn) return;
      const [s,n] = btn.dataset.ep.split(":").map(Number);
      openPlayer(t, {season:s, number:n});
    };
  } else {
    wrap.classList.add("hidden");
    list.innerHTML = "";
  }

  detailDialog.showModal();
}

$$("[data-close]").forEach(btn => btn.addEventListener("click", e => {
  const d = e.currentTarget.closest("dialog");
  d?.close();
}));

/* --------------------------
   Player modal
---------------------------*/
const playerDialog = byId("playerModal");
const videoEl = byId("video");
let currentPlaying = null;

function findEpisode(t, s1n2){
  if (!s1n2) return null;
  return (t.episodes||[]).find(x => x.season===s1n2.season && x.number===s1n2.number) || null;
}

function openPlayer(t, s1n2){
  currentPlaying = { t, s1n2 };
  const ep = t.type==="series" ? findEpisode(t, s1n2) || t.episodes?.[0] : null;
  const src = t.type==="series" ? ep?.video : (t.trailer || "");
  videoEl.src = src || SAMPLE_VIDEOS.bunny;
  videoEl.currentTime = 0;
  videoEl.play().catch(()=>{ /* autoplay may be blocked */ });

  byId("playerTitle").textContent =
    t.type==="series" && ep ? `${t.title} — S${ep.season}E${ep.number}: ${ep.title}` : t.title;

  // Episode chooser row
  const chooser = byId("episodeChooser");
  if (t.type==="series" && t.episodes?.length){
    chooser.classList.remove("hidden");
    chooser.innerHTML = t.episodes.map(e => `
      <button class="btn btn--ghost" data-ep="${e.season}:${e.number}">S${e.season}E${e.number}</button>
    `).join("");
    chooser.onclick = (e) => {
      const b = e.target.closest("[data-ep]");
      if(!b) return;
      const [s,n] = b.dataset.ep.split(":").map(Number);
      openPlayer(t, {season:s, number:n});
    };
  } else {
    chooser.classList.add("hidden");
    chooser.innerHTML = "";
  }

  // Save history
  store.pushHistory({
    id: t.id,
    title: t.title,
    when: Date.now(),
    at: 0
  });

  playerDialog.showModal();
}

// Player controls
byId("btnPlay").onclick = () => {
  if (videoEl.paused) { videoEl.play(); byId("btnPlay").textContent = "Pause"; }
  else { videoEl.pause(); byId("btnPlay").textContent = "Play"; }
};
videoEl.addEventListener("play", ()=> byId("btnPlay").textContent = "Pause");
videoEl.addEventListener("pause", ()=> byId("btnPlay").textContent = "Play");
byId("vol").oninput = (e)=> videoEl.volume = Number(e.target.value);
byId("btnFs").onclick = async ()=>{
  const wrap = byId("playerModal").querySelector(".modal__content");
  if (!document.fullscreenElement) await wrap.requestFullscreen();
  else await document.exitFullscreen();
};
byId("btnSub").onclick = () => alert("Subtitles demo: add WebVTT tracks to the <video> element.");

/* --------------------------
   Auth (localStorage mock)
---------------------------*/
const authModal = byId("authModal");
byId("openLogin").onclick = () => authModal.showModal();

$(".tabs").addEventListener("click", (e)=>{
  const tab = e.target.closest(".tab"); if(!tab) return;
  $$(".tab").forEach(t => t.classList.toggle("is-active", t===tab));
  const name = tab.dataset.tab;
  $$(".auth__panel").forEach(p => p.classList.toggle("hidden", p.dataset.panel!==name));
});

byId("loginForm").onsubmit = (e)=>{
  e.preventDefault();
  const fd = new FormData(e.target);
  const email = fd.get("email").toString().trim();
  const name = email.split("@")[0];
  store.user = { name, email };
  authModal.close(); updateAuthUI();
};

byId("signupForm").onsubmit = (e)=>{
  e.preventDefault();
  const fd = new FormData(e.target);
  store.user = {
    name: fd.get("name").toString().trim(),
    email: fd.get("email").toString().trim()
  };
  authModal.close(); updateAuthUI();
};

byId("logoutBtn").onclick = ()=>{ store.user = null; updateAuthUI(); routeTo("home"); };

function updateAuthUI(){
  const u = store.user;
  const userBox = byId("authUser");
  const signBtn = byId("openLogin");
  if (u){
    userBox.classList.remove("hidden");
    signBtn.classList.add("hidden");
    byId("userName").textContent = u.name;
    byId("profileName").textContent = u.name;
    byId("profileEmail").textContent = u.email;
  } else {
    userBox.classList.add("hidden");
    signBtn.classList.remove("hidden");
    byId("profileName").textContent = "Guest";
    byId("profileEmail").textContent = "—";
  }
}

/* --------------------------
   My List
---------------------------*/
function inMyList(id){ return store.myList.has(id); }
function toggleMyList(id){
  const set = store.myList;
  if (set.has(id)) set.delete(id); else set.add(id);
  store.myListSet = set;
  renderProfile(); // refresh list
}

function renderProfile(){
  const grid = byId("myListGrid");
  const ids = [...store.myList];
  const items = ALL.filter(t => ids.includes(t.id));
  grid.innerHTML = items.length ? items.map(cardHTML).join("") : `<div class="card">Your list is empty.</div>`;
  grid.onclick = (e)=>{
    const btn = e.target.closest("[data-action='open']"); if(!btn) return;
    const t = ALL.find(x => x.id===btn.dataset.id); if (t) openDetail(t);
  };

  const hGrid = byId("historyGrid");
  const hist = store.history();
  hGrid.innerHTML = hist.length
    ? hist.map(h => `<div class="card"><strong>${h.title}</strong><div class="card__row"><span>Watched</span><span>${new Date(h.when).toLocaleString()}</span></div></div>`).join("")
    : `<div class="card">No watch history yet.</div>`;
}

/* --------------------------
   Admin (add new titles)
---------------------------*/
byId("adminForm").onsubmit = (e)=>{
  e.preventDefault();
  const fd = new FormData(e.target);
  const t = {
    id: crypto.randomUUID(),
    type: fd.get("type"),
    title: fd.get("title")?.toString() || "Untitled",
    description: fd.get("description")?.toString() || "",
    year: Number(fd.get("year") || 2025),
    rating: Number(fd.get("rating") || 8),
    genres: (fd.get("genres")?.toString() || "").split(",").map(s=>s.trim()).filter(Boolean),
    cast: (fd.get("cast")?.toString() || "").split(",").map(s=>s.trim()).filter(Boolean),
    poster: fd.get("poster")?.toString() || "https://picsum.photos/300/450?random=500",
    backdrop: fd.get("backdrop")?.toString() || "https://picsum.photos/1200/600?random=600",
    trailer: fd.get("trailer")?.toString() || SAMPLE_VIDEOS.bunny,
  };
  ALL = [t, ...ALL];
  store.setTitles(ALL);
  e.target.reset();
  alert(`Added: ${t.title}`);
  applySearch();
};

/* --------------------------
   Navbar & search events
---------------------------*/
$("#searchForm").addEventListener("submit", (e)=>{ e.preventDefault(); applySearch(); });

$$(".nav__links .link").forEach(b => b.addEventListener("click", ()=> routeTo(b.dataset.route)));

const navToggle = byId("navToggle");
navToggle.addEventListener("click", ()=>{
  const expanded = navToggle.getAttribute("aria-expanded") === "true";
  navToggle.setAttribute("aria-expanded", String(!expanded));
  $(".nav__links").style.display = expanded ? "none" : "flex";
});

/* --------------------------
   Boot
---------------------------*/
(function init(){
  byId("year").textContent = new Date().getFullYear();

  updateAuthUI();
  renderHero(pickHero());
  applySearch();
  wireRowChevrons();

  // Close dialogs on backdrop click (polyfill-like)
  $$("dialog").forEach(d => {
    d.addEventListener("click", (e)=>{
      const rect = d.querySelector(".modal__content").getBoundingClientRect();
      const inDialog = e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom;
      if (!inDialog) d.close();
    });
  });
})();