Saber as regras é metade do caminho. A outra metade é **consertar** o código quando o compilador recusa. Nesta lição você vê os erros de ownership mais comuns, entende **por que** cada um é perigoso (ou quando ele é só excesso de cautela do compilador) e aprende a correção certa para cada caso.

> [!DICA]
> Diante de um erro de ownership, faça duas perguntas: **1)** O programa seria realmente perigoso se compilasse? **2)** Qual é a intenção do código? A correção certa depende da intenção, não de "fazer o erro sumir".

## Caso 1: devolver referência para algo local

```rust,erro
fn saudacao(nome: &str) -> &String {
    let texto = format!("Olá, {nome}!");
    &texto
}

fn main() {
    println!("{}", saudacao("Ana"));
}
```

**Perigo real:** `texto` é liberada quando a função termina. A referência apontaria para memória já devolvida.

**Correções, conforme a intenção:**

| Opção | Código | Quando usar |
| --- | --- | --- |
| Devolver a posse | `fn saudacao(nome: &str) -> String { format!("Olá, {nome}!") }` | Quase sempre: é a solução mais simples |
| Receber um lugar para escrever | `fn saudacao(nome: &str, saida: &mut String)` | Quando quem chama quer reaproveitar a mesma memória |

## Caso 2: alterar através de uma referência só de leitura

```rust,erro
fn deixar_maiusculo(texto: &String) {
    texto.make_ascii_uppercase();
}

fn main() {
    let s = String::from("rust");
    deixar_maiusculo(&s);
}
```

**Perigo real?** O chamador emprestou para leitura e não espera que o texto mude. A intenção define a correção:

```rust
// Intenção A: alterar o original. Peça um empréstimo mutável.
fn deixar_maiusculo(texto: &mut String) {
    texto.make_ascii_uppercase();
}

// Intenção B: não mexer no original. Devolva um valor novo.
fn em_maiusculo(texto: &str) -> String {
    texto.to_uppercase()
}

fn main() {
    let mut s = String::from("rust");
    deixar_maiusculo(&mut s);
    println!("{s} {}", em_maiusculo("ok"));
}
```

> [!ATENCAO]
> Evite funções que **surpreendem** quem chama. Uma função chamada `contar_palavras` não deveria alterar o texto. Se a assinatura pede `&mut`, todo mundo sabe que pode haver alteração.

## Caso 3: tirar algo de dentro de um empréstimo

```rust,erro
fn main() {
    let nomes = vec![String::from("Ana"), String::from("Bia")];
    let r = &nomes;
    let primeiro: String = r[0];
    println!("{primeiro}");
}
```

**Perigo real:** se a `String` saísse de dentro do vetor, haveria dois donos do mesmo texto (o vetor e `primeiro`), e ela seria liberada duas vezes.

**Correções:**

```rust
fn main() {
    let mut nomes = vec![String::from("Ana"), String::from("Bia")];

    let a: &String = &nomes[0];            // 1. só precisa ler: empreste
    let b: String = nomes[0].clone();      // 2. precisa de uma cópia própria: clone
    println!("{a} {b}");

    let c: String = nomes.remove(0);       // 3. quer tirar do vetor de verdade: remove
    println!("{c} {:?}", nomes);
}
```

Com tipos `Copy`, como `i32`, a leitura `let x = r[0];` funciona, porque copia em vez de mover.

## Caso 4: emprestar duas partes de uma estrutura

Às vezes o compilador é **mais cauteloso do que precisa**. Com campos de uma tupla ou struct, ele entende que são partes separadas:

```rust
fn main() {
    let mut par = (String::from("a"), String::from("b"));
    let primeiro = &mut par.0;
    let segundo = &par.1;       // ok: o compilador sabe que .0 e .1 são separados
    primeiro.push('!');
    println!("{primeiro} {segundo}");
}
```

Mas com **índices** de um vetor, ele não consegue provar que `v[0]` e `v[1]` são posições diferentes:

```rust,erro
fn main() {
    let mut v = vec![1, 2, 3];
    let a = &mut v[0];
    let b = &v[1];       // erro: o compilador vê dois empréstimos de "v"
    *a += *b;
}
```

Aqui o código seria seguro, mas o compilador não consegue ter certeza. Use ferramentas da biblioteca que fazem a divisão com segurança:

```rust
fn main() {
    let mut v = vec![1, 2, 3];
    let (esquerda, direita) = v.split_at_mut(1); // [1] e [2, 3], fatias separadas
    esquerda[0] += direita[0];
    println!("{:?}", v); // [3, 2, 3]
}
```

## Caso 5: alterar a coleção enquanto percorre

```rust,erro
fn main() {
    let mut v = vec![1, 2, 3];
    for x in &v {
        if *x == 2 {
            v.push(20);   // erro: v está emprestado pelo for
        }
    }
}
```

**Perigo real:** o `push` pode realocar o vetor e o `for` continuaria lendo memória antiga. Correção: primeiro **decida**, depois **altere**:

```rust
fn main() {
    let mut v = vec![1, 2, 3];
    let tem_dois = v.iter().any(|x| *x == 2); // a leitura termina aqui
    if tem_dois {
        v.push(20);
    }
    println!("{:?}", v);
}
```

Para alterar **cada item** no lugar, percorra com `&mut`:

```rust
fn main() {
    let mut v = vec![1, 2, 3];
    for x in &mut v {
        *x *= 10;
    }
    println!("{:?}", v); // [10, 20, 30]
}
```

## Caso 6: o falso alarme do `clone` desnecessário

Iniciantes tendem a colocar `.clone()` em tudo para calar o compilador. Funciona, mas custa memória e tempo. Antes de clonar, pergunte: "eu preciso de uma **cópia própria**, ou só preciso **olhar**?" Se só precisa olhar, empreste.

| Sintoma | Primeira correção a tentar |
| --- | --- |
| *borrow of moved value* | Passe `&valor` em vez de `valor` |
| *cannot borrow as mutable because it is also borrowed as immutable* | Termine de usar a leitura antes de alterar |
| *cannot move out of index / of a shared reference* | Empreste (`&v[i]`), clone, ou use `remove`/`take` |
| *returns a reference to data owned by the current function* | Devolva o valor com posse (`String`, `Vec`) |
| *cannot borrow as mutable more than once* | Divida com `split_at_mut`, ou reorganize para um empréstimo por vez |

> [!RESUMO]
> - Pergunte primeiro se o código seria perigoso e qual é a intenção.
> - Devolva posse em vez de referências para valores locais.
> - Peça `&mut` quando precisar alterar; devolva um valor novo quando não puder alterar.
> - Para tirar algo de dentro de um empréstimo: empreste, clone ou remova.
> - Decida primeiro, altere depois.

=== QUIZ ===

@@ Qual é a correção mais idiomática para esta função?
```rust
fn juntar(a: &str, b: &str) -> &String {
    let s = format!("{a}{b}");
    &s
}
```
- [ ] Trocar `&s` por `s.clone()` mantendo o retorno `&String`
- [x] Mudar o retorno para `String` e devolver `s`
- [ ] Declarar `s` como `mut`
- [ ] Usar `&mut s`
> `s` é local e será liberada. Devolver a própria `String` transfere a posse para quem chamou.

@@ Este programa compila?
```rust
fn main() {
    let mut v = vec![10, 20];
    let x = v[0];
    v.push(30);
    println!("{x} {:?}", v);
}
```
- [x] Sim, imprime `10 [10, 20, 30]`
- [ ] Não: `x` empresta `v`
- [ ] Não: não se pode mover para fora de um vetor
> `v[0]` é um `i32`, que é `Copy`. `x` é uma cópia, não um empréstimo, então `v` pode ser alterado.

@@ Este programa compila?
```rust
fn main() {
    let v = vec![String::from("x")];
    let s = v[0];
    println!("{s}");
}
```
- [ ] Sim, imprime `x`
- [x] Não: não é possível mover uma `String` para fora de um índice
> Use `&v[0]` para emprestar, `v[0].clone()` para copiar, ou `v.into_iter().next()` / `remove(0)` para tirar de vez.

@@ Qual método divide um vetor em duas fatias mutáveis independentes?
= split_at_mut | split_at_mut()
> `split_at_mut(i)` devolve `(&mut v[..i], &mut v[i..])`. A biblioteca garante que as fatias não se sobrepõem.

@@ Por que o Rust recusa alterar um vetor dentro de um `for x in &v`?
- [ ] Porque `for` só funciona com arrays
- [x] Porque uma alteração como `push` pode realocar o vetor enquanto o laço ainda lê a memória antiga
- [ ] Porque vetores são imutáveis
- [ ] Por nenhum motivo real; é só uma limitação
> O `for` mantém um empréstimo de leitura durante todo o laço. Uma realocação deixaria esse empréstimo apontando para memória liberada.

@@ Este programa compila?
```rust
fn main() {
    let mut t = (String::from("a"), 5);
    let s = &mut t.0;
    let n = &t.1;
    s.push('b');
    println!("{s} {n}");
}
```
- [x] Sim: campos diferentes de uma tupla podem ser emprestados separadamente
- [ ] Não: `t` já está emprestada como mutável
> O compilador acompanha empréstimos por campo em tuplas e structs. Com índices de vetor, ele não consegue fazer isso.
