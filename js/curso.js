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
    ],
    projetos: [
      { id: "pb01", titulo: "Cartão de visitas no terminal", arquivo: "basico/projetos/pb01.md", usa: "b01, b02" },
      { id: "pb02", titulo: "Conversor de temperaturas", arquivo: "basico/projetos/pb02.md", usa: "b04, b05, b07" },
      { id: "pb03", titulo: "Divisor de conta com gorjeta", arquivo: "basico/projetos/pb03.md", usa: "b03, b05, b07" },
      { id: "pb04", titulo: "Tabuada interativa", arquivo: "basico/projetos/pb04.md", usa: "b03, b08" },
      { id: "pb05", titulo: "Par ou ímpar contra o computador", arquivo: "basico/projetos/pb05.md", usa: "b03, b05, b08" },
      { id: "pb06", titulo: "Boletim com média, maior e menor nota", arquivo: "basico/projetos/pb06.md", usa: "b06, b07, b08" },
      { id: "pb07", titulo: "FizzBuzz turbinado com match", arquivo: "basico/projetos/pb07.md", usa: "b06, b08" },
      { id: "pb08", titulo: "Fibonacci e números primos", arquivo: "basico/projetos/pb08.md", usa: "b05, b07, b08" },
      { id: "pb09", titulo: "Caixa eletrônico com menu", arquivo: "basico/projetos/pb09.md", usa: "b03, b04, b08" },
      { id: "pb10", titulo: "Jogo da forca com arrays", arquivo: "basico/projetos/pb10.md", usa: "b03 a b08" }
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
    ],
    projetos: [
      { id: "pm01", titulo: "Analisador de texto", arquivo: "medio/projetos/pm01.md", usa: "m04, m11, m12" },
      { id: "pm02", titulo: "Agenda de contatos", arquivo: "medio/projetos/pm02.md", usa: "m05, m06, m10" },
      { id: "pm03", titulo: "Inventário de RPG", arquivo: "medio/projetos/pm03.md", usa: "m07, m08, m10" },
      { id: "pm04", titulo: "Banco com erros tipados", arquivo: "medio/projetos/pm04.md", usa: "m06, m07, m13" },
      { id: "pm05", titulo: "Biblioteca: empréstimo de livros", arquivo: "medio/projetos/pm05.md", usa: "m05, m07, m12" },
      { id: "pm06", titulo: "Cifras de César e Vigenère", arquivo: "medio/projetos/pm06.md", usa: "m04, m09, m11" },
      { id: "pm07", titulo: "Boletim escolar organizado em módulos", arquivo: "medio/projetos/pm07.md", usa: "m05, m09, m10" },
      { id: "pm08", titulo: "Lista de compras por categoria", arquivo: "medio/projetos/pm08.md", usa: "m11, m12" },
      { id: "pm09", titulo: "Máquina de vendas com troco", arquivo: "medio/projetos/pm09.md", usa: "m07, m08, m13" },
      { id: "pm10", titulo: "Calculadora RPN com pilha", arquivo: "medio/projetos/pm10.md", usa: "m08, m10, m13" }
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
    ],
    projetos: [
      { id: "pa01", titulo: "Pilha e fila genéricas com testes", arquivo: "avancado/projetos/pa01.md", usa: "a01, a04" },
      { id: "pa02", titulo: "Formas geométricas com traits", arquivo: "avancado/projetos/pa02.md", usa: "a02, a07" },
      { id: "pa03", titulo: "Estatísticas com iteradores e testes", arquivo: "avancado/projetos/pa03.md", usa: "a04, a07" },
      { id: "pa04", titulo: "Analisador de logs sem cópias", arquivo: "avancado/projetos/pa04.md", usa: "a03, a07" },
      { id: "pa05", titulo: "Mini planilha CSV com closures", arquivo: "avancado/projetos/pa05.md", usa: "a05, a06, a07" },
      { id: "pa06", titulo: "Sistema de eventos com callbacks", arquivo: "avancado/projetos/pa06.md", usa: "a06, a09" },
      { id: "pa07", titulo: "Árvore binária de busca com Box", arquivo: "avancado/projetos/pa07.md", usa: "a01, a09" },
      { id: "pa08", titulo: "Rede social com Rc, RefCell e Weak", arquivo: "avancado/projetos/pa08.md", usa: "a10" },
      { id: "pa09", titulo: "Iteradores personalizados de sequências", arquivo: "avancado/projetos/pa09.md", usa: "a01, a07" },
      { id: "pa10", titulo: "Conversor de unidades documentado", arquivo: "avancado/projetos/pa10.md", usa: "a02, a04, a08" }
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
    ],
    projetos: [
      { id: "pe01", titulo: "Downloads simulados com threads e canais", arquivo: "expert/projetos/pe01.md", usa: "e01, e02" },
      { id: "pe02", titulo: "Contador de palavras paralelo", arquivo: "expert/projetos/pe02.md", usa: "e01, e03" },
      { id: "pe03", titulo: "Banco concorrente sem impasses", arquivo: "expert/projetos/pe03.md", usa: "e03" },
      { id: "pe04", titulo: "Buffer circular com unsafe seguro", arquivo: "expert/projetos/pe04.md", usa: "e07" },
      { id: "pe05", titulo: "Chat assíncrono com Tokio", arquivo: "expert/projetos/pe05.md", usa: "e04" },
      { id: "pe06", titulo: "Pedidos com typestate e plugins", arquivo: "expert/projetos/pe06.md", usa: "e05" },
      { id: "pe07", titulo: "Interpretador de comandos com padrões", arquivo: "expert/projetos/pe07.md", usa: "e06" },
      { id: "pe08", titulo: "Vetores e unidades com operadores", arquivo: "expert/projetos/pe08.md", usa: "e08" },
      { id: "pe09", titulo: "Mini DSL de testes com macros", arquivo: "expert/projetos/pe09.md", usa: "e09" },
      { id: "pe10", titulo: "Servidor HTTP com rotas e pool", arquivo: "expert/projetos/pe10.md", usa: "e10" }
    ]
  }
];

// Os 4 projetos finais: aplicações completas que juntam o curso inteiro.
// Ficam fora de CURSO porque não têm lições; são liberados junto com o fim do Expert.
self.FINAIS = {
  id: "finais",
  nome: "Projetos finais",
  emoji: "🏁",
  cor: "#e8590c",
  descricao: "Quatro aplicações de verdade, com várias crates, testes automatizados e o passo a passo completo: uma API com OAuth 2.0, um e-commerce, um pipeline de ETL e um aplicativo em WebAssembly.",
  capitulos: "O curso inteiro",
  licoes: [],
  projetos: [
    { id: "pf01", titulo: "API com autenticação OAuth 2.0", arquivo: "finais/projetos/pf01.md", usa: "axum, JWT, PKCE, Argon2, testes de integração", resumo: "Servidor de autorização e API de tarefas protegida: authorization code + PKCE, client credentials, refresh tokens com rotação e escopos." },
    { id: "pf02", titulo: "E-commerce completo", arquivo: "finais/projetos/pf02.md", usa: "axum, SQLx, SQLite, transações, front-end", resumo: "Catálogo, carrinho, cupom, frete, checkout com transação e controle de estoque à prova de compras simultâneas, mais a página da loja." },
    { id: "pf03", titulo: "Pipeline de ETL completo", arquivo: "finais/projetos/pf03.md", usa: "csv, serde, rayon, rusqlite, clap", resumo: "Extrai CSV e JSON Lines, valida e limpa em paralelo, carrega no SQLite de forma idempotente e incremental, com rejeitados e portão de qualidade." },
    { id: "pf04", titulo: "Aplicativo com WebAssembly", arquivo: "finais/projetos/pf04.md", usa: "wasm-bindgen, wasm-pack, canvas, memória compartilhada", resumo: "O Jogo da Vida calculado em Rust e desenhado no navegador, lendo a memória do WebAssembly sem cópias." }
  ]
};
