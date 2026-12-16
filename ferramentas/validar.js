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
let projs = 0;
for (const n of self.CURSO.concat([self.FINAIS])) for (const pr of n.projetos || []) {
  if (so && !pr.id.startsWith(so)) continue;
  const arq = path.join(raiz, "licoes", pr.arquivo);
  if (!fs.existsSync(arq)) { console.log("FALTA", pr.id); continue; }
  projs++;
  const txt = fs.readFileSync(arq, "utf8");
  const passos = (txt.match(/^## Passo/gm) || []).length;
  try { MD.render(txt); } catch (e) { console.log(pr.id, "render", e.message); erros++; }
  if (passos < 4) { console.log(pr.id, "poucos passos", passos); erros++; }
  if (!/^## Código completo/m.test(txt)) { console.log(pr.id, "sem código completo"); erros++; }
  console.log(`${pr.id}: ${passos} passos, ~${txt.split(/\s+/).length} palavras`);
}
// O pacote js/conteudo.js precisa estar igual aos .md (usado ao abrir via file://).
{
  const arqPacote = path.join(raiz, "js", "conteudo.js");
  const todos = self.CURSO.concat([self.FINAIS]).flatMap(n => n.licoes.concat(n.projetos || []));
  if (!fs.existsSync(arqPacote)) { console.log("FALTA js/conteudo.js: rode node ferramentas/empacotar.js ."); erros++; }
  else {
    const caixa = {}; new Function("window", fs.readFileSync(arqPacote, "utf8"))(caixa);
    const pac = caixa.CONTEUDO_TRILHA || {};
    const velhos = todos.filter(l => pac[l.arquivo] !== fs.readFileSync(path.join(raiz, "licoes", l.arquivo), "utf8"));
    if (velhos.length) { console.log(`js/conteudo.js desatualizado (${velhos.map(l => l.id).join(", ")}): rode node ferramentas/empacotar.js .`); erros++; }
  }
}
console.log(`\n${total} lições, ${perguntas} perguntas, ${projs} projetos, ${erros} erros`);
