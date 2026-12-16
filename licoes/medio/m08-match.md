`match` é a forma mais poderosa de tomar decisões em Rust. Ele compara um valor com uma série de **padrões** e executa o código do primeiro que combinar. Junto com enums, é o que torna o código Rust tão seguro: o compilador **confere se você tratou todos os casos**.

> [!ANALOGIA]
> Uma **máquina de separar moedas**: cada moeda desce pela rampa e cai no primeiro buraco em que encaixa. O `match` faz o mesmo com valores e padrões, de cima para baixo.

## O básico

```rust
enum Moeda {
    UmCentavo,
    CincoCentavos,
    DezCentavos,
    UmReal,
}

fn valor_em_centavos(moeda: Moeda) -> u32 {
    match moeda {
        Moeda::UmCentavo => 1,
        Moeda::CincoCentavos => 5,
        Moeda::DezCentavos => 10,
        Moeda::UmReal => {
            println!("Um real!");   // braço com várias linhas: use chaves
            100
        }
    }
}

fn main() {
    println!("{}", valor_em_centavos(Moeda::UmReal));
}
```

Cada **braço** tem um padrão, `=>` e uma expressão. Como `match` é uma expressão, o valor do braço escolhido é o valor do `match` inteiro, e todos os braços precisam ter o **mesmo tipo**.

## Padrões que extraem dados

Quando a variante carrega dados, o padrão pode dar **nome** a eles:

```rust
#[derive(Debug)]
enum Estado { SaoPaulo, Bahia, Amazonas }

enum Moeda {
    UmReal,
    Comemorativa(Estado),   // moeda comemorativa de um estado
}

fn descrever(m: Moeda) -> u32 {
    match m {
        Moeda::UmReal => 100,
        Moeda::Comemorativa(estado) => {     // "estado" recebe o valor de dentro
            println!("Moeda comemorativa de {:?}!", estado);
            100
        }
    }
}

fn main() {
    descrever(Moeda::Comemorativa(Estado::Bahia));
    let _ = (Estado::SaoPaulo, Estado::Amazonas);
}
```

Com `Option`, é o mesmo princípio:

```rust
fn mais_um(x: Option<i32>) -> Option<i32> {
    match x {
        None => None,
        Some(i) => Some(i + 1),
    }
}

fn main() {
    println!("{:?} {:?}", mais_um(Some(5)), mais_um(None));
}
```

## `match` é exaustivo

Se você esquecer um caso, o programa **não compila**:

```rust,erro
fn mais_um(x: Option<i32>) -> Option<i32> {
    match x {
        Some(i) => Some(i + 1),
    }
}

fn main() {}
```

Erro: *non-exhaustive patterns: `None` not covered*. Imagine que amanhã você acrescenta `Moeda::DoisReais`: o compilador aponta **todos** os `match` do projeto que precisam ser atualizados. Isso torna mudanças grandes muito mais seguras.

## O caso "todo o resto": `_` ou uma variável

```rust
fn main() {
    let dado = 9;
    match dado {
        3 => println!("ganhou um chapéu"),
        7 => println!("perdeu o chapéu"),
        outro => println!("andou {outro} casas"),   // pega qualquer valor e dá nome
    }
    match dado {
        3 => println!("chapéu!"),
        _ => (),                                    // ignora: não faz nada
    }
}
```

O braço "pega tudo" precisa vir **por último**: os braços são testados em ordem, e qualquer braço depois dele nunca seria alcançado (o compilador avisa).

## Mais formas de padrão

```rust
fn main() {
    let n = 7;
    let descricao = match n {
        0 => "zero",
        1 | 2 => "um ou dois",          // OU
        3..=9 => "de três a nove",      // intervalo inclusivo
        x if x % 2 == 0 => "par grande", // guarda: condição extra
        _ => "ímpar grande",
    };
    println!("{descricao}");
}
```

Você verá todos os padrões possíveis na lição de padrões do nível Expert.

## `match` e ownership

Atenção a uma armadilha: um padrão que dá nome a um dado **move** esse dado para a variável do padrão.

```rust,erro
fn main() {
    let opt: Option<String> = Some(String::from("Olá"));
    match opt {
        Some(s) => println!("{s}"),   // a String é movida para s
        None => println!("nada"),
    }
    println!("{:?}", opt);            // erro: parte de opt foi movida
}
```

Correção: combine com um **empréstimo** usando `&opt`. Aí `s` vira uma referência (`&String`) e nada é movido:

```rust
fn main() {
    let opt: Option<String> = Some(String::from("Olá"));
    match &opt {
        Some(s) => println!("{s}"),   // s: &String
        None => println!("nada"),
    }
    println!("{:?}", opt);            // ok
}
```

## `if let`: quando só um caso interessa

Escrever um `match` inteiro para tratar só um caso é verboso:

```rust
fn main() {
    let config_max: Option<u8> = Some(3);

    match config_max {
        Some(max) => println!("Máximo: {max}"),
        _ => (),
    }

    // A mesma coisa, mais curta:
    if let Some(max) = config_max {
        println!("Máximo: {max}");
    } else {
        println!("sem máximo");     // o else é opcional
    }
}
```

`if let` troca a verificação de exaustividade por concisão. Use quando os outros casos realmente não importam.

## `let ... else`: pegar o valor ou sair

Um padrão muito comum: "se tiver valor, continue com ele; se não, saia da função". `let ... else` faz isso sem aninhar chaves:

```rust
fn primeira_letra_maiuscula(texto: &str) -> Option<char> {
    let Some(c) = texto.chars().next() else {
        return None;                // o else PRECISA sair: return, break, continue ou panic
    };
    Some(c.to_ascii_uppercase())    // aqui c já é um char "normal"
}

fn main() {
    println!("{:?} {:?}", primeira_letra_maiuscula("rust"), primeira_letra_maiuscula(""));
}
```

> [!DICA]
> Regra prática: muitos casos → `match`. Um caso, ignorando o resto → `if let`. "Preciso do valor para continuar, senão vou embora" → `let ... else`.

> [!RESUMO]
> - `match` testa padrões em ordem; cada braço é uma expressão, todos do mesmo tipo.
> - Padrões podem extrair dados das variantes.
> - O `match` precisa cobrir todos os casos; use `_` ou um nome para "o resto".
> - Padrões com nome movem dados; use `match &valor` para emprestar.
> - `if let` trata um caso; `let ... else` pega o valor ou sai.

=== QUIZ ===

@@ Este programa compila?
```rust
enum Cor { Vermelho, Verde, Azul }

fn nome(c: Cor) -> &'static str {
    match c {
        Cor::Vermelho => "vermelho",
        Cor::Verde => "verde",
    }
}

fn main() { println!("{}", nome(Cor::Azul)); }
```
- [ ] Sim, imprime `azul`
- [ ] Sim, mas entra em pânico
- [x] Não: o `match` não trata `Cor::Azul`
> `match` precisa ser exaustivo. O compilador lista as variantes que faltam.

@@ O que imprime este programa?
```rust
fn main() {
    let x = 4;
    let s = match x {
        1 | 2 => "pequeno",
        3..=5 => "médio",
        _ => "grande",
    };
    println!("{s}");
}
```
- [ ] `pequeno`
- [x] `médio`
- [ ] `grande`
- [ ] Não compila
> 4 está no intervalo inclusivo `3..=5`.

@@ Este programa compila?
```rust
fn main() {
    let v: Option<Vec<i32>> = Some(vec![1, 2]);
    if let Some(lista) = v {
        println!("{}", lista.len());
    }
    println!("{:?}", v);
}
```
- [ ] Sim, imprime `2` e `Some([1, 2])`
- [x] Não: o `if let` move o vetor para `lista`
> Use `if let Some(lista) = &v` para emprestar em vez de mover.

@@ Qual construção usar para "pegar o valor de um `Option` ou sair da função", sem aninhar chaves?
- [ ] `if let`
- [x] `let ... else`
- [ ] `while let`
- [ ] `match` com `_`
> `let Some(x) = opcao else { return ...; };` deixa `x` disponível no resto da função.

@@ O que o padrão `_` faz num `match`?
- [ ] Combina só com zero
- [x] Combina com qualquer valor e não dá nome a ele
- [ ] Gera um erro em tempo de execução
- [ ] Combina com `None`
> `_` é o curinga: aceita qualquer valor e o ignora.

@@ Complete a palavra que adiciona uma condição extra a um braço de `match`: `x ___ x > 10 => ...`
= if
> Isso se chama *match guard* (guarda). O braço só é escolhido se o padrão combinar **e** a condição for verdadeira.
