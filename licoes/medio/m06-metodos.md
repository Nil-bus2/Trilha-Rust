**Métodos** são funções que pertencem a um tipo. Eles moram num bloco `impl` (de *implementation*) e recebem `self`, a própria instância. Com eles, o código fica organizado: tudo o que um retângulo sabe fazer fica junto do retângulo.

## O primeiro método

```rust
#[derive(Debug)]
struct Retangulo {
    largura: u32,
    altura: u32,
}

impl Retangulo {
    fn area(&self) -> u32 {
        self.largura * self.altura
    }
}

fn main() {
    let r = Retangulo { largura: 30, altura: 50 };
    println!("Área: {}", r.area());   // chamada com ponto
}
```

`&self` é um atalho para `self: &Self`, e `Self` é um apelido para o tipo do bloco `impl` (aqui, `Retangulo`). O método `area` pede um **empréstimo de leitura** da instância.

## As três formas de receber `self`

| Assinatura | Significa | Use quando |
| --- | --- | --- |
| `&self` | Empresta para leitura | O método só consulta dados (o caso mais comum) |
| `&mut self` | Empresta para escrita | O método altera a instância |
| `self` | **Toma a posse** da instância | O método transforma a instância em outra coisa ou a consome |

```rust
#[derive(Debug)]
struct Contador { valor: u32 }

impl Contador {
    fn ver(&self) -> u32 { self.valor }           // lê
    fn incrementar(&mut self) { self.valor += 1; } // altera
    fn finalizar(self) -> String {                 // consome
        format!("Contagem final: {}", self.valor)
    }
}

fn main() {
    let mut c = Contador { valor: 0 };
    c.incrementar();
    c.incrementar();
    println!("{}", c.ver());
    let relatorio = c.finalizar();  // c foi movido para dentro do método
    println!("{relatorio}");
    // c.ver();                     // erro: c não existe mais
}
```

As regras de ownership continuam valendo: chamar `c.incrementar()` exige que `c` seja `mut`, e depois de `c.finalizar()` a variável `c` deixou de valer.

> [!PORQUE]
> **Por que não preciso escrever `(&mut c).incrementar()`?** O Rust faz **referência e desreferência automáticas** em chamadas de método. Ele olha a assinatura e acrescenta `&`, `&mut` ou `*` conforme necessário. Por isso `r.area()` funciona tanto se `r` for um `Retangulo` quanto se for um `&Retangulo`.

## Métodos com mais parâmetros

```rust
struct Retangulo { largura: u32, altura: u32 }

impl Retangulo {
    fn cabe_dentro_de(&self, outro: &Retangulo) -> bool {
        self.largura <= outro.largura && self.altura <= outro.altura
    }
}

fn main() {
    let pequeno = Retangulo { largura: 10, altura: 20 };
    let grande = Retangulo { largura: 50, altura: 60 };
    println!("{}", pequeno.cabe_dentro_de(&grande)); // true
    println!("{}", grande.cabe_dentro_de(&pequeno)); // false
}
```

## Funções associadas (sem `self`)

Funções dentro de `impl` que **não** recebem `self` são **funções associadas**. São chamadas com `::` e muito usadas como **construtores**:

```rust
#[derive(Debug)]
struct Retangulo { largura: u32, altura: u32 }

impl Retangulo {
    fn new(largura: u32, altura: u32) -> Self {
        Self { largura, altura }
    }

    fn quadrado(lado: u32) -> Self {
        Self { largura: lado, altura: lado }
    }
}

fn main() {
    let r = Retangulo::new(3, 4);
    let q = Retangulo::quadrado(5);
    println!("{:?} {:?}", r, q);
}
```

`new` não é palavra reservada em Rust; é só a **convenção** para o construtor principal. Você já usou funções associadas: `String::new()` e `String::from(...)`.

## Vários blocos `impl`

Um tipo pode ter vários blocos `impl`. É comum separar por assunto, ou porque cada bloco implementa um trait diferente:

```rust
struct Termometro { celsius: f64 }

impl Termometro {
    fn new(celsius: f64) -> Self { Self { celsius } }
}

impl Termometro {
    fn fahrenheit(&self) -> f64 { self.celsius * 1.8 + 32.0 }
}

fn main() {
    println!("{}", Termometro::new(100.0).fahrenheit()); // 212
}
```

## Métodos e ownership na prática

Um erro comum é chamar um método que precisa de mais permissões do que a variável tem:

```rust,erro
struct Contador { valor: u32 }
impl Contador {
    fn incrementar(&mut self) { self.valor += 1; }
}

fn main() {
    let c = Contador { valor: 0 };   // sem mut: só R e O
    c.incrementar();                 // precisa de W
}
```

Outro: chamar um método que consome (`self`) a partir de um empréstimo:

```rust,erro
struct Pacote { conteudo: String }
impl Pacote {
    fn abrir(self) -> String { self.conteudo }
}

fn espiar(p: &Pacote) -> String {
    p.abrir()      // erro: abrir quer a posse, mas p é só um empréstimo
}

fn main() {
    let p = Pacote { conteudo: String::from("presente") };
    println!("{}", espiar(&p));
}
```

Correção: se só precisa ler, crie um método `fn conteudo(&self) -> &str { &self.conteudo }`.

> [!DICA]
> **Getters**: um método com o mesmo nome de um campo, como `fn largura(&self) -> u32`, é a forma idiomática de expor um campo privado só para leitura. Privacidade é assunto da lição de módulos.

> [!RESUMO]
> - Métodos ficam em `impl Tipo { }` e recebem `self`, `&self` ou `&mut self`.
> - `Self` é apelido para o tipo do bloco `impl`.
> - Funções associadas não recebem `self` e são chamadas com `Tipo::funcao()`; `new` é a convenção para construtor.
> - O Rust adiciona `&`, `&mut` e `*` automaticamente ao chamar métodos, mas as regras de permissão continuam valendo.

=== QUIZ ===

@@ Qual forma de `self` usar num método que só calcula e devolve um valor, sem alterar a instância?
- [x] `&self`
- [ ] `&mut self`
- [ ] `self`
- [ ] Nenhuma
> Um empréstimo de leitura basta. Usar `self` consumiria a instância à toa.

@@ Como se chama uma função associada `novo` do tipo `Jogador`?
- [ ] `Jogador.novo()`
- [x] `Jogador::novo()`
- [ ] `novo(Jogador)`
- [ ] `self.novo()`
> Funções associadas são chamadas com `::` a partir do nome do tipo.

@@ Este programa compila?
```rust
struct Lampada { acesa: bool }
impl Lampada {
    fn alternar(&mut self) { self.acesa = !self.acesa; }
}

fn main() {
    let mut l = Lampada { acesa: false };
    l.alternar();
    l.alternar();
    println!("{}", l.acesa);
}
```
- [x] Sim, imprime `false`
- [ ] Sim, imprime `true`
- [ ] Não: precisaria escrever `(&mut l).alternar()`
> Duas alternâncias voltam ao estado inicial. O Rust cria o `&mut l` automaticamente.

@@ Este programa compila?
```rust
struct Ingresso { codigo: String }
impl Ingresso {
    fn usar(self) -> String { self.codigo }
}

fn main() {
    let i = Ingresso { codigo: String::from("A1") };
    let c = i.usar();
    let d = i.usar();
    println!("{c} {d}");
}
```
- [ ] Sim, imprime `A1 A1`
- [x] Não: `usar` consome `i`, que não pode ser usado de novo
> Métodos que recebem `self` tomam a posse. Faz sentido: um ingresso usado não pode ser usado outra vez.

@@ Complete: dentro de `impl Retangulo`, a palavra ___ é um apelido para `Retangulo`.
= Self
> `Self` (com S maiúsculo) se refere ao tipo do bloco `impl`; `self` (minúsculo) é a instância.

@@ Um tipo pode ter mais de um bloco `impl`?
- [x] Sim, quantos quiser
- [ ] Não, só um
- [ ] Só se estiverem em arquivos diferentes
> Vários blocos são válidos; os métodos de todos eles ficam disponíveis no tipo.
