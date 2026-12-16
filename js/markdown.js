// =====================================================================
// markdown.js — transforma o texto das lições (.md) em HTML.
//
// Por que escrever um renderizador próprio em vez de usar uma biblioteca?
//  1. O app funciona 100% offline, sem depender de CDN.
//  2. Precisamos de recursos específicos: quizzes, selos "não compila",
//     botão do Rust Playground e destaque de sintaxe Rust.
//
// Este arquivo funciona no navegador e no Node (usado nos testes).
// =====================================================================
(function (global) {
  "use strict";

  // ---------- utilidades ----------
  function esc(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  // ---------- destaque de sintaxe Rust ----------
  const PALAVRAS = new Set(("as async await break const continue crate dyn else enum extern false fn for if impl in let loop " +
    "match mod move mut pub ref return self Self static struct super trait true type unsafe use where while union").split(" "));
  const TIPOS = new Set(("i8 i16 i32 i64 i128 isize u8 u16 u32 u64 u128 usize f32 f64 bool char str String Vec Option Result " +
    "Box Rc Arc RefCell Cell Mutex HashMap HashSet Some None Ok Err").split(" "));

  // Uma única expressão regular encontra cada "pedaço" (token) do código, em ordem.
  const TOKEN = new RegExp([
    "(\\/\\/[^\\n]*)",                       // 1 comentário de linha
    "(\\/\\*[\\s\\S]*?\\*\\/)",              // 2 comentário de bloco
    "(b?\"(?:\\\\[\\s\\S]|[^\"\\\\])*\")",    // 3 string
    "('(?:\\\\.|[^'\\\\])')",                // 4 char
    "('[a-zA-Z_][a-zA-Z0-9_]*)",             // 5 lifetime ('a)
    "(#!?\\[[^\\]]*\\])",                    // 6 atributo #[...]
    "([a-zA-Z_][a-zA-Z0-9_]*!)",             // 7 macro (println!)
    "(\\b\\d[\\d_]*(?:\\.\\d[\\d_]*)?(?:[eE][+-]?\\d+)?(?:_?[iuf](?:8|16|32|64|128|size))?\\b|\\b0x[0-9a-fA-F_]+\\b)", // 8 número
    "([a-zA-Z_][a-zA-Z0-9_]*)"               // 9 identificador
  ].join("|"), "g");

  function realcarRust(code) {
    let out = "", last = 0, m;
    TOKEN.lastIndex = 0;
    while ((m = TOKEN.exec(code)) !== null) {
      out += esc(code.slice(last, m.index));
      const t = m[0];
      let cls = null;
      if (m[1] || m[2]) cls = "com";
      else if (m[3] || m[4]) cls = "str";
      else if (m[5]) cls = "lt";
      else if (m[6]) cls = "attr";
      else if (m[7]) cls = "mac";
      else if (m[8]) cls = "num";
      else if (m[9]) {
        if (PALAVRAS.has(t)) cls = "kw";
        else if (TIPOS.has(t) || /^[A-Z]/.test(t)) cls = "ty";
        else if (code[TOKEN.lastIndex] === "(") cls = "fn";
      }
      out += cls ? `<span class="tk-${cls}">${esc(t)}</span>` : esc(t);
      last = TOKEN.lastIndex;
    }
    return out + esc(code.slice(last));
  }

  function realcarShell(code) {
    return code.split("\n").map(l => {
      const i = l.indexOf("#");
      if (i >= 0) return esc(l.slice(0, i)) + `<span class="tk-com">${esc(l.slice(i))}</span>`;
      return esc(l);
    }).join("\n");
  }

  // ---------- formatação dentro de uma linha ----------
  function inline(txt) {
    // Separa os trechos `código` para não formatar o que está dentro deles.
    const partes = txt.split(/(`[^`]+`)/g);
    return partes.map(p => {
      if (p.startsWith("`") && p.endsWith("`") && p.length > 1) return `<code>${esc(p.slice(1, -1))}</code>`;
      let s = esc(p);
      s = s.replace(/\[([^\]]+)\]\((https?:[^)\s]+|#[^)\s]*)\)/g, (_, t, u) =>
        `<a href="${u}"${u.startsWith("http") ? ' target="_blank" rel="noopener"' : ""}>${t}</a>`);
      s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
      s = s.replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\w)/g, "$1<em>$2</em>");
      return s;
    }).join("");
  }

  // ---------- blocos de código ----------
  const SELOS = {
    erro: ["selo-erro", "❌ Não compila"],
    panic: ["selo-panic", "💥 Compila, mas entra em pânico"],
    ok: ["selo-ok", "✅ Compila e roda"]
  };

  function blocoCodigo(info, code) {
    const [lang, ...flags] = info.split(",").map(s => s.trim());
    const lg = (lang || "").toLowerCase();
    let corpo;
    if (lg === "rust") corpo = realcarRust(code);
    else if (lg === "bash" || lg === "sh" || lg === "toml" || lg === "text") corpo = realcarShell(code);
    else corpo = esc(code);
    const selo = flags.map(f => SELOS[f]).filter(Boolean)
      .map(([c, t]) => `<span class="selo ${c}">${t}</span>`).join("");
    const playground = lg === "rust" && /fn\s+main\s*\(/.test(code) && !flags.includes("sem-play");
    const acoes =
      `<div class="code-acoes">` +
      (lg ? `<span class="code-lang">${esc(lg)}</span>` : "") + selo +
      `<span class="espaco"></span>` +
      `<button class="btn-mini" data-acao="copiar" title="Copiar código">Copiar</button>` +
      (playground ? `<button class="btn-mini" data-acao="playground" title="Abrir no Rust Playground">▶ Rodar</button>` : "") +
      `</div>`;
    return `<div class="code-bloco${flags.includes("erro") ? " code-erro" : ""}">${acoes}` +
      `<pre><code data-raw="${esc(code)}">${corpo}</code></pre></div>`;
  }

  // ---------- caixas de destaque (> [!DICA]) ----------
  const CALLOUTS = {
    DICA: ["💡", "Dica"], ATENCAO: ["⚠️", "Atenção"], ANALOGIA: ["🎈", "Analogia"],
    PORQUE: ["🤔", "Por que é assim?"], RESUMO: ["📌", "Resumo"], DESAFIO: ["🎯", "Desafio"],
    CURIOSIDADE: ["🔎", "Curiosidade"]
  };

  // ---------- renderizador principal ----------
  function render(md) {
    const linhas = md.replace(/\r\n/g, "\n").split("\n");
    let html = "", i = 0;

    while (i < linhas.length) {
      const l = linhas[i];

      if (/^\s*$/.test(l)) { i++; continue; }

      // bloco de código ```
      let mm = l.match(/^(`{3,})(.*)$/);
      if (mm) {
        // A cerca de fechamento precisa ter pelo menos a mesma quantidade de crases.
        const fecha = new RegExp("^`{" + mm[1].length + ",}\\s*$");
        const buf = []; i++;
        while (i < linhas.length && !fecha.test(linhas[i])) buf.push(linhas[i++]);
        i++;
        html += blocoCodigo(mm[2].trim(), buf.join("\n"));
        continue;
      }

      // títulos
      mm = l.match(/^(#{1,4})\s+(.*)$/);
      if (mm) {
        const n = Math.min(mm[1].length + 1, 5);
        const id = mm[2].toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        html += `<h${n} id="${id}">${inline(mm[2])}</h${n}>`;
        i++; continue;
      }

      // HTML cru (diagramas)
      if (/^\s*</.test(l)) {
        const buf = [];
        while (i < linhas.length && !/^\s*$/.test(linhas[i])) buf.push(linhas[i++]);
        html += buf.join("\n");
        continue;
      }

      // citação / caixa de destaque
      if (/^>\s?/.test(l)) {
        const buf = [];
        while (i < linhas.length && /^>\s?/.test(linhas[i])) buf.push(linhas[i++].replace(/^>\s?/, ""));
        const tipo = (buf[0] || "").match(/^\[!([A-Z]+)\]\s*(.*)$/);
        if (tipo && CALLOUTS[tipo[1]]) {
          const [ico, nome] = CALLOUTS[tipo[1]];
          const titulo = tipo[2] || nome;
          html += `<aside class="callout callout-${tipo[1].toLowerCase()}"><div class="callout-titulo">${ico} ${inline(titulo)}</div>${render(buf.slice(1).join("\n"))}</aside>`;
        } else {
          html += `<blockquote>${render(buf.join("\n"))}</blockquote>`;
        }
        continue;
      }

      // tabela
      if (/^\|/.test(l) && i + 1 < linhas.length && /^\|[\s:|-]+\|\s*$/.test(linhas[i + 1])) {
        const celulas = r => r.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map(c => inline(c.trim().replace(/\\\|/g, "|")));
        const cab = celulas(l); i += 2;
        let corpo = "";
        while (i < linhas.length && /^\|/.test(linhas[i])) {
          corpo += "<tr>" + celulas(linhas[i]).map(c => `<td>${c}</td>`).join("") + "</tr>";
          i++;
        }
        html += `<div class="tabela-wrap"><table><thead><tr>${cab.map(c => `<th>${c}</th>`).join("")}</tr></thead><tbody>${corpo}</tbody></table></div>`;
        continue;
      }

      // listas
      if (/^\s*([-*]|\d+\.)\s+/.test(l)) {
        const ordenada = /^\s*\d+\./.test(l);
        const itens = [];
        while (i < linhas.length && (/^\s*([-*]|\d+\.)\s+/.test(linhas[i]) || /^\s{2,}\S/.test(linhas[i]))) {
          if (/^\s*([-*]|\d+\.)\s+/.test(linhas[i]) && !/^\s{4,}/.test(linhas[i])) itens.push(linhas[i].replace(/^\s*([-*]|\d+\.)\s+/, ""));
          else itens[itens.length - 1] += " " + linhas[i].trim();
          i++;
        }
        const tag = ordenada ? "ol" : "ul";
        html += `<${tag}>${itens.map(t => `<li>${inline(t)}</li>`).join("")}</${tag}>`;
        continue;
      }

      // parágrafo
      const buf = [];
      while (i < linhas.length && !/^\s*$/.test(linhas[i]) && !/^(```|#{1,4}\s|>|\||\s*([-*]|\d+\.)\s)/.test(linhas[i])) buf.push(linhas[i++]);
      if (buf.length === 0) { buf.push(linhas[i++]); }
      html += `<p>${inline(buf.join(" "))}</p>`;
    }
    return html;
  }

  // ---------- leitura de uma lição: conteúdo + quiz ----------
  // Formato do quiz (depois da linha "=== QUIZ ==="):
  //   @@ Texto da pergunta
  //   (opcional) bloco ```rust ... ```
  //   - [ ] alternativa errada
  //   - [x] alternativa certa
  //   = resposta1 | resposta2      (pergunta de completar a lacuna)
  //   > explicação mostrada depois de responder
  function parseLicao(texto) {
    const [conteudo, quizTxt = ""] = texto.replace(/\r\n/g, "\n").split(/^=== QUIZ ===\s*$/m);
    const perguntas = [];
    const blocos = quizTxt.split(/^@@\s*/m).slice(1);
    blocos.forEach((b, idx) => {
      const ls = b.split("\n");
      const q = { n: idx, enunciado: ls[0].trim(), extra: "", opcoes: [], correta: -1, respostas: null, explicacao: "" };
      const extra = [], expl = [];
      let emCodigo = false;
      for (let k = 1; k < ls.length; k++) {
        const l = ls[k];
        if (/^```/.test(l)) emCodigo = !emCodigo;
        if (emCodigo || /^```/.test(l)) { extra.push(l); continue; }
        let m;
        if ((m = l.match(/^- \[( |x)\]\s+(.*)$/))) {
          if (m[1] === "x") q.correta = q.opcoes.length;
          q.opcoes.push(m[2]);
        } else if ((m = l.match(/^=\s*(.+)$/))) {
          q.respostas = m[1].split("|").map(s => s.trim()).filter(Boolean);
        } else if ((m = l.match(/^>\s?(.*)$/))) {
          expl.push(m[1]);
        } else if (l.trim()) {
          extra.push(l);
        }
      }
      q.extra = extra.join("\n").trim();
      q.explicacao = expl.join("\n").trim();
      q.tipo = q.respostas ? "lacuna" : "multipla";
      perguntas.push(q);
    });
    return { conteudo: conteudo.trim(), perguntas };
  }

  function normalizar(s) {
    return s.trim().toLowerCase().replace(/\s+/g, " ").replace(/;$/, "");
  }

  global.MD = { render, inline, parseLicao, realcarRust, esc, normalizar };
})(typeof window !== "undefined" ? window : globalThis);
