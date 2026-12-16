// =====================================================================
// curso.js — o "sumário" do curso.
// Lista os 4 níveis e as lições de cada um. Cada lição aponta para um
// arquivo .md em /licoes e para o capítulo correspondente do livro.
// Este arquivo é usado pelo app (janela) e pelo service worker (offline),
// por isso usa "self", que existe nos dois ambientes.
// =====================================================================
self.LIVRO_BASE = "https://rust-book.cs.brown.edu/";

self.CURSO = [
  {
    id: "basico",
    nome: "Básico",
    emoji: "🥚",
    cor: "#2f9e44",
    descricao: "Do zero ao primeiro jogo: Cargo, variáveis, tipos, funções e controle de fluxo.",
    capitulos: "Capítulos 1 a 3",
    licoes: [
      { id: "b01", titulo: "Primeiros passos: instalação, rustc e Cargo", arquivo: "basico/b01-primeiros-passos.md", livro: "ch01-00-getting-started.html" },
      { id: "b02", titulo: "Anatomia de um programa e println!", arquivo: "basico/b02-anatomia.md", livro: "ch01-02-hello-world.html" },
      { id: "b03", titulo: "Projeto: jogo de adivinhação", arquivo: "basico/b03-adivinhacao.md", livro: "ch02-00-guessing-game-tutorial.html" },
      { id: "b04", titulo: "Variáveis, mutabilidade, constantes e sombreamento", arquivo: "basico/b04-variaveis.md", livro: "ch03-01-variables-and-mutability.html" },
      { id: "b05", titulo: "Tipos escalares: inteiros, decimais, bool e char", arquivo: "basico/b05-escalares.md", livro: "ch03-02-data-types.html" },
      { id: "b06", titulo: "Tipos compostos: tuplas e arrays", arquivo: "basico/b06-compostos.md", livro: "ch03-02-data-types.html#compound-types" },
      { id: "b07", titulo: "Funções, expressões e comentários", arquivo: "basico/b07-funcoes.md", livro: "ch03-03-how-functions-work.html" },
      { id: "b08", titulo: "Controle de fluxo: if, loop, while e for", arquivo: "basico/b08-controle.md", livro: "ch03-05-control-flow.html" }
    ]
  },
  {
    id: "medio",
    nome: "Médio",
    emoji: "🦀",
    cor: "#e8590c",
    descricao: "O coração do Rust: ownership, empréstimos, structs, enums, módulos, coleções e erros.",
    capitulos: "Capítulos 4 a 9",
    licoes: [
      { id: "m01", titulo: "O que é ownership: pilha, heap e mover", arquivo: "medio/m01-ownership.md", livro: "ch04-01-what-is-ownership.html" },
      { id: "m02", titulo: "Referências, empréstimos e permissões", arquivo: "medio/m02-referencias.md", livro: "ch04-02-references-and-borrowing.html" },
      { id: "m03", titulo: "Corrigindo erros de ownership", arquivo: "medio/m03-corrigindo.md", livro: "ch04-03-fixing-ownership-errors.html" },
      { id: "m04", titulo: "Slices, String e &str", arquivo: "medio/m04-slices.md", livro: "ch04-04-slices.html" },
      { id: "m05", titulo: "Structs: definição, criação e derive", arquivo: "medio/m05-structs.md", livro: "ch05-01-defining-structs.html" },
      { id: "m06", titulo: "Métodos e funções associadas", arquivo: "medio/m06-metodos.md", livro: "ch05-03-method-syntax.html" },
      { id: "m07", titulo: "Enums e Option", arquivo: "medio/m07-enums.md", livro: "ch06-01-defining-an-enum.html" },
      { id: "m08", titulo: "match, if let e let...else", arquivo: "medio/m08-match.md", livro: "ch06-02-match.html" },
      { id: "m09", titulo: "Pacotes, crates e módulos", arquivo: "medio/m09-modulos.md", livro: "ch07-00-managing-growing-projects-with-packages-crates-and-modules.html" },
      { id: "m10", titulo: "Vetores (Vec)", arquivo: "medio/m10-vetores.md", livro: "ch08-01-vectors.html" },
      { id: "m11", titulo: "Strings e UTF-8", arquivo: "medio/m11-strings.md", livro: "ch08-02-strings.html" },
      { id: "m12", titulo: "HashMap", arquivo: "medio/m12-hashmap.md", livro: "ch08-03-hash-maps.html" },
      { id: "m13", titulo: "Tratamento de erros: panic!, Result e ?", arquivo: "medio/m13-erros.md", livro: "ch09-00-error-handling.html" }
    ]
  },
  {
    id: "avancado",
    nome: "Avançado",
    emoji: "⚙️",
    cor: "#1c7ed6",
    descricao: "Abstrações de profissional: generics, traits, lifetimes, testes, closures, iteradores e smart pointers.",
    capitulos: "Capítulos 10 a 15",
    licoes: [
      { id: "a01", titulo: "Tipos genéricos", arquivo: "avancado/a01-generics.md", livro: "ch10-01-syntax.html" },
      { id: "a02", titulo: "Traits: comportamento compartilhado", arquivo: "avancado/a02-traits.md", livro: "ch10-02-traits.html" },
      { id: "a03", titulo: "Lifetimes", arquivo: "avancado/a03-lifetimes.md", livro: "ch10-03-lifetime-syntax.html" },
      { id: "a04", titulo: "Testes automatizados", arquivo: "avancado/a04-testes.md", livro: "ch11-00-testing.html" },
      { id: "a05", titulo: "Projeto: minigrep, um programa de terminal", arquivo: "avancado/a05-minigrep.md", livro: "ch12-00-an-io-project.html" },
      { id: "a06", titulo: "Closures", arquivo: "avancado/a06-closures.md", livro: "ch13-01-closures.html" },
      { id: "a07", titulo: "Iteradores", arquivo: "avancado/a07-iteradores.md", livro: "ch13-02-iterators.html" },
      { id: "a08", titulo: "Cargo avançado e crates.io", arquivo: "avancado/a08-cargo.md", livro: "ch14-00-more-about-cargo.html" },
      { id: "a09", titulo: "Box, Deref e Drop", arquivo: "avancado/a09-box.md", livro: "ch15-01-box.html" },
      { id: "a10", titulo: "Rc, RefCell e ciclos de referência", arquivo: "avancado/a10-rc-refcell.md", livro: "ch15-04-rc.html" }
    ]
  },
  {
    id: "expert",
    nome: "Expert",
    emoji: "🏆",
    cor: "#9c36b5",
    descricao: "Concorrência sem medo, async, POO, padrões, unsafe, recursos avançados, macros e o servidor web final.",
    capitulos: "Capítulos 16 a 21",
    licoes: [
      { id: "e01", titulo: "Threads", arquivo: "expert/e01-threads.md", livro: "ch16-01-threads.html" },
      { id: "e02", titulo: "Passagem de mensagens com canais", arquivo: "expert/e02-canais.md", livro: "ch16-02-message-passing.html" },
      { id: "e03", titulo: "Estado compartilhado: Mutex, Arc, Send e Sync", arquivo: "expert/e03-mutex.md", livro: "ch16-03-shared-state.html" },
      { id: "e04", titulo: "Programação assíncrona: async, await e futures", arquivo: "expert/e04-async.md", livro: "ch17-00-async-await.html" },
      { id: "e05", titulo: "Orientação a objetos e trait objects", arquivo: "expert/e05-poo.md", livro: "ch18-00-oop.html" },
      { id: "e06", titulo: "Padrões e matching em profundidade", arquivo: "expert/e06-padroes.md", livro: "ch19-00-patterns.html" },
      { id: "e07", titulo: "Unsafe Rust", arquivo: "expert/e07-unsafe.md", livro: "ch20-01-unsafe-rust.html" },
      { id: "e08", titulo: "Traits e tipos avançados", arquivo: "expert/e08-traits-tipos.md", livro: "ch20-02-advanced-traits.html" },
      { id: "e09", titulo: "Funções avançadas e macros", arquivo: "expert/e09-macros.md", livro: "ch20-05-macros.html" },
      { id: "e10", titulo: "Projeto final: servidor web multithread", arquivo: "expert/e10-servidor.md", livro: "ch21-00-final-project-a-web-server.html" }
    ]
  }
];
