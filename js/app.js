// =====================================================================
// app.js — o "cérebro" do aplicativo.
//
// Organização deste arquivo:
//   1. Estado e gravação do progresso (localStorage)
//   2. Gamificação: XP, ranks, sequência de dias, meta diária, conquistas
//   3. Carregamento das lições (.md)
//   4. Telas (início, nível, lição, quiz, revisão, conquistas, ajustes)
//   5. Roteador (troca de tela pelo endereço #/...)
//   6. PWA: service worker e instalação
// =====================================================================
(function () {
  "use strict";

  const $app = document.getElementById("app");
  const CHAVE = "trilha-rust-v1";

  // ===================================================================
  // 1. ESTADO
  // ===================================================================
  // Tudo que o aluno conquista fica num único objeto, salvo no navegador.
  function estadoInicial() {
    return {
      xp: 0,
      licoes: {},          // { b01: { lida: true, melhor: 0.8, concluida: true, tentativas: 2 } }
      projetos: {},        // { pb01: { passos: [0, 1], pagos: [0, 1], concluido: false } }
      acertos: {},         // { "b01:3": true }  -> pergunta já acertada (XP já pago)
      erros: [],           // ["b01:2", ...]     -> caderno de erros para revisão
      respondidas: 0, certas: 0,
      perfeitos: 0, melhorCombo: 0, revisaoCertas: 0, relampagoRecorde: 0,
      sequencia: { atual: 0, melhor: 0, ultimoDia: null },
      diario: { dia: null, xp: 0, metaBatida: false },
      conquistas: {},      // { primeira_licao: "2026-12-16" }
      ajustes: { tema: "auto", livre: false, meta: 50 }
    };
  }

  function carregar() {
    try {
      const s = JSON.parse(localStorage.getItem(CHAVE));
      if (s) {
        const base = estadoInicial();
        return Object.assign(base, s, { ajustes: Object.assign(base.ajustes, s.ajustes || {}) });
      }
    } catch (e) { /* armazenamento indisponível ou corrompido: começa do zero */ }
    return estadoInicial();
  }

  let E = carregar();
  function salvar() {
    try { localStorage.setItem(CHAVE, JSON.stringify(E)); } catch (e) { /* modo privado etc. */ }
  }

  // ===================================================================
  // 2. GAMIFICAÇÃO
  // ===================================================================
  const XP = { PASSO: 5, PROJETO: 50, LIDA: 10, ACERTO: 15, COMBO: 5, CONCLUSAO: 25, PERFEITO: 25, REVISAO: 5, RELAMPAGO: 5 };

  const RANKS = [
    { xp: 0, nome: "Ovo de Ferris", ico: "🥚" },
    { xp: 100, nome: "Caranguejinho", ico: "🦀" },
    { xp: 300, nome: "Aprendiz de Cargo", ico: "📦" },
    { xp: 600, nome: "Domador de Variáveis", ico: "🧮" },
    { xp: 1000, nome: "Guardião do Ownership", ico: "🛡️" },
    { xp: 1600, nome: "Mestre dos Traits", ico: "🧩" },
    { xp: 2400, nome: "Senhor dos Lifetimes", ico: "⏳" },
    { xp: 3500, nome: "Rustacean Destemido", ico: "⚡" },
    { xp: 5000, nome: "Lenda do Borrow Checker", ico: "👑" }
  ];

  function rankAtual(xp = E.xp) {
    let i = 0;
    while (i + 1 < RANKS.length && xp >= RANKS[i + 1].xp) i++;
    const prox = RANKS[i + 1] || null;
    const pct = prox ? (xp - RANKS[i].xp) / (prox.xp - RANKS[i].xp) : 1;
    return { ...RANKS[i], indice: i, prox, pct };
  }

  const CONQUISTAS = [
    { id: "primeira_licao", ico: "👣", nome: "Primeiro passo", desc: "Conclua sua primeira lição." },
    { id: "primeiro_perfeito", ico: "🎯", nome: "Sem erros", desc: "Acerte 100% de um quiz." },
    { id: "perfeito5", ico: "🧠", nome: "Precisão de compilador", desc: "Faça 5 quizzes perfeitos." },
    { id: "combo5", ico: "🔥", nome: "Combo x5", desc: "Acerte 5 perguntas seguidas." },
    { id: "combo10", ico: "🌋", nome: "Imparável", desc: "Acerte 10 perguntas seguidas." },
    { id: "seq3", ico: "📅", nome: "Três dias seguidos", desc: "Estude 3 dias consecutivos." },
    { id: "seq7", ico: "🗓️", nome: "Uma semana de Rust", desc: "Estude 7 dias consecutivos." },
    { id: "seq30", ico: "🏅", nome: "Mês de ferro", desc: "Estude 30 dias consecutivos." },
    { id: "meta", ico: "✅", nome: "Meta batida", desc: "Atinja sua meta diária de XP." },
    { id: "ownership", ico: "🛡️", nome: "Domador do borrow checker", desc: "Conclua as 4 lições de ownership (m01 a m04)." },
    { id: "revisao10", ico: "📓", nome: "Aprender com os erros", desc: "Acerte 10 perguntas na revisão." },
    { id: "relampago", ico: "⚡", nome: "Relâmpago", desc: "Faça 10/10 no desafio relâmpago." },
    { id: "coruja", ico: "🦉", nome: "Coruja", desc: "Estude depois das 22h." },
    { id: "xp1000", ico: "💎", nome: "Mil XP", desc: "Acumule 1.000 XP." },
    { id: "proj1", ico: "🔨", nome: "Mão na massa", desc: "Conclua seu primeiro projeto guiado." },
    { id: "proj10", ico: "🏗️", nome: "Construtor", desc: "Conclua 10 projetos guiados." },
    { id: "proj40", ico: "🏛️", nome: "Arquiteto Rustacean", desc: "Conclua todos os 40 projetos." },
    { id: "nivel_basico", ico: "🥚", nome: "Básico concluído", desc: "Conclua todas as lições do Básico." },
    { id: "nivel_medio", ico: "🦀", nome: "Médio concluído", desc: "Conclua todas as lições do Médio." },
    { id: "nivel_avancado", ico: "⚙️", nome: "Avançado concluído", desc: "Conclua todas as lições do Avançado." },
    { id: "nivel_expert", ico: "🏆", nome: "Expert concluído", desc: "Conclua todas as lições do Expert. Você domina Rust!" },
    { id: "finais", ico: "🎓", nome: "Rustacean profissional", desc: "Conclua os 4 projetos finais: API, e-commerce, ETL e WebAssembly." }
  ];

  function hojeStr(d = new Date()) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  function ontemStr() { const d = new Date(); d.setDate(d.getDate() - 1); return hojeStr(d); }

  // Toda vez que o aluno ganha XP: soma, atualiza a sequência de dias e a meta.
  function ganharXP(qtd, motivo) {
    if (qtd <= 0) return;
    const hoje = hojeStr();
    const s = E.sequencia;
    if (s.ultimoDia !== hoje) {
      s.atual = s.ultimoDia === ontemStr() ? s.atual + 1 : 1;
      s.ultimoDia = hoje;
      s.melhor = Math.max(s.melhor, s.atual);
    }
    if (E.diario.dia !== hoje) E.diario = { dia: hoje, xp: 0, metaBatida: false };
    const rankAntes = rankAtual().indice;
    E.xp += qtd;
    E.diario.xp += qtd;
    toast(`+${qtd} XP${motivo ? " · " + motivo : ""}`, "xp");
    if (!E.diario.metaBatida && E.diario.xp >= E.ajustes.meta) {
      E.diario.metaBatida = true;
      toast("🎉 Meta diária batida!", "ok");
    }
    const r = rankAtual();
    if (r.indice > rankAntes) toast(`${r.ico} Novo rank: ${r.nome}!`, "rank");
    verificarConquistas();
    salvar();
    atualizarTopo();
  }

  function desbloquear(id) {
    if (E.conquistas[id]) return;
    E.conquistas[id] = hojeStr();
    const c = CONQUISTAS.find(c => c.id === id);
    if (c) toast(`${c.ico} Conquista: ${c.nome}`, "conquista");
  }

  function verificarConquistas() {
    const concluidas = Object.values(E.licoes).filter(l => l.concluida).length;
    if (concluidas >= 1) desbloquear("primeira_licao");
    if (E.perfeitos >= 1) desbloquear("primeiro_perfeito");
    if (E.perfeitos >= 5) desbloquear("perfeito5");
    if (E.melhorCombo >= 5) desbloquear("combo5");
    if (E.melhorCombo >= 10) desbloquear("combo10");
    if (E.sequencia.atual >= 3) desbloquear("seq3");
    if (E.sequencia.atual >= 7) desbloquear("seq7");
    if (E.sequencia.atual >= 30) desbloquear("seq30");
    if (E.diario.metaBatida) desbloquear("meta");
    if (["m01", "m02", "m03", "m04"].every(id => E.licoes[id] && E.licoes[id].concluida)) desbloquear("ownership");
    if (E.revisaoCertas >= 10) desbloquear("revisao10");
    if (E.relampagoRecorde >= 10) desbloquear("relampago");
    if (new Date().getHours() >= 22) desbloquear("coruja");
    if (E.xp >= 1000) desbloquear("xp1000");
    CURSO.forEach(n => { if (progressoNivel(n).pct === 1) desbloquear("nivel_" + n.id); });
    const projFeitos = Object.values(E.projetos || {}).filter(p => p.concluido).length;
    if (projFeitos >= 1) desbloquear("proj1");
    if (projFeitos >= 10) desbloquear("proj10");
    if (projFeitos >= 40) desbloquear("proj40");
    if (FINAIS.projetos.every(p => infoProjeto(p.id).concluido)) desbloquear("finais");
  }

  // ---------- progresso ----------
  function infoLicao(id) { return E.licoes[id] || { lida: false, melhor: 0, concluida: false, tentativas: 0 }; }

  function progressoNivel(nivel) {
    const total = nivel.licoes.length;
    const feitas = nivel.licoes.filter(l => infoLicao(l.id).concluida).length;
    return { total, feitas, pct: total ? feitas / total : 0 };
  }

  function infoProjeto(id) {
    E.projetos = E.projetos || {};
    return E.projetos[id] || { passos: [], pagos: [], concluido: false };
  }

  function progressoProjetos(nivel) {
    const total = nivel.projetos.length;
    const feitos = nivel.projetos.filter(p => infoProjeto(p.id).concluido).length;
    return { total, feitos, pct: total ? feitos / total : 0 };
  }

  // Os níveis do curso + a etapa de projetos finais (índice CURSO.length).
  const ETAPAS = CURSO.concat([FINAIS]);
  const TOTAL_PROJETOS = ETAPAS.reduce((s, n) => s + n.projetos.length, 0);

  function acharProjeto(id) {
    for (let n = 0; n < ETAPAS.length; n++) {
      const k = ETAPAS[n].projetos.findIndex(p => p.id === id);
      if (k >= 0) return { nivel: ETAPAS[n], nIdx: n, projeto: ETAPAS[n].projetos[k], pIdx: k };
    }
    return null;
  }

  function nivelLiberado(i) {
    if (E.ajustes.livre || i === 0) return true;
    return progressoNivel(CURSO[i - 1]).pct >= 0.7;
  }

  function acharLicao(id) {
    for (let n = 0; n < CURSO.length; n++) {
      const k = CURSO[n].licoes.findIndex(l => l.id === id);
      if (k >= 0) return { nivel: CURSO[n], nIdx: n, licao: CURSO[n].licoes[k], lIdx: k };
    }
    return null;
  }

  function proximaLicao() {
    for (let n = 0; n < CURSO.length; n++) {
      if (!nivelLiberado(n)) break;
      const l = CURSO[n].licoes.find(l => !infoLicao(l.id).concluida);
      if (l) return l;
    }
    return null;
  }

  function licaoSeguinte(id) {
    const a = acharLicao(id);
    if (!a) return null;
    if (a.lIdx + 1 < a.nivel.licoes.length) return a.nivel.licoes[a.lIdx + 1];
    const prox = CURSO[a.nIdx + 1];
    return prox && nivelLiberado(a.nIdx + 1) ? prox.licoes[0] : null;
  }

  // ===================================================================
  // 3. CARREGAMENTO DAS LIÇÕES
  // ===================================================================
  const cache = {};
  // Pacote com todas as lições (js/conteudo.js), carregado só se o fetch falhar.
  // Isso acontece ao abrir o index.html com dois cliques (file:///...), pois o
  // navegador proíbe fetch() de arquivos locais, mas aceita <script src>.
  let pacote = null;
  function carregarPacote() {
    if (window.CONTEUDO_TRILHA) return Promise.resolve(window.CONTEUDO_TRILHA);
    if (!pacote) {
      pacote = new Promise((ok, falha) => {
        const s = document.createElement("script");
        s.src = "js/conteudo.js";
        s.onload = () => window.CONTEUDO_TRILHA ? ok(window.CONTEUDO_TRILHA) : falha(new Error("pacote vazio"));
        s.onerror = () => { pacote = null; falha(new Error("pacote indisponível")); };
        document.head.appendChild(s);
      });
    }
    return pacote;
  }

  async function lerArquivoLicao(arquivo) {
    if (location.protocol !== "file:") {
      try {
        const resp = await fetch("licoes/" + arquivo);
        if (resp.ok) return await resp.text();
      } catch (e) { /* sem rede: tenta o pacote abaixo */ }
    }
    try {
      const tudo = await carregarPacote();
      if (tudo[arquivo] !== undefined) return tudo[arquivo];
    } catch (e) { /* segue para a mensagem de erro */ }
    throw new Error(location.protocol === "file:"
      ? "Não consegui ler a lição abrindo o arquivo direto do disco. Confira se a pasta js/ (com conteudo.js) foi extraída junto, ou rode um servidor local (veja o README)"
      : "Não foi possível carregar a lição. Lições ainda não abertas precisam de internet na primeira vez");
  }

  async function carregarLicao(licao) {
    if (cache[licao.id]) return cache[licao.id];
    const dados = MD.parseLicao(await lerArquivoLicao(licao.arquivo));
    cache[licao.id] = dados;
    return dados;
  }

  // ===================================================================
  // 4. TELAS
  // ===================================================================
  const h = MD.esc;

  function barra(pct, cor) {
    return `<div class="barra"><div class="barra-fill" style="width:${Math.round(pct * 100)}%;${cor ? "background:" + cor : ""}"></div></div>`;
  }

  function atualizarTopo() {
    const r = rankAtual();
    const el = document.getElementById("topo-status");
    if (!el) return;
    const hoje = hojeStr();
    const ativoHoje = E.sequencia.ultimoDia === hoje;
    const seqValida = ativoHoje || E.sequencia.ultimoDia === ontemStr() ? E.sequencia.atual : 0;
    el.innerHTML =
      `<span class="chip" title="Sequência de dias">${ativoHoje ? "🔥" : "🩶"} ${seqValida}</span>` +
      `<span class="chip" title="XP total">⭐ ${E.xp}</span>` +
      `<span class="chip chip-rank" title="${h(r.nome)}">${r.ico}</span>`;
  }

  // ---------- Início ----------
  function telaInicio() {
    const r = rankAtual();
    const hoje = hojeStr();
    const xpHoje = E.diario.dia === hoje ? E.diario.xp : 0;
    const meta = E.ajustes.meta;
    const pctMeta = Math.min(1, xpHoje / meta);
    const prox = proximaLicao();
    const totalLicoes = CURSO.reduce((s, n) => s + n.licoes.length, 0);
    const concluidas = Object.values(E.licoes).filter(l => l.concluida).length;
    const taxa = E.respondidas ? Math.round(100 * E.certas / E.respondidas) : 0;
    const circ = 2 * Math.PI * 34;

    $app.innerHTML = `
      <section class="hero">
        <div class="hero-rank">
          <div class="rank-ico">${r.ico}</div>
          <div class="rank-info">
            <div class="rank-nome">${h(r.nome)}</div>
            <div class="rank-sub">${E.xp} XP ${r.prox ? `· faltam ${r.prox.xp - E.xp} para <strong>${h(r.prox.nome)}</strong>` : "· rank máximo!"}</div>
            ${barra(r.pct)}
          </div>
        </div>
        <div class="hero-meta" title="Meta diária">
          <svg viewBox="0 0 80 80" class="anel">
            <circle cx="40" cy="40" r="34" class="anel-fundo"/>
            <circle cx="40" cy="40" r="34" class="anel-valor" stroke-dasharray="${circ}" stroke-dashoffset="${circ * (1 - pctMeta)}"/>
          </svg>
          <div class="anel-txt"><strong>${xpHoje}</strong><small>/${meta} XP</small></div>
          <div class="anel-legenda">Meta de hoje</div>
        </div>
      </section>

      ${prox ? `
      <a class="cartao-continuar" href="#/licao/${prox.id}">
        <div><small>Continuar de onde parou</small><div class="continuar-titulo">${h(prox.titulo)}</div></div>
        <span class="seta">▶</span>
      </a>` : `<div class="cartao-continuar fim">🏆 Você concluiu todas as lições liberadas. Que tal o desafio relâmpago?</div>`}

      <div class="stats">
        <div class="stat"><strong>${concluidas}/${totalLicoes}</strong><span>lições concluídas</span></div>
        <div class="stat"><strong>${taxa}%</strong><span>de acertos</span></div>
        <div class="stat"><strong>${E.sequencia.melhor}</strong><span>maior sequência</span></div>
        <div class="stat"><strong>${Object.values(E.projetos || {}).filter(p => p.concluido).length}/${TOTAL_PROJETOS}</strong><span>projetos feitos</span></div>
      </div>

      <h2 class="secao-titulo">Trilha de aprendizado</h2>
      <div class="niveis">
        ${CURSO.map((n, i) => {
          const p = progressoNivel(n);
          const pp = progressoProjetos(n);
          const lib = nivelLiberado(i);
          return `
          <a class="nivel-card ${lib ? "" : "bloqueado"}" href="${lib ? "#/nivel/" + n.id : "#/"}" data-bloqueado="${lib ? "" : "1"}" style="--cor:${n.cor}">
            <div class="nivel-topo"><span class="nivel-emoji">${n.emoji}</span><span class="nivel-cap">${h(n.capitulos)}</span>${lib ? "" : '<span class="cadeado">🔒</span>'}</div>
            <div class="nivel-nome">${h(n.nome)}</div>
            <p>${h(n.descricao)}</p>
            ${barra(p.pct, n.cor)}
            <div class="nivel-rodape">${p.feitas}/${p.total} lições · ${pp.feitos}/${pp.total} projetos ${lib ? "" : "· conclua 70% do nível anterior"}</div>
          </a>`;
        }).join("")}
      </div>
      ${(() => {
        const lib = nivelLiberado(CURSO.length);
        const pp = progressoProjetos(FINAIS);
        return `
      <a class="nivel-card finais-card ${lib ? "" : "bloqueado"}" href="${lib ? "#/nivel/finais" : "#/"}" data-bloqueado="${lib ? "" : "1"}" style="--cor:${FINAIS.cor}">
        <div class="nivel-topo"><span class="nivel-emoji">${FINAIS.emoji}</span><span class="nivel-cap">${h(FINAIS.capitulos)}</span>${lib ? "" : '<span class="cadeado">🔒</span>'}</div>
        <div class="nivel-nome">${h(FINAIS.nome)}</div>
        <p>${h(FINAIS.descricao)}</p>
        ${barra(pp.pct, FINAIS.cor)}
        <div class="nivel-rodape">${pp.feitos}/${pp.total} projetos ${lib ? "" : "· conclua 70% do Expert"}</div>
      </a>`;
      })()}

      <div class="atalhos">
        <a class="atalho" href="#/revisao">📓 Caderno de erros <span class="badge">${E.erros.length}</span></a>
        <a class="atalho" href="#/relampago">⚡ Desafio relâmpago</a>
      </div>`;

    $app.querySelectorAll("[data-bloqueado='1']").forEach(a => a.addEventListener("click", ev => {
      ev.preventDefault();
      toast("🔒 Conclua 70% do nível anterior para liberar (ou ative o modo livre em Ajustes).", "info");
    }));
  }

  // ---------- Nível ----------
  function telaNivel(id) {
    if (id === FINAIS.id) return telaFinais();
    const i = CURSO.findIndex(n => n.id === id);
    if (i < 0) return telaNaoEncontrada();
    const n = CURSO[i];
    if (!nivelLiberado(i)) { location.hash = "#/"; return; }
    const p = progressoNivel(n);
    const prox = n.licoes.find(l => !infoLicao(l.id).concluida);

    $app.innerHTML = `
      <nav class="migalha"><a href="#/">Início</a> › ${h(n.nome)}</nav>
      <header class="nivel-header" style="--cor:${n.cor}">
        <div class="nivel-emoji grande">${n.emoji}</div>
        <div>
          <h1>Nível ${h(n.nome)}</h1>
          <p>${h(n.descricao)} <span class="muted">(${h(n.capitulos)} do livro)</span></p>
          ${barra(p.pct, n.cor)}
          <small>${p.feitas} de ${p.total} lições concluídas</small>
        </div>
      </header>
      <ol class="trilha" style="--cor:${n.cor}">
        ${n.licoes.map((l, k) => {
          const inf = infoLicao(l.id);
          const estado = inf.concluida ? "feita" : inf.lida ? "lida" : (prox && prox.id === l.id ? "atual" : "nova");
          const ico = inf.concluida ? (inf.melhor === 1 ? "⭐" : "✓") : inf.lida ? "📖" : k + 1;
          return `
          <li class="no no-${estado}">
            <a href="#/licao/${l.id}">
              <span class="no-bola">${ico}</span>
              <span class="no-txt">
                <span class="no-titulo">${h(l.titulo)}</span>
                <span class="no-sub">${inf.concluida ? `Melhor resultado: ${Math.round(inf.melhor * 100)}%` : inf.lida ? "Lida · falta o quiz" : estado === "atual" ? "Próxima lição recomendada" : "Não iniciada"}</span>
              </span>
            </a>
          </li>`;
        }).join("")}
      </ol>
      <h2 class="secao-titulo">🔨 Projetos guiados</h2>
      <p class="muted">Dez projetos passo a passo para fixar o conteúdo deste nível. Marque cada passo ao terminar: cada passo vale ${XP.PASSO} XP e o projeto completo, mais ${XP.PROJETO} XP.</p>
      <div class="projetos" style="--cor:${n.cor}">
        ${n.projetos.map((pr, k) => {
          const inf = infoProjeto(pr.id);
          return `
          <a class="projeto-card ${inf.concluido ? "feito" : ""}" href="#/projeto/${pr.id}">
            <span class="projeto-num">${inf.concluido ? "✓" : k + 1}</span>
            <span class="projeto-txt"><strong>${h(pr.titulo)}</strong>
            <small>Pratica: ${h(pr.usa)}${inf.passos.length && !inf.concluido ? ` · ${inf.passos.length} passo(s) feito(s)` : ""}${inf.concluido ? " · concluído" : ""}</small></span>
          </a>`;
        }).join("")}
      </div>`;
  }

  // ---------- Projetos finais ----------
  function telaFinais() {
    if (!nivelLiberado(CURSO.length)) { location.hash = "#/"; return; }
    const f = FINAIS;
    const pp = progressoProjetos(f);
    $app.innerHTML = `
      <nav class="migalha"><a href="#/">Início</a> › ${h(f.nome)}</nav>
      <header class="nivel-header" style="--cor:${f.cor}">
        <div class="nivel-emoji grande">${f.emoji}</div>
        <div>
          <h1>${h(f.nome)}</h1>
          <p>${h(f.descricao)}</p>
          ${barra(pp.pct, f.cor)}
          <small>${pp.feitos} de ${pp.total} projetos concluídos</small>
        </div>
      </header>
      <p class="muted">Cada projeto é uma aplicação completa, em vários arquivos, que você monta do zero com o Cargo. Cada passo vale ${XP.PASSO} XP e cada projeto concluído, mais ${XP.PROJETO} XP. Precisa do Rust instalado no computador.</p>
      <div class="finais-lista" style="--cor:${f.cor}">
        ${f.projetos.map((pr, k) => {
          const inf = infoProjeto(pr.id);
          return `
          <a class="final-card ${inf.concluido ? "feito" : ""}" href="#/projeto/${pr.id}">
            <span class="projeto-num">${inf.concluido ? "✓" : k + 1}</span>
            <span class="projeto-txt"><strong>${h(pr.titulo)}</strong>
              <span class="final-resumo">${h(pr.resumo)}</span>
              <small>${h(pr.usa)}${inf.passos.length && !inf.concluido ? ` · ${inf.passos.length} passo(s) feito(s)` : ""}${inf.concluido ? " · concluído" : ""}</small></span>
          </a>`;
        }).join("")}
      </div>`;
  }

  // ---------- Projeto guiado ----------
  async function telaProjeto(id) {
    const a = acharProjeto(id);
    if (!a) return telaNaoEncontrada();
    if (!nivelLiberado(a.nIdx)) { location.hash = "#/"; return; }
    $app.innerHTML = `<div class="carregando">Carregando projeto…</div>`;
    let dados;
    try { dados = await carregarLicao(a.projeto); }
    catch (e) { $app.innerHTML = `<div class="erro-box">⚠️ ${h(e.message)}.</div>`; return; }

    $app.innerHTML = `
      <nav class="migalha"><a href="#/">Início</a> › <a href="#/nivel/${a.nivel.id}">${h(a.nivel.nome)}</a> › Projeto ${a.pIdx + 1}</nav>
      <article class="licao projeto" style="--cor:${a.nivel.cor}">
        <header class="licao-header">
          <span class="licao-tag">🔨 Projeto ${a.pIdx + 1} de ${a.nivel.projetos.length} · ${a.nivel.emoji} ${h(a.nivel.nome)}</span>
          <h1>${h(a.projeto.titulo)}</h1>
          <div class="muted">${a.nivel === FINAIS ? "Usa: " : "Pratica as lições "}${h(a.projeto.usa)}</div>
        </header>
        <div class="projeto-progresso" id="proj-prog"></div>
        <div class="licao-corpo">${MD.render(dados.conteudo)}</div>
        <footer class="licao-fim" id="proj-fim"></footer>
      </article>`;
    ativarBlocosDeCodigo($app);

    // Cada "## Passo ..." ganha um botão no fim da sua seção.
    const corpo = $app.querySelector(".licao-corpo");
    const filhos = Array.from(corpo.children);
    const botoes = [];
    let atual = null;
    const inserir = (antes) => {
      const b = document.createElement("button");
      b.className = "btn passo-check"; b.dataset.passo = atual;
      if (antes) corpo.insertBefore(b, antes); else corpo.appendChild(b);
      botoes.push(b);
    };
    let contador = 0;
    filhos.forEach(el => {
      if (el.tagName === "H2" || el.tagName === "H3") {
        if (atual !== null) inserir(el);
        atual = /^passo/i.test(el.textContent.trim()) ? contador++ : null;
      }
    });
    if (atual !== null) inserir(null);
    const total = contador;

    function desenhar() {
      const inf = infoProjeto(id);
      botoes.forEach(b => {
        const feito = inf.passos.includes(+b.dataset.passo);
        b.classList.toggle("feito", feito);
        b.textContent = feito ? `✓ Passo ${+b.dataset.passo + 1} concluído (toque para desmarcar)` : `Concluí o passo ${+b.dataset.passo + 1}`;
      });
      const pct = total ? inf.passos.length / total : 0;
      document.getElementById("proj-prog").innerHTML =
        `<span>${inf.passos.length}/${total} passos</span>${barra(pct)}${inf.concluido ? '<span class="ok-txt">✓ Concluído</span>' : ""}`;
      const seguinte = a.nivel.projetos[a.pIdx + 1];
      document.getElementById("proj-fim").innerHTML = inf.concluido
        ? `<div class="quiz-chamada"><div class="quiz-ico">🏆</div><div><strong>Projeto concluído!</strong><p>Tente os desafios extras para ir além.</p></div></div>
           ${seguinte ? `<a class="btn btn-primario" href="#/projeto/${seguinte.id}">Próximo projeto: ${h(seguinte.titulo)} ▶</a>` : `<a class="btn btn-primario" href="#/nivel/${a.nivel.id}">Voltar ao nível</a>`}`
        : `<div class="quiz-chamada"><div class="quiz-ico">🔨</div><div><strong>Marque os ${total} passos para concluir</strong><p>Faltam ${total - inf.passos.length}. Ao concluir você ganha ${XP.PROJETO} XP.</p></div></div>`;
    }

    botoes.forEach(b => b.addEventListener("click", () => {
      const inf = E.projetos[id] = infoProjeto(id);
      const k = +b.dataset.passo;
      if (inf.passos.includes(k)) {
        inf.passos = inf.passos.filter(x => x !== k);
      } else {
        inf.passos.push(k);
        if (!inf.pagos.includes(k)) { inf.pagos.push(k); ganharXP(XP.PASSO, `passo ${k + 1}`); }
        if (!inf.concluido && inf.passos.length === total) {
          inf.concluido = true;
          ganharXP(XP.PROJETO, "projeto concluído");
          toast("🏆 Projeto concluído!", "ok");
        }
      }
      verificarConquistas(); salvar(); desenhar();
    }));
    desenhar();
  }

  // ---------- Lição ----------
  async function telaLicao(id) {
    const a = acharLicao(id);
    if (!a) return telaNaoEncontrada();
    if (!nivelLiberado(a.nIdx)) { location.hash = "#/"; return; }
    $app.innerHTML = `<div class="carregando">Carregando lição…</div>`;
    let dados;
    try { dados = await carregarLicao(a.licao); }
    catch (e) { $app.innerHTML = `<div class="erro-box">⚠️ ${h(e.message)}.</div>`; return; }

    const inf = infoLicao(id);
    const nq = dados.perguntas.length;
    $app.innerHTML = `
      <nav class="migalha"><a href="#/">Início</a> › <a href="#/nivel/${a.nivel.id}">${h(a.nivel.nome)}</a> › Lição ${a.lIdx + 1}</nav>
      <article class="licao" style="--cor:${a.nivel.cor}">
        <header class="licao-header">
          <span class="licao-tag">${a.nivel.emoji} ${h(a.nivel.nome)} · Lição ${a.lIdx + 1} de ${a.nivel.licoes.length}</span>
          <h1>${h(a.licao.titulo)}</h1>
          <a class="link-livro" href="${LIVRO_BASE + a.licao.livro}" target="_blank" rel="noopener">📘 Ler o capítulo correspondente no livro (Brown, em inglês)</a>
        </header>
        <div class="licao-corpo">${MD.render(dados.conteudo)}</div>
        <footer class="licao-fim">
          <div class="quiz-chamada">
            <div class="quiz-ico">🧪</div>
            <div>
              <strong>Hora do quiz: ${nq} perguntas</strong>
              <p>Acerte 70% para concluir a lição. Cada acerto na primeira vez vale ${XP.ACERTO} XP, e acertos seguidos somam bônus de combo.</p>
              ${inf.concluida ? `<p class="ok-txt">✓ Concluída · melhor resultado ${Math.round(inf.melhor * 100)}%</p>` : ""}
            </div>
          </div>
          <button class="btn btn-primario" id="btn-quiz">${inf.lida ? "Fazer o quiz" : `Marcar como lida (+${XP.LIDA} XP) e fazer o quiz`}</button>
        </footer>
      </article>`;

    ativarBlocosDeCodigo($app);
    document.getElementById("btn-quiz").addEventListener("click", () => {
      const info = E.licoes[id] = infoLicao(id);
      if (!info.lida) { info.lida = true; ganharXP(XP.LIDA, "lição lida"); }
      salvar();
      location.hash = "#/quiz/" + id;
    });
  }

  // Botões "Copiar" e "▶ Rodar" dos blocos de código.
  function ativarBlocosDeCodigo(raiz) {
    raiz.querySelectorAll(".code-bloco button").forEach(btn => {
      btn.addEventListener("click", () => {
        const code = btn.closest(".code-bloco").querySelector("code").getAttribute("data-raw");
        if (btn.dataset.acao === "copiar") {
          (navigator.clipboard ? navigator.clipboard.writeText(code) : Promise.reject())
            .then(() => toast("📋 Código copiado", "info"))
            .catch(() => toast("Não foi possível copiar automaticamente", "info"));
        } else {
          const url = "https://play.rust-lang.org/?version=stable&mode=debug&edition=2024&code=" + encodeURIComponent(code);
          window.open(url, "_blank", "noopener");
        }
      });
    });
  }

  // ---------- Motor de quiz (usado por lição, revisão e relâmpago) ----------
  // perguntas: lista de { licaoId, q }   modo: "licao" | "revisao" | "relampago"
  function rodarQuiz({ perguntas, modo, titulo, voltar, aoTerminar }) {
    let idx = 0, certas = 0, combo = 0, xpSessao = 0;
    const resultados = [];

    function desenhar() {
      const { licaoId, q } = perguntas[idx];
      const chaveQ = `${licaoId}:${q.n}`;
      const pct = idx / perguntas.length;
      $app.innerHTML = `
        <div class="quiz">
          <div class="quiz-topo">
            <a href="${voltar}" class="fechar" title="Sair">✕</a>
            ${barra(pct)}
            <span class="combo ${combo >= 2 ? "ativo" : ""}">🔥 x${combo}</span>
          </div>
          <div class="quiz-titulo">${h(titulo)} · pergunta ${idx + 1} de ${perguntas.length}</div>
          <div class="pergunta">
            <div class="enunciado">${MD.inline(q.enunciado)}</div>
            ${q.extra ? `<div class="pergunta-extra">${MD.render(q.extra)}</div>` : ""}
            ${q.tipo === "multipla"
              ? `<div class="opcoes">${q.opcoes.map((o, k) => `<button class="opcao" data-k="${k}"><span class="opcao-letra">${"ABCDEFG"[k]}</span><span>${MD.inline(o)}</span></button>`).join("")}</div>`
              : `<input class="lacuna" id="lacuna" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Digite sua resposta">`}
          </div>
          <div class="feedback" id="feedback" hidden></div>
          <div class="quiz-acoes"><button class="btn btn-primario" id="btn-verificar" disabled>Verificar</button></div>
        </div>`;
      ativarBlocosDeCodigo($app);

      let escolha = null;
      const btnV = document.getElementById("btn-verificar");
      if (q.tipo === "multipla") {
        $app.querySelectorAll(".opcao").forEach(b => b.addEventListener("click", () => {
          if (btnV.dataset.respondido) return;
          $app.querySelectorAll(".opcao").forEach(x => x.classList.remove("sel"));
          b.classList.add("sel"); escolha = +b.dataset.k; btnV.disabled = false;
        }));
      } else {
        const inp = document.getElementById("lacuna");
        inp.focus();
        inp.addEventListener("input", () => { escolha = inp.value; btnV.disabled = !inp.value.trim(); });
        inp.addEventListener("keydown", ev => { if (ev.key === "Enter" && !btnV.disabled) btnV.click(); });
      }

      btnV.addEventListener("click", () => {
        if (btnV.dataset.respondido) { proxima(); return; }
        btnV.dataset.respondido = "1";
        const acertou = q.tipo === "multipla"
          ? escolha === q.correta
          : q.respostas.some(r => MD.normalizar(r) === MD.normalizar(escolha || ""));

        // marca as alternativas
        if (q.tipo === "multipla") {
          $app.querySelectorAll(".opcao").forEach(b => {
            const k = +b.dataset.k;
            if (k === q.correta) b.classList.add("certa");
            else if (k === escolha) b.classList.add("errada");
            b.disabled = true;
          });
        } else {
          const inp = document.getElementById("lacuna");
          inp.disabled = true; inp.classList.add(acertou ? "certa" : "errada");
        }

        // pontuação
        E.respondidas++;
        if (acertou) {
          certas++; combo++; E.certas++;
          E.melhorCombo = Math.max(E.melhorCombo, combo);
          let ganho = 0;
          if (modo === "licao" && !E.acertos[chaveQ]) { ganho = XP.ACERTO + (combo >= 3 ? XP.COMBO : 0); E.acertos[chaveQ] = true; }
          if (modo === "revisao") { ganho = XP.REVISAO; E.revisaoCertas++; E.erros = E.erros.filter(x => x !== chaveQ); E.acertos[chaveQ] = true; }
          if (modo === "relampago") ganho = XP.RELAMPAGO;
          xpSessao += ganho;
          if (ganho) ganharXP(ganho, combo >= 3 ? `combo x${combo}` : "");
        } else {
          combo = 0;
          if (!E.erros.includes(chaveQ)) E.erros.push(chaveQ);
        }
        resultados.push(acertou);
        salvar();

        const fb = document.getElementById("feedback");
        const respostaCerta = q.tipo === "lacuna" && !acertou ? `<p>Resposta esperada: <code>${h(q.respostas[0])}</code></p>` : "";
        fb.className = "feedback " + (acertou ? "fb-certo" : "fb-errado");
        fb.innerHTML = `<div class="fb-titulo">${acertou ? frase(FRASES_CERTO) : frase(FRASES_ERRO)}</div>${respostaCerta}${q.explicacao ? MD.render(q.explicacao) : ""}`;
        fb.hidden = false;
        ativarBlocosDeCodigo(fb);
        btnV.textContent = idx + 1 < perguntas.length ? "Próxima" : "Ver resultado";
        btnV.disabled = false;
        fb.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    }

    function proxima() {
      idx++;
      if (idx < perguntas.length) desenhar();
      else aoTerminar({ certas, total: perguntas.length, xpSessao, resultados });
    }

    desenhar();
  }

  const FRASES_CERTO = ["✅ Correto!", "✅ Mandou bem!", "✅ O compilador aprova!", "✅ Exatamente!", "✅ Isso aí, Rustacean!"];
  const FRASES_ERRO = ["❌ Não foi dessa vez.", "❌ Quase! Leia a explicação.", "❌ O borrow checker discorda…", "❌ Errar faz parte: ela vai para o caderno de erros."];
  function frase(lista) { return lista[Math.floor(Math.random() * lista.length)]; }

  // ---------- Quiz de uma lição ----------
  async function telaQuiz(id) {
    const a = acharLicao(id);
    if (!a) return telaNaoEncontrada();
    if (!nivelLiberado(a.nIdx)) { location.hash = "#/"; return; }
    const dados = await carregarLicao(a.licao);
    if (!dados.perguntas.length) { location.hash = "#/licao/" + id; return; }

    rodarQuiz({
      perguntas: dados.perguntas.map(q => ({ licaoId: id, q })),
      modo: "licao",
      titulo: a.licao.titulo,
      voltar: "#/licao/" + id,
      aoTerminar: ({ certas, total, xpSessao }) => {
        const pct = certas / total;
        const info = E.licoes[id] = infoLicao(id);
        info.tentativas = (info.tentativas || 0) + 1;
        info.lida = true;
        const jaConcluida = info.concluida;
        const jaPerfeita = info.melhor === 1;
        info.melhor = Math.max(info.melhor || 0, pct);
        let bonus = 0;
        if (pct >= 0.7 && !jaConcluida) { info.concluida = true; bonus += XP.CONCLUSAO; }
        if (pct === 1 && !jaPerfeita) { E.perfeitos++; bonus += XP.PERFEITO; }
        salvar();
        if (bonus) ganharXP(bonus, pct === 1 ? "quiz perfeito" : "lição concluída");
        verificarConquistas(); salvar();
        const seguinte = licaoSeguinte(id);
        telaResultado({
          pct, certas, total, xp: xpSessao + bonus,
          msg: pct === 1 ? "Perfeito! Você dominou esta lição." : pct >= 0.7 ? "Lição concluída! Revise as que errou no caderno de erros." : "Ainda não foi. Releia os trechos das perguntas que errou e tente de novo.",
          botoes: [
            seguinte && pct >= 0.7 ? `<a class="btn btn-primario" href="#/licao/${seguinte.id}">Próxima lição ▶</a>` : "",
            `<a class="btn" href="#/quiz/${id}" data-refazer>Refazer quiz</a>`,
            `<a class="btn" href="#/licao/${id}">Voltar à lição</a>`,
            `<a class="btn" href="#/nivel/${a.nivel.id}">Ver o nível</a>`
          ]
        });
      }
    });
  }

  function telaResultado({ pct, certas, total, xp, msg, botoes }) {
    const estrelas = pct === 1 ? 3 : pct >= 0.7 ? 2 : pct >= 0.4 ? 1 : 0;
    $app.innerHTML = `
      <div class="resultado ${pct >= 0.7 ? "sucesso" : ""}">
        ${pct >= 0.7 ? `<div class="confete">${Array.from({ length: 24 }, (_, k) => `<i style="--k:${k}"></i>`).join("")}</div>` : ""}
        <div class="estrelas">${[0, 1, 2].map(k => `<span class="${k < estrelas ? "on" : ""}">★</span>`).join("")}</div>
        <div class="placar">${certas}/${total}</div>
        <div class="placar-pct">${Math.round(pct * 100)}% de acertos</div>
        <div class="xp-ganho">+${xp} XP nesta rodada</div>
        <p>${h(msg)}</p>
        <div class="resultado-botoes">${botoes.filter(Boolean).join("")}</div>
      </div>`;
    // "Refazer" aponta para o mesmo endereço; forçamos a tela a recarregar.
    $app.querySelectorAll("[data-refazer]").forEach(a => a.addEventListener("click", ev => { ev.preventDefault(); rotear(); }));
  }

  // ---------- Caderno de erros ----------
  async function telaRevisao() {
    if (!E.erros.length) {
      $app.innerHTML = `
        <nav class="migalha"><a href="#/">Início</a> › Caderno de erros</nav>
        <div class="vazio"><div class="vazio-ico">📓</div><h1>Caderno de erros vazio</h1>
        <p>Toda pergunta que você errar aparece aqui. Acertá-la na revisão vale ${XP.REVISAO} XP e a remove do caderno.</p>
        <a class="btn btn-primario" href="#/">Voltar ao início</a></div>`;
      return;
    }
    $app.innerHTML = `<div class="carregando">Montando sua revisão…</div>`;
    const lista = [];
    for (const chave of E.erros.slice(0, 15)) {
      const [lid, n] = chave.split(":");
      const a = acharLicao(lid);
      if (!a) continue;
      try {
        const d = await carregarLicao(a.licao);
        const q = d.perguntas[+n];
        if (q) lista.push({ licaoId: lid, q });
      } catch (e) { /* offline: pula */ }
    }
    if (!lista.length) { $app.innerHTML = `<div class="erro-box">Não foi possível carregar as perguntas agora.</div>`; return; }
    rodarQuiz({
      perguntas: embaralhar(lista), modo: "revisao", titulo: "Caderno de erros", voltar: "#/",
      aoTerminar: ({ certas, total, xpSessao }) => {
        verificarConquistas(); salvar();
        telaResultado({
          pct: certas / total, certas, total, xp: xpSessao,
          msg: E.erros.length ? `Ainda restam ${E.erros.length} perguntas no caderno.` : "Caderno zerado! Nenhum erro pendente.",
          botoes: [E.erros.length ? `<a class="btn btn-primario" href="#/revisao" data-refazer>Revisar de novo</a>` : "", `<a class="btn" href="#/">Início</a>`]
        });
      }
    });
  }

  // ---------- Desafio relâmpago: 10 perguntas sorteadas das lições já lidas ----------
  async function telaRelampago() {
    const lidas = [];
    CURSO.forEach(n => n.licoes.forEach(l => { if (infoLicao(l.id).lida) lidas.push(l); }));
    if (lidas.length < 2) {
      $app.innerHTML = `
        <nav class="migalha"><a href="#/">Início</a> › Desafio relâmpago</nav>
        <div class="vazio"><div class="vazio-ico">⚡</div><h1>Leia pelo menos 2 lições</h1>
        <p>O desafio sorteia 10 perguntas das lições que você já leu. Cada acerto vale ${XP.RELAMPAGO} XP.</p>
        <a class="btn btn-primario" href="#/">Voltar ao início</a></div>`;
      return;
    }
    $app.innerHTML = `<div class="carregando">Sorteando perguntas…</div>`;
    const todas = [];
    for (const l of lidas) {
      try { const d = await carregarLicao(l); d.perguntas.forEach(q => todas.push({ licaoId: l.id, q })); } catch (e) { }
    }
    const sel = embaralhar(todas).slice(0, 10);
    rodarQuiz({
      perguntas: sel, modo: "relampago", titulo: "⚡ Desafio relâmpago", voltar: "#/",
      aoTerminar: ({ certas, total, xpSessao }) => {
        const recorde = certas > E.relampagoRecorde;
        E.relampagoRecorde = Math.max(E.relampagoRecorde, total === 10 ? certas : 0);
        verificarConquistas(); salvar();
        telaResultado({
          pct: certas / total, certas, total, xp: xpSessao,
          msg: recorde ? `Novo recorde pessoal: ${certas} acertos!` : `Seu recorde é ${E.relampagoRecorde}/10.`,
          botoes: [`<a class="btn btn-primario" href="#/relampago" data-refazer>Jogar de novo</a>`, `<a class="btn" href="#/">Início</a>`]
        });
      }
    });
  }

  function embaralhar(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  // ---------- Conquistas ----------
  function telaConquistas() {
    const r = rankAtual();
    $app.innerHTML = `
      <nav class="migalha"><a href="#/">Início</a> › Conquistas</nav>
      <h1>Conquistas</h1>
      <p class="muted">${Object.keys(E.conquistas).length} de ${CONQUISTAS.length} desbloqueadas</p>
      <div class="conquistas">
        ${CONQUISTAS.map(c => {
          const d = E.conquistas[c.id];
          return `<div class="conquista ${d ? "on" : ""}"><div class="c-ico">${c.ico}</div><div class="c-nome">${h(c.nome)}</div><div class="c-desc">${h(c.desc)}</div>${d ? `<div class="c-data">${d.split("-").reverse().join("/")}</div>` : ""}</div>`;
        }).join("")}
      </div>
      <h2 class="secao-titulo">Ranks</h2>
      <ol class="ranks">
        ${RANKS.map((k, i) => `<li class="${i <= r.indice ? "on" : ""} ${i === r.indice ? "atual" : ""}"><span>${k.ico}</span> ${h(k.nome)} <small>${k.xp} XP</small></li>`).join("")}
      </ol>`;
  }

  // ---------- Ajustes ----------
  function telaAjustes() {
    const aj = E.ajustes;
    $app.innerHTML = `
      <nav class="migalha"><a href="#/">Início</a> › Ajustes</nav>
      <h1>Ajustes</h1>

      <section class="painel">
        <h2>Aparência</h2>
        <div class="seg" id="seg-tema">
          ${[["auto", "Automático"], ["claro", "Claro"], ["escuro", "Escuro"]].map(([v, t]) => `<button data-v="${v}" class="${aj.tema === v ? "on" : ""}">${t}</button>`).join("")}
        </div>
      </section>

      <section class="painel">
        <h2>Meta diária</h2>
        <div class="seg" id="seg-meta">
          ${[[30, "Leve · 30 XP"], [50, "Regular · 50 XP"], [100, "Intensa · 100 XP"], [200, "Maratona · 200 XP"]].map(([v, t]) => `<button data-v="${v}" class="${aj.meta === v ? "on" : ""}">${t}</button>`).join("")}
        </div>
      </section>

      <section class="painel">
        <h2>Modo livre</h2>
        <label class="toggle"><input type="checkbox" id="chk-livre" ${aj.livre ? "checked" : ""}><span>Liberar todos os níveis sem precisar concluir os anteriores</span></label>
      </section>

      <section class="painel">
        <h2>Uso offline</h2>
        <p>As lições abertas ficam guardadas automaticamente. Para estudar sem internet desde já, baixe todas de uma vez.</p>
        <button class="btn" id="btn-baixar">⬇ Baixar todas as lições</button>
        <span id="baixar-status" class="muted"></span>
        <div id="instalar-box" hidden>
          <p>Instale o app para abrir direto da tela inicial, como um aplicativo.</p>
          <button class="btn btn-primario" id="btn-instalar">📲 Instalar o app</button>
        </div>
        <p class="muted pequeno">No iPhone: abra no Safari, toque em Compartilhar e depois em “Adicionar à Tela de Início”.</p>
      </section>

      <section class="painel">
        <h2>Progresso</h2>
        <p>O progresso fica salvo neste navegador. Para levar a outro aparelho, exporte e importe o arquivo.</p>
        <div class="linha-botoes">
          <button class="btn" id="btn-exportar">Exportar progresso</button>
          <label class="btn">Importar progresso<input type="file" id="inp-importar" accept="application/json" hidden></label>
          <button class="btn btn-perigo" id="btn-zerar">Zerar tudo</button>
        </div>
      </section>

      <section class="painel">
        <h2>Sobre</h2>
        <p>Curso de Rust em português, organizado em 4 níveis e baseado na estrutura do livro
        <a href="${LIVRO_BASE}" target="_blank" rel="noopener">The Rust Programming Language, edição experimental da Brown University</a>.
        Os textos, exemplos e quizzes deste app são próprios e em português; cada lição traz o link para o capítulo original.</p>
      </section>`;

    const seg = (id, campo, conv) => document.querySelectorAll(`#${id} button`).forEach(b => b.addEventListener("click", () => {
      E.ajustes[campo] = conv(b.dataset.v); salvar(); aplicarTema(); telaAjustes();
    }));
    seg("seg-tema", "tema", v => v);
    seg("seg-meta", "meta", v => +v);
    document.getElementById("chk-livre").addEventListener("change", ev => { E.ajustes.livre = ev.target.checked; salvar(); });

    document.getElementById("btn-baixar").addEventListener("click", async () => {
      const st = document.getElementById("baixar-status");
      const todas = ETAPAS.flatMap(n => n.licoes.concat(n.projetos));
      let ok = 0;
      for (const l of todas) {
        try { await carregarLicao(l); ok++; } catch (e) { }
        st.textContent = ` ${ok}/${todas.length}`;
      }
      st.textContent = ok === todas.length ? " ✓ Todas as lições e projetos estão disponíveis offline." : ` ${ok}/${todas.length} baixadas. Tente de novo com internet.`;
    });

    if (eventoInstalar) document.getElementById("instalar-box").hidden = false;
    document.getElementById("btn-instalar").addEventListener("click", async () => {
      if (!eventoInstalar) return;
      eventoInstalar.prompt();
      await eventoInstalar.userChoice;
      eventoInstalar = null;
      document.getElementById("instalar-box").hidden = true;
    });

    document.getElementById("btn-exportar").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(E, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `trilha-rust-progresso-${hojeStr()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
    document.getElementById("inp-importar").addEventListener("change", async ev => {
      const f = ev.target.files[0];
      if (!f) return;
      try {
        const dados = JSON.parse(await f.text());
        if (typeof dados.xp !== "number" || typeof dados.licoes !== "object") throw new Error();
        dados.projetos = dados.projetos || {};
        localStorage.setItem(CHAVE, JSON.stringify(dados));
        E = carregar(); aplicarTema(); atualizarTopo();
        toast("Progresso importado!", "ok");
        telaAjustes();
      } catch (e) { toast("Arquivo inválido.", "info"); }
    });
    document.getElementById("btn-zerar").addEventListener("click", () => {
      if (!confirm("Apagar todo o progresso, XP e conquistas? Isso não pode ser desfeito.")) return;
      E = estadoInicial(); salvar(); aplicarTema(); atualizarTopo(); location.hash = "#/";
    });
  }

  function telaNaoEncontrada() {
    $app.innerHTML = `<div class="vazio"><div class="vazio-ico">🦀❓</div><h1>Página não encontrada</h1><a class="btn btn-primario" href="#/">Voltar ao início</a></div>`;
  }

  // ---------- avisos flutuantes ----------
  function toast(msg, tipo) {
    const box = document.getElementById("toasts");
    const t = document.createElement("div");
    t.className = "toast toast-" + (tipo || "info");
    t.textContent = msg;
    box.appendChild(t);
    setTimeout(() => t.classList.add("sai"), 2600);
    setTimeout(() => t.remove(), 3100);
  }

  function aplicarTema() {
    document.documentElement.dataset.tema = E.ajustes.tema;
  }

  // ===================================================================
  // 5. ROTEADOR
  // ===================================================================
  async function rotear() {
    const partes = (location.hash || "#/").slice(2).split("/");
    const [rota, param] = partes;
    window.scrollTo(0, 0);
    document.querySelectorAll(".nav-inferior a").forEach(a => a.classList.toggle("on", a.dataset.rota === (rota || "inicio")));
    try {
      switch (rota) {
        case "": case undefined: telaInicio(); break;
        case "nivel": telaNivel(param); break;
        case "licao": await telaLicao(param); break;
        case "quiz": await telaQuiz(param); break;
        case "projeto": await telaProjeto(param); break;
        case "revisao": await telaRevisao(); break;
        case "relampago": await telaRelampago(); break;
        case "conquistas": telaConquistas(); break;
        case "ajustes": telaAjustes(); break;
        default: telaNaoEncontrada();
      }
    } catch (e) {
      console.error(e);
      $app.innerHTML = `<div class="erro-box">⚠️ Algo deu errado: ${h(e.message)}</div>`;
    }
  }

  window.addEventListener("hashchange", rotear);

  // ===================================================================
  // 6. PWA
  // ===================================================================
  let eventoInstalar = null;
  window.addEventListener("beforeinstallprompt", ev => { ev.preventDefault(); eventoInstalar = ev; });

  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("./sw.js").then(reg => {
      reg.addEventListener("updatefound", () => {
        const novo = reg.installing;
        novo && novo.addEventListener("statechange", () => {
          if (novo.state === "installed" && navigator.serviceWorker.controller) {
            toast("🔄 Nova versão disponível. Feche e abra o app para atualizar.", "info");
          }
        });
      });
    }).catch(() => { /* sem service worker: o app funciona, só não fica offline */ });
  }

  aplicarTema();
  atualizarTopo();
  rotear();
})();
