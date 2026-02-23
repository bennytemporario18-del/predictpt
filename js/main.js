// ============================
// API helper (Vercel Serverless)
// ============================
async function api(endpoint) {
    const url = `/api/football?endpoint=${encodeURIComponent(endpoint)}`;
    const res = await fetch(url, { cache: "no-store" });
    return await res.json();
  }
  
  // ============================
  // THEME (dark/light) + reveal
  // ============================
  const toggle = document.getElementById("themeToggle");
  
  window.addEventListener("DOMContentLoaded", () => {
    const saved = localStorage.getItem("theme");
    if (saved === "dark") {
      document.body.classList.add("dark");
      if (toggle) toggle.textContent = "☀️";
    } else {
      if (toggle) toggle.textContent = "🌙";
    }
  
    const els = document.querySelectorAll(".reveal");
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) e.target.classList.add("show");
      });
    }, { threshold: 0.12 });
  
    els.forEach(el => io.observe(el));
  });
  
  if (toggle) {
    toggle.addEventListener("click", () => {
      document.body.classList.toggle("dark");
      const isDark = document.body.classList.contains("dark");
      localStorage.setItem("theme", isDark ? "dark" : "light");
      toggle.textContent = isDark ? "☀️" : "🌙";
    });
  }
  
  // ============================
  // Utils
  // ============================
  function yyyyMmDdLocal(d = new Date()) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }
  
  function formatTimeLocal(utcDateStr) {
    if (!utcDateStr) return "—";
    const d = new Date(utcDateStr);
    return d.toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" });
  }
  
  function formatDateLocal(utcDateStr) {
    if (!utcDateStr) return "—";
    const d = new Date(utcDateStr);
    return d.toLocaleDateString("pt-PT");
  }
  
  function safeShort(teamObj) {
    return teamObj?.shortName || teamObj?.name || "—";
  }
  
  // ============================
  // HOMEPAGE: Jogos de Hoje
  // ============================
  async function loadTodayMatches() {
    const grid = document.getElementById("todayMatches");
    const meta = document.getElementById("matchesMeta");
    const pill = document.getElementById("matchesPill");
    if (!grid || !meta) return;
  
    const today = yyyyMmDdLocal(new Date());
    meta.textContent = "A carregar jogos de hoje…";
  
    try {
      const data = await api(`competitions/PL/matches?dateFrom=${today}&dateTo=${today}`);
      const matches = Array.isArray(data?.matches) ? data.matches : [];
      if (pill) pill.style.display = "inline-flex";
  
      if (!matches.length) {
        grid.innerHTML = `<div style="color:var(--muted);padding:8px 0;">Hoje não há jogos da Premier League.</div>`;
        meta.textContent = `Hoje • ${today}`;
        return;
      }
  
      matches.sort((a, b) => (a.utcDate || "").localeCompare(b.utcDate || ""));
      meta.textContent = `Hoje • ${formatDateLocal(matches[0]?.utcDate)} • ${matches.length} jogo(s)`;
  
      grid.innerHTML = matches.map(m => {
        const home = safeShort(m.homeTeam);
        const away = safeShort(m.awayTeam);
        const time = formatTimeLocal(m.utcDate);
        const status = m.status || "—";
  
        const ft = m.score?.fullTime;
        const hs = ft?.home;
        const as = ft?.away;
  
        const score = (hs !== null && hs !== undefined && as !== null && as !== undefined)
          ? `${hs} - ${as}`
          : "—";
  
        const badge = status === "FINISHED" ? "Final"
          : status === "IN_PLAY" ? "Ao vivo"
          : status === "PAUSED" ? "Intervalo"
          : status === "SCHEDULED" ? "Hoje"
          : status;
  
        return `
          <a class="match-card" href="jogo.html?id=${m.id}" style="text-decoration:none;color:inherit;">
            <div class="match-top">
              <div class="match-time">${time}</div>
              <div class="match-badge">${badge}</div>
            </div>
  
            <div class="match-teams">
              <div class="match-team"><span class="tname">${home}</span></div>
              <div class="match-score">${score}</div>
              <div class="match-team"><span class="tname">${away}</span></div>
            </div>
  
            <div class="match-sub">Clica para detalhes do jogo</div>
          </a>
        `;
      }).join("");
  
    } catch (e) {
      console.error(e);
      meta.textContent = "Erro ao carregar jogos.";
      grid.innerHTML = `<div style="color:var(--muted);padding:8px 0;">Não foi possível obter jogos hoje.</div>`;
    }
  }
  
  document.addEventListener("DOMContentLoaded", loadTodayMatches);
  
  // ============================
  // TOP 4 (homepage)
  // ============================
  async function loadTop4() {
    const container = document.getElementById("top4");
    const meta = document.getElementById("topMeta");
    if (!container || !meta) return;
  
    const cached = localStorage.getItem("pl_standings_cache");
    if (cached) {
      try { renderTop4(JSON.parse(cached), container, meta); } catch {}
    }
  
    try {
      const data = await api("competitions/PL/standings");
      const tabela = data?.standings?.[0]?.table;
      if (!Array.isArray(tabela)) return;
  
      const cacheObj = {
        savedAt: new Date().toISOString(),
        season: data?.filters?.season,
        matchday: data?.season?.currentMatchday,
        table: tabela.map(r => ({
          id: r.team.id,
          name: r.team.name,
          shortName: r.team.shortName,
          crest: r.team.crest,
          position: r.position,
          points: r.points
        }))
      };
  
      localStorage.setItem("pl_standings_cache", JSON.stringify(cacheObj));
      renderTop4(cacheObj, container, meta);
    } catch {
      meta.textContent = "Sem ligação à API neste momento.";
    }
  }
  
  function renderTop4(obj, container, meta) {
    const top = (obj.table || []).slice(0, 4);
    meta.textContent = `Época ${obj.season || "—"} • Jornada ${obj.matchday || "—"}`;
  
    container.innerHTML = top.map(t => `
      <a class="mini-team" href="clube.html?id=${t.id}" style="text-decoration:none;color:inherit;">
        <div class="mini-left">
          <img src="${t.crest}" alt="${t.shortName}">
          <div>
            <div class="mini-name">${t.position}. ${t.shortName}</div>
            <div class="mini-sub">${t.points} pts</div>
          </div>
        </div>
      </a>
    `).join("");
  }
  
  document.addEventListener("DOMContentLoaded", loadTop4);
  
  // ============================
  // TOP 20 SCORERS (homepage)
  // ============================
  async function loadTopScorers() {
    const container = document.getElementById("topScorers");
    const meta = document.getElementById("scorersMeta");
    if (!container || !meta) return;
  
    meta.textContent = "A carregar dados reais…";
  
    try {
      const data = await api("competitions/PL/scorers");
      const scorers = data?.scorers;
      if (!Array.isArray(scorers)) throw new Error("Resposta não tem scorers");
  
      const top = scorers.slice(0, 20);
  
      container.innerHTML = top.map((s, i) => {
        const player = s.player?.name ?? "—";
        const team = s.team?.shortName ?? s.team?.name ?? "—";
        const teamId = s.team?.id ?? 0;
        const goals = (s.goals ?? "—");
        const assists = (s.assists === null || s.assists === undefined) ? "—" : s.assists;
        const pen = (s.penalties === null || s.penalties === undefined) ? "—" : s.penalties;
  
        const url = `jogador.html?name=${encodeURIComponent(player)}&teamId=${teamId}&goals=${encodeURIComponent(goals)}&assists=${encodeURIComponent(assists)}&pen=${encodeURIComponent(pen)}&team=${encodeURIComponent(team)}`;
  
        return `
          <a class="scorer-card" href="${url}" style="text-decoration:none;color:inherit;">
            <div class="scorer-top">
              <div>
                <div class="scorer-name">${player}</div>
                <div class="scorer-team">${team}</div>
              </div>
              <div class="rank">#${i + 1}</div>
            </div>
  
            <div class="scorer-stats">
              <span class="badge">⚽ ${goals}</span>
              <span class="badge">🅰️ ${assists}</span>
            </div>
          </a>
        `;
      }).join("");
  
      const season = data?.filters?.season ? `Época ${data.filters.season}` : "Atualizado";
      meta.textContent = `${season} • Top ${top.length}`;
  
    } catch (e) {
      console.error(e);
      meta.textContent = "Erro ao carregar marcadores.";
    }
  }
  
  document.addEventListener("DOMContentLoaded", loadTopScorers);