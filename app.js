(function(){
  const ALL_PERKS = [...SURVIVOR_PERKS, ...KILLER_PERKS];
  const byId = id => ALL_PERKS.find(p => p.id === id);

  let state = {
    role: "survivor",
    query: "",
    activeTags: new Set(),
    selectedPerkId: null,
    build: { survivor: [null,null,null,null], killer: [null,null,null,null] },
  };

  const $grid = document.getElementById("grid");
  const $count = document.getElementById("countLine");
  const $search = document.getElementById("search");
  const $tagFilters = document.getElementById("tagFilters");
  const $detail = document.getElementById("detailPanel");
  const $slots = document.getElementById("buildSlots");
  const $clear = document.getElementById("clearBuild");

  const TAG_LABELS = {
    "reparation":"Réparation","altruisme":"Altruisme","debut-partie":"Début de partie",
    "information":"Information","aura":"Lecture d'aura","coordination":"Coordination",
    "solo-queue":"Solo queue","soin":"Soin","apres-decrochage":"Après décrochage",
    "endgame":"Fin de partie","evasion":"Évasion","epuisement":"Épuisement",
    "course-poursuite":"Course-poursuite","furtivite":"Furtivité","anti-son":"Anti-son",
    "protection":"Protection","sabotage":"Sabotage","anti-aura":"Anti-aura",
    "anti-tunnel":"Anti-tunnel","anticipation":"Anticipation","risque":"Risque",
    "recuperation":"Récupération","ressource":"Ressource","synergie-info":"Synergie info",
    "vitesse-action":"Vitesse d'action","apres-accrochage":"Après accrochage",
    "defense-gen":"Défense de générateur","regression":"Régression","ralentissement":"Ralentissement",
    "hex":"Totem hexagonal","chasse":"Chasse","snowball":"Snowball","protection-hex":"Protection de hex",
    "suivi-gen":"Suivi de générateur","anti-boucle":"Anti-boucle","anti-soin":"Anti-soin",
    "gen-slow":"Ralentit les gens","obsession":"Obsession","cooldown":"Cooldown","mobilite":"Mobilité",
    "transport":"Transport","contre-evasion":"Contre-évasion","comeback":"Comeback",
    "expose":"Exposé","piege":"Piège totem","anti-objet":"Anti-objet","skill-check":"Skill check",
    "rayon-terreur":"Rayon de terreur","synergie-terreur":"Synergie rayon de terreur",
  };

  function currentPerks(){
    return (state.role === "survivor" ? SURVIVOR_PERKS : KILLER_PERKS);
  }

  function visiblePerks(){
    const q = state.query.trim().toLowerCase();
    return currentPerks().filter(p=>{
      if(state.activeTags.size){
        const hasAll = [...state.activeTags].every(t=>p.tags.includes(t));
        if(!hasAll) return false;
      }
      if(!q) return true;
      return p.name.toLowerCase().includes(q) || p.character.toLowerCase().includes(q) || p.desc.toLowerCase().includes(q);
    });
  }

  function renderTagFilters(){
    const tagSet = new Set();
    currentPerks().forEach(p=>p.tags.forEach(t=>tagSet.add(t)));
    const tags = [...tagSet].sort((a,b)=>(TAG_LABELS[a]||a).localeCompare(TAG_LABELS[b]||b));
    $tagFilters.innerHTML = tags.map(t=>
      `<button type="button" class="tagfilter${state.activeTags.has(t)?' active':''}" data-tag="${t}">${TAG_LABELS[t]||t}</button>`
    ).join("");
  }

  function renderGrid(){
    const perks = visiblePerks();
    $count.textContent = `${perks.length} perk${perks.length>1?"s":""} ${state.role==="survivor"?"survivant":"tueur"}${state.role==="survivor"?"e":""}${perks.length>1?"s":""} affichée${perks.length>1?"s":""}`;
    if(perks.length===0){
      $grid.innerHTML = `<div class="empty"><h3>Aucune perk trouvée</h3><p>Essayez un autre terme de recherche ou retirez un filtre.</p></div>`;
      return;
    }
    const slots = state.build[state.role];
    $grid.innerHTML = perks.map(p=>{
      const selected = slots.includes(p.id);
      return `<article class="pcard role-${p.role}${selected?' selected':''}" data-id="${p.id}">
        <button type="button" class="addbtn" data-add="${p.id}" title="${selected?'Retirer du build':'Ajouter au build'}">${selected?'✓':'+'}</button>
        <div class="pname">${p.name}</div>
        <div class="pchar">${p.character}</div>
        <div class="pdesc">${p.desc}</div>
        <div class="ptags">${p.tags.slice(0,3).map(t=>`<span class="chip role-${p.role}">${TAG_LABELS[t]||t}</span>`).join("")}</div>
      </article>`;
    }).join("");
  }

  function getSynergies(perk){
    const pool = perk.role === "survivor" ? SURVIVOR_PERKS : KILLER_PERKS;
    const curated = (CURATED_COMBOS[perk.id]||[]).map(c=>({perk:byId(c.with), why:c.why, curated:true})).filter(x=>x.perk);
    const curatedIds = new Set(curated.map(c=>c.perk.id));

    const scored = pool
      .filter(o=>o.id!==perk.id && !curatedIds.has(o.id))
      .map(o=>{
        const shared = o.tags.filter(t=>perk.tags.includes(t));
        return {perk:o, shared, score:shared.length};
      })
      .filter(x=>x.score>0)
      .sort((a,b)=>b.score-a.score || a.perk.name.localeCompare(b.perk.name))
      .slice(0, Math.max(0, 6-curated.length))
      .map(x=>({perk:x.perk, why:`Thèmes en commun : ${x.shared.map(t=>TAG_LABELS[t]||t).join(", ")}.`, curated:false}));

    return [...curated, ...scored].slice(0,6);
  }

  function renderDetail(perkId){
    const p = byId(perkId);
    if(!p){
      $detail.innerHTML = `<h2>Détail de la perk</h2><p class="placeholder-note">Cliquez sur une perk dans la liste pour voir sa description complète et les compétences qui se marient le mieux avec elle.</p>`;
      return;
    }
    const syn = getSynergies(p);
    $detail.innerHTML = `
      <div class="dname">${p.name}</div>
      <div class="dchar">${p.character} · ${p.role==="survivor"?"Survivant":"Tueur"}</div>
      <div class="ddesc">${p.desc}</div>
      <div class="ptags">${p.tags.map(t=>`<span class="chip role-${p.role}">${TAG_LABELS[t]||t}</span>`).join("")}</div>
      <div class="synlabel">Se marie bien avec</div>
      ${syn.length ? syn.map(s=>`
        <div class="synitem" data-goto="${s.perk.id}">
          <div class="sn">${s.perk.name}${s.curated?' ★':''}</div>
          <div class="sr">${s.why}</div>
        </div>`).join("") : `<p class="placeholder-note">Pas de synergie thématique répertoriée pour l'instant.</p>`}
    `;
  }

  function renderSlots(){
    const slots = state.build[state.role];
    $slots.innerHTML = slots.map((id,i)=>{
      if(!id) return `<div class="slot empty-slot"><span class="num">${i+1}</span><span class="sname">Emplacement vide</span></div>`;
      const p = byId(id);
      return `<div class="slot filled role-${p.role}"><span class="num">${i+1}</span><span class="sname">${p.name}</span><button type="button" class="rm" data-rm="${i}">✕</button></div>`;
    }).join("");
  }

  function toggleInBuild(perkId){
    const slots = state.build[state.role];
    const idx = slots.indexOf(perkId);
    if(idx>-1){
      slots[idx] = null;
    } else {
      const free = slots.indexOf(null);
      if(free===-1){ flashFull(); return; }
      slots[free] = perkId;
    }
    renderSlots();
    renderGrid();
  }

  function flashFull(){
    $slots.style.outline = "2px solid var(--killer)";
    setTimeout(()=>{ $slots.style.outline = "none"; }, 350);
  }

  function selectPerk(perkId){
    state.selectedPerkId = perkId;
    renderDetail(perkId);
  }

  // ===== Events =====
  document.querySelectorAll(".roletoggle button").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      document.querySelectorAll(".roletoggle button").forEach(b=>b.classList.remove("active"));
      btn.classList.add("active");
      state.role = btn.dataset.role;
      state.activeTags.clear();
      state.selectedPerkId = null;
      renderTagFilters();
      renderGrid();
      renderDetail(null);
      renderSlots();
    });
  });

  $search.addEventListener("input", e=>{
    state.query = e.target.value;
    renderGrid();
  });

  $tagFilters.addEventListener("click", e=>{
    const btn = e.target.closest(".tagfilter");
    if(!btn) return;
    const t = btn.dataset.tag;
    if(state.activeTags.has(t)) state.activeTags.delete(t); else state.activeTags.add(t);
    renderTagFilters();
    renderGrid();
  });

  $grid.addEventListener("click", e=>{
    const addBtn = e.target.closest("[data-add]");
    if(addBtn){
      toggleInBuild(addBtn.dataset.add);
      return;
    }
    const card = e.target.closest(".pcard");
    if(card){
      selectPerk(card.dataset.id);
      window.scrollTo({top:0, behavior:"smooth"});
    }
  });

  $detail.addEventListener("click", e=>{
    const item = e.target.closest("[data-goto]");
    if(item){
      selectPerk(item.dataset.goto);
    }
  });

  $slots.addEventListener("click", e=>{
    const rm = e.target.closest("[data-rm]");
    if(rm){
      state.build[state.role][+rm.dataset.rm] = null;
      renderSlots();
      renderGrid();
    }
  });

  $clear.addEventListener("click", ()=>{
    state.build[state.role] = [null,null,null,null];
    renderSlots();
    renderGrid();
  });

  // ===== Init =====
  renderTagFilters();
  renderGrid();
  renderSlots();
})();
