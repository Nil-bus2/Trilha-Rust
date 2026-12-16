// =====================================================================
// empacotar.js — junta todas as lições e projetos (.md) em js/conteudo.js
//
// Por quê? Quando alguém abre o index.html com dois cliques (endereço
// file:///...), o navegador proíbe o JavaScript de ler outros arquivos
// com fetch(). Mas ele ainda aceita <script src="...">. Então o app,
// se o fetch falhar, carrega este pacote e lê a lição de dentro dele.
//
// Rode sempre que mudar uma lição ou projeto:
//   node ferramentas/empacotar.js .
// =====================================================================
const fs = require("fs");
const path = require("path");

const raiz = path.resolve(process.argv[2] || ".");
const pastaLicoes = path.join(raiz, "licoes");
const conteudo = {};

function varrer(pasta) {
  for (const nome of fs.readdirSync(pasta).sort()) {
    const completo = path.join(pasta, nome);
    if (fs.statSync(completo).isDirectory()) varrer(completo);
    else if (nome.endsWith(".md")) {
      // chave igual ao campo "arquivo" do curso.js, sempre com "/"
      const chave = path.relative(pastaLicoes, completo).split(path.sep).join("/");
      conteudo[chave] = fs.readFileSync(completo, "utf8");
    }
  }
}
varrer(pastaLicoes);

const saida = "// Arquivo gerado por ferramentas/empacotar.js. Não edite à mão.\n" +
  "window.CONTEUDO_TRILHA = " + JSON.stringify(conteudo) + ";\n";
fs.writeFileSync(path.join(raiz, "js", "conteudo.js"), saida);
console.log(`js/conteudo.js: ${Object.keys(conteudo).length} arquivos, ${(saida.length / 1024).toFixed(0)} KB`);
