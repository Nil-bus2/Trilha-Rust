// Valida todas as lições: formato do quiz e renderização.
const fs = require("fs"), path = require("path");
const raiz = path.resolve(process.argv[2] || ".");
global.self = global;
require(path.join(raiz, "js/curso.js"));
require(path.join(raiz, "js/markdown.js"));
let erros = 0, total = 0, perguntas = 0;
const so = process.argv[3];
for (const n of self.CURSO) for (const l of n.licoes) {
  if (so && !l.id.startsWith(so)) continue;
  const arq = path.join(raiz, "licoes", l.arquivo);
  if (!fs.existsSync(arq)) { console.log("FALTA", l.id); continue; }
  total++;
  const d = MD.parseLicao(fs.readFileSync(arq, "utf8"));
  try { MD.render(d.conteudo); } catch (e) { console.log(l.id, "render", e.message); erros++; }
  if (d.perguntas.length < 4) { console.log(l.id, "poucas perguntas", d.perguntas.length); erros++; }
  d.perguntas.forEach(q => {
    perguntas++;
    if (q.tipo === "multipla" && (q.correta < 0 || q.opcoes.length < 2)) { console.log(l.id, "q", q.n, "sem correta/opções", q.enunciado); erros++; }
    if (!q.explicacao) { console.log(l.id, "q", q.n, "sem explicação"); erros++; }
    if (q.extra) MD.render(q.extra);
  });
  const palavras = d.conteudo.split(/\s+/).length;
  console.log(`${l.id}: ${d.perguntas.length} perguntas, ~${palavras} palavras`);
}
console.log(`\n${total} lições, ${perguntas} perguntas, ${erros} erros`);
