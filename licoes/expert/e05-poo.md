Rust é uma linguagem orientada a objetos? Depende da definição. Ela tem **objetos** (structs e enums com métodos), **encapsulamento** (privacidade) e **polimorfismo** (traits), mas **não tem herança** de classes. Nesta lição você vê como alcançar os objetivos da POO do jeito Rust, conhece os **trait objects** (`dyn Trait`) e implementa um padrão de projeto de duas formas.

## As três ideias da POO em Rust

| Ideia | Em Rust |
| --- | --- |
| **Objetos**: dados + comportamento | `struct`/`enum` + métodos em `impl` |
| **Encapsulamento**: esconder detalhes | Campos privados por padrão + métodos `pub` |
| **Herança**: reaproveitar código de um "pai" | Não existe. Use métodos padrão em traits e composição |
| **Polimorfismo**: tratar tipos diferentes de forma igual | Generics com restrições de trait, ou trait objects |

### Encapsulamento na prática

```rust
pub struct ColecaoComMedia {
    lista: Vec<i32>,      // privado
    media: f64,           // privado: sempre coerente com a lista
}

impl ColecaoComMedia {
    pub fn new() -> Self { Self { lista: vec![], media: 0.0 } }

    pub fn adicionar(&mut self, valor: i32) {
        self.lista.push(valor);
        self.atualizar_media();
    }

    pub fn remover(&mut self) -> Option<i32> {
        let r = self.lista.pop();
        if r.is_some() { self.atualizar_media(); }
        r
    }

    pub fn media(&self) -> f64 { self.media }

    fn atualizar_media(&mut self) {
        let total: i32 = self.lista.iter().sum();
        self.media = if self.lista.is_empty() { 0.0 } else { total as f64 / self.lista.len() as f64 };
    }
}

fn main() {
    let mut c = ColecaoComMedia::new();
    c.adicionar(4); c.adicionar(8);
    println!("{}", c.media()); // 6
}
```

Ninguém de fora consegue alterar `lista` sem passar por `adicionar`/`remover`, então `media` nunca fica desatualizada. Amanhã você pode trocar o `Vec` por um `HashSet` sem quebrar ninguém.

> [!PORQUE]
> **Por que Rust não tem herança?** Herança costuma compartilhar **mais** do que deveria: a classe filha herda métodos que nem sempre fazem sentido para ela, e mudanças no pai quebram filhos de formas inesperadas. Rust prefere **composição** (structs que contêm outras) e **traits** (contratos de comportamento), que separam "o que um tipo sabe fazer" de "como ele é por dentro".

## Trait objects: `dyn Trait`

Com generics, um `Vec<T>` guarda um único tipo concreto. E se uma tela de interface precisa guardar **botões, caixas de texto e imagens** juntos e mandar todos se desenharem?

```rust
pub trait Desenhar {
    fn desenhar(&self);
}

pub struct Tela {
    pub componentes: Vec<Box<dyn Desenhar>>,   // qualquer tipo que implemente Desenhar
}

impl Tela {
    pub fn renderizar(&self) {
        for c in self.componentes.iter() {
            c.desenhar();
        }
    }
}

pub struct Botao { pub rotulo: String }
impl Desenhar for Botao {
    fn desenhar(&self) { println!("[ {} ]", self.rotulo); }
}

struct CaixaSelecao { opcoes: Vec<String> }
impl Desenhar for CaixaSelecao {
    fn desenhar(&self) { println!("<{}>", self.opcoes.join(" | ")); }
}

fn main() {
    let tela = Tela {
        componentes: vec![
            Box::new(CaixaSelecao { opcoes: vec!["Sim".into(), "Talvez".into(), "Não".into()] }),
            Box::new(Botao { rotulo: String::from("OK") }),
        ],
    };
    tela.renderizar();
}
```

- `dyn Desenhar` significa "algum tipo, decidido na execução, que implementa `Desenhar`".
- Um trait object fica sempre atrás de um ponteiro (`Box<dyn T>`, `&dyn T`, `Rc<dyn T>`), porque tipos diferentes têm tamanhos diferentes.
- Por dentro, o ponteiro é "gordo": guarda o endereço do dado e o endereço de uma **vtable**, a tabela com os métodos daquele tipo.

### Generics x trait objects

| | Generics (`T: Desenhar`) | Trait objects (`dyn Desenhar`) |
| --- | --- | --- |
| Quando o tipo é decidido | Na compilação | Na execução |
| Chamada de método | Direta (*despacho estático*), pode ser otimizada | Pela vtable (*despacho dinâmico*), um pouco mais lenta |
| Uma coleção pode misturar tipos? | Não | Sim |
| Tamanho do executável | Uma cópia do código por tipo | Uma cópia só |

### Compatibilidade com `dyn`

Nem todo trait pode virar `dyn`. Um trait é **compatível com dyn** (*dyn compatible*, antes chamado *object safe*) se, em resumo, seus métodos não devolvem `Self` e não têm parâmetros genéricos. Faz sentido: com `dyn Clone`, o compilador não saberia o tamanho do valor devolvido por `clone()`.

## Padrão de projeto: estados de uma postagem

Um post de blog passa por **rascunho → em revisão → publicado**. O conteúdo só aparece quando publicado. Vamos implementar de dois jeitos.

### Jeito 1: o padrão State clássico, com trait objects

```rust
pub struct Post {
    estado: Option<Box<dyn Estado>>,
    conteudo: String,
}

impl Post {
    pub fn new() -> Post {
        Post { estado: Some(Box::new(Rascunho)), conteudo: String::new() }
    }
    pub fn adicionar_texto(&mut self, t: &str) { self.conteudo.push_str(t); }
    pub fn conteudo(&self) -> &str { self.estado.as_ref().unwrap().conteudo(self) }
    pub fn pedir_revisao(&mut self) {
        if let Some(e) = self.estado.take() { self.estado = Some(e.pedir_revisao()) }
    }
    pub fn aprovar(&mut self) {
        if let Some(e) = self.estado.take() { self.estado = Some(e.aprovar()) }
    }
}

trait Estado {
    fn pedir_revisao(self: Box<Self>) -> Box<dyn Estado>;   // consome o estado atual
    fn aprovar(self: Box<Self>) -> Box<dyn Estado>;
    fn conteudo<'a>(&self, _post: &'a Post) -> &'a str { "" } // padrão: nada visível
}

struct Rascunho;
struct EmRevisao;
struct Publicado;

impl Estado for Rascunho {
    fn pedir_revisao(self: Box<Self>) -> Box<dyn Estado> { Box::new(EmRevisao) }
    fn aprovar(self: Box<Self>) -> Box<dyn Estado> { self }
}
impl Estado for EmRevisao {
    fn pedir_revisao(self: Box<Self>) -> Box<dyn Estado> { self }
    fn aprovar(self: Box<Self>) -> Box<dyn Estado> { Box::new(Publicado) }
}
impl Estado for Publicado {
    fn pedir_revisao(self: Box<Self>) -> Box<dyn Estado> { self }
    fn aprovar(self: Box<Self>) -> Box<dyn Estado> { self }
    fn conteudo<'a>(&self, post: &'a Post) -> &'a str { &post.conteudo }
}

fn main() {
    let mut post = Post::new();
    post.adicionar_texto("Comi uma salada hoje");
    assert_eq!("", post.conteudo());
    post.pedir_revisao();
    assert_eq!("", post.conteudo());
    post.aprovar();
    println!("{}", post.conteudo());
}
```

O `Option` + `take()` existe porque, para trocar o estado, precisamos **tirar** o antigo de dentro do post (tomar a posse) e colocar o novo. `take()` deixa `None` temporariamente no lugar.

### Jeito 2: estados como tipos (o jeito Rust)

Em vez de guardar o estado dentro de um campo, cada estado vira um **tipo diferente**. Transições consomem o valor e devolvem outro tipo:

```rust
pub struct Post { conteudo: String }
pub struct RascunhoPost { conteudo: String }
pub struct PostEmRevisao { conteudo: String }

impl Post {
    pub fn new() -> RascunhoPost { RascunhoPost { conteudo: String::new() } }
    pub fn conteudo(&self) -> &str { &self.conteudo }
}

impl RascunhoPost {
    pub fn adicionar_texto(&mut self, t: &str) { self.conteudo.push_str(t); }
    pub fn pedir_revisao(self) -> PostEmRevisao { PostEmRevisao { conteudo: self.conteudo } }
}

impl PostEmRevisao {
    pub fn aprovar(self) -> Post { Post { conteudo: self.conteudo } }
}

fn main() {
    let mut post = Post::new();
    post.adicionar_texto("Comi uma salada hoje");
    let post = post.pedir_revisao();   // sombreamento: agora é outro tipo
    let post = post.aprovar();
    println!("{}", post.conteudo());
}
```

Agora é **impossível** pedir o conteúdo de um rascunho: o tipo `RascunhoPost` nem tem o método `conteudo`. O erro que no jeito 1 era uma string vazia na execução virou um **erro de compilação**.

> [!DICA]
> Os dois jeitos são válidos. Trait objects são ótimos quando os estados vêm de fora (plugins, configuração) ou quando você precisa guardar estados diferentes juntos. Estados como tipos (o *typestate pattern*) são ótimos quando o fluxo é conhecido: o compilador garante as transições.

> [!RESUMO]
> - Rust tem objetos, encapsulamento e polimorfismo, mas não herança; use traits e composição.
> - `Box<dyn Trait>` guarda valores de tipos diferentes que implementam o mesmo trait.
> - Trait objects usam despacho dinâmico (vtable); generics, estático.
> - Só traits compatíveis com dyn viram `dyn`.
> - O padrão State pode ser feito com trait objects ou, de forma mais segura, com tipos diferentes para cada estado.

=== QUIZ ===

@@ Como guardar botões e caixas de texto, de tipos diferentes, no mesmo vetor?
- [ ] `Vec<T>` com `T: Desenhar`
- [x] `Vec<Box<dyn Desenhar>>`
- [ ] `Vec<Desenhar>`
- [ ] Não é possível
> Um `Vec<T>` genérico guarda um único tipo concreto. Trait objects permitem misturar.

@@ Por que `Vec<dyn Desenhar>` (sem `Box`) não compila?
- [ ] Porque `dyn` só funciona em funções
- [x] Porque tipos diferentes têm tamanhos diferentes; trait objects precisam ficar atrás de um ponteiro
- [ ] Porque falta `#[derive]`
- [ ] Porque `Vec` não aceita traits
> `Box<dyn T>`, `&dyn T` ou `Rc<dyn T>` têm tamanho fixo.

@@ Qual é a principal diferença de desempenho entre generics e trait objects?
- [x] Generics usam despacho estático (chamada direta); trait objects usam despacho dinâmico (pela vtable)
- [ ] Trait objects são sempre mais rápidos
- [ ] Não existe diferença
- [ ] Generics usam a vtable
> O custo do despacho dinâmico é pequeno, mas impede algumas otimizações, como a expansão da função no local da chamada.

@@ Rust tem herança de classes?
- [ ] Sim, com `extends`
- [ ] Sim, com `impl Pai for Filho`
- [x] Não; reaproveitamento é feito com métodos padrão em traits e composição
> Traits com métodos padrão e structs que contêm outras structs cobrem os usos legítimos da herança.

@@ No jeito "estados como tipos", o que acontece ao tentar chamar `conteudo()` num `RascunhoPost`?
- [ ] Devolve texto vazio
- [ ] Entra em pânico
- [x] Erro de compilação: o tipo não tem esse método
> Estados inválidos se tornam impossíveis de representar.

@@ O trait `Clone` pode ser usado como `dyn Clone`?
- [ ] Sim
- [x] Não: `clone` devolve `Self`, cujo tamanho seria desconhecido para um trait object
> Só traits compatíveis com dyn podem ser usados como trait objects.
