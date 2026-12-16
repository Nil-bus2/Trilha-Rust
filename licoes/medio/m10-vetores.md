Um **vetor** (`Vec<T>`) é uma lista que **cresce e diminui** durante a execução, guardando valores do mesmo tipo lado a lado no heap. É a coleção mais usada em Rust.

> [!ANALOGIA]
> Um array é uma caixa de ovos com lugares fixos. Um `Vec` é um **trem**: dá para engatar vagões no fim (`push`), soltar o último (`pop`) e, quando os trilhos da estação ficam pequenos, o trem inteiro se muda para uma estação maior.

## Criando

```rust
fn main() {
    let v1: Vec<i32> = Vec::new();   // vazio: o tipo precisa ser informado
    let v2 = vec![1, 2, 3];          // macro vec!: tipo deduzido (Vec<i32>)
    let v3 = vec![0; 5];             // [0, 0, 0, 0, 0]
    let mut v4 = Vec::with_capacity(100); // já reserva espaço para 100 itens
    v4.push(1u8);
    println!("{:?} {:?} {:?} {:?}", v1, v2, v3, v4);
}
```

## Adicionando e removendo

```rust
fn main() {
    let mut v = Vec::new();
    v.push(5);              // [5]
    v.push(6);              // [5, 6]
    v.push(7);              // [5, 6, 7]
    v.insert(0, 4);         // [4, 5, 6, 7]: insere na posição 0
    let ultimo = v.pop();   // Some(7); v = [4, 5, 6]
    let tirado = v.remove(1); // 5; v = [4, 6]
    println!("{:?} {:?} {}", v, ultimo, tirado);
    v.clear();              // []
    println!("vazio? {}", v.is_empty());
}
```

| Método | O que faz | Custo |
| --- | --- | --- |
| `push(x)` / `pop()` | Põe / tira no **fim** | Rápido |
| `insert(i, x)` / `remove(i)` | Põe / tira na posição `i`, deslocando os outros | Lento em vetores grandes |
| `swap_remove(i)` | Tira da posição `i` trocando pelo último | Rápido (mas muda a ordem) |
| `len()` / `is_empty()` | Tamanho / está vazio? | Rápido |
| `contains(&x)` | Procura o valor | Percorre o vetor |
| `sort()` / `dedup()` | Ordena / remove repetidos seguidos | — |

## Lendo elementos: `[]` ou `get`

```rust
fn main() {
    let v = vec![10, 20, 30];

    let terceiro: &i32 = &v[2];          // pânico se o índice não existir
    println!("terceiro: {terceiro}");

    let talvez: Option<&i32> = v.get(10); // nunca entra em pânico
    match talvez {
        Some(x) => println!("existe: {x}"),
        None => println!("não há elemento 10"),
    }
}
```

Use `v[i]` quando um índice inválido for **bug** (o programa deve parar). Use `v.get(i)` quando um índice inválido for algo **esperado**, como uma posição digitada pelo usuário.

## Vetores e o empréstimo

Esta é a armadilha clássica:

```rust,erro
fn main() {
    let mut v = vec![1, 2, 3, 4, 5];
    let primeiro = &v[0];
    v.push(6);
    println!("O primeiro é {primeiro}");
}
```

<div class="mem">
<div class="mem-col"><b>Pilha</b><div class="frame"><div class="frame-nome">main</div><div class="slot"><span>v</span><span>ptr · len 5 · cap 5</span></div><div class="slot"><span>primeiro</span><span>●→ v[0]</span></div></div></div>
<div class="mem-col"><b>Heap</b><div class="caixa-heap livre">1 2 3 4 5 (espaço antigo)</div><div class="caixa-heap">1 2 3 4 5 6 (espaço novo, maior)</div></div>
<div class="legenda-mem">Se o <code>push</code> fosse permitido: sem capacidade sobrando, o vetor muda para um espaço maior e libera o antigo. <code>primeiro</code> apontaria para memória liberada.</div>
</div>

Por isso o compilador não deixa alterar um vetor enquanto existe uma referência para dentro dele.

## Percorrendo

```rust
fn main() {
    let mut notas = vec![7, 8, 10];

    for n in &notas {          // empréstimo de leitura: n é &i32
        println!("{n}");
    }

    for n in &mut notas {      // empréstimo de escrita: n é &mut i32
        *n += 1;               // * para alterar o valor apontado
    }

    for n in notas {           // consome o vetor: n é i32
        println!("{n}");
    }
    // notas não pode mais ser usado aqui: foi movido pelo último for
}
```

| Forma | Tipo do item | O vetor depois |
| --- | --- | --- |
| `for x in &v` | `&T` | Continua utilizável |
| `for x in &mut v` | `&mut T` | Continua, possivelmente alterado |
| `for x in v` | `T` | Foi consumido (movido) |

> [!ATENCAO]
> Dentro de `for x in &v` você não pode fazer `v.push(...)`: o laço mantém um empréstimo de leitura do vetor inteiro durante todas as voltas.

## Guardando tipos diferentes: use um enum

Um `Vec` guarda um só tipo. Para guardar "números, textos e decimais" juntos, crie um enum com uma variante para cada caso:

```rust
#[derive(Debug)]
enum Celula {
    Inteiro(i32),
    Decimal(f64),
    Texto(String),
}

fn main() {
    let linha = vec![
        Celula::Inteiro(3),
        Celula::Texto(String::from("azul")),
        Celula::Decimal(10.12),
    ];
    for c in &linha {
        match c {
            Celula::Inteiro(i) => println!("inteiro {i}"),
            Celula::Decimal(d) => println!("decimal {d:.1}"),
            Celula::Texto(t) => println!("texto {t}"),
        }
    }
}
```

## Capacidade x tamanho

- **Tamanho** (`len`): quantos itens existem.
- **Capacidade** (`capacity`): quantos cabem antes de precisar mudar de espaço.

Quando a capacidade acaba, o vetor reserva um espaço maior (geralmente o dobro) e copia tudo. Se você sabe quantos itens vai inserir, `Vec::with_capacity(n)` evita essas mudanças.

```rust
fn main() {
    let mut v = Vec::with_capacity(2);
    v.push('a'); v.push('b');
    println!("len {} cap {}", v.len(), v.capacity()); // len 2 cap 2
    v.push('c');
    println!("len {} cap {}", v.len(), v.capacity()); // len 3, cap maior (normalmente 4)
}
```

Quando o vetor sai de escopo, ele e todos os seus elementos são liberados.

> [!RESUMO]
> - `Vec<T>` cresce e encolhe; crie com `Vec::new()` ou `vec![...]`.
> - `v[i]` entra em pânico com índice inválido; `v.get(i)` devolve `Option`.
> - Não dá para alterar o vetor enquanto existe referência para dentro dele.
> - `for x in &v`, `&mut v` ou `v` controlam se você lê, altera ou consome.
> - Para tipos variados, use um `Vec` de um enum.

=== QUIZ ===

@@ O que imprime este programa?
```rust
fn main() {
    let mut v = vec![1, 2, 3];
    v.push(4);
    v.remove(0);
    println!("{:?}", v);
}
```
- [ ] `[1, 2, 3]`
- [x] `[2, 3, 4]`
- [ ] `[1, 2, 3, 4]`
- [ ] `[2, 3]`
> `push` acrescenta 4 no fim; `remove(0)` tira o primeiro elemento.

@@ Qual destas leituras NUNCA entra em pânico, mesmo com índice inválido?
- [ ] `v[i]`
- [x] `v.get(i)`
- [ ] `&v[i]`
- [ ] `v[i].clone()`
> `get` devolve `Option<&T>`: `None` quando o índice não existe.

@@ Este programa compila?
```rust
fn main() {
    let mut v = vec![1, 2, 3];
    for x in &v {
        if *x == 2 { v.push(9); }
    }
}
```
- [ ] Sim
- [x] Não: o `for` mantém um empréstimo de leitura de `v`
> Alterar o vetor durante a iteração poderia realocá-lo e invalidar a iteração.

@@ Este programa compila?
```rust
fn main() {
    let v = vec![String::from("a"), String::from("b")];
    for s in v {
        println!("{s}");
    }
    println!("{}", v.len());
}
```
- [ ] Sim, imprime `a`, `b` e `2`
- [x] Não: `for s in v` consome o vetor
> Iterar por valor move o vetor. Para continuar usando-o, itere com `for s in &v`.

@@ Como guardar inteiros e textos no mesmo `Vec`?
- [ ] `Vec<i32, String>`
- [x] Criar um enum com uma variante para cada tipo e usar `Vec<MeuEnum>`
- [ ] Não é possível em Rust
- [ ] `vec![1, "a"]`
> Um vetor tem um único tipo de elemento; um enum reúne os casos possíveis nesse único tipo.

@@ Qual macro cria um vetor já preenchido, como `[1, 2, 3]`?
= vec! | vec![] | vec
> `vec![1, 2, 3]` cria um `Vec<i32>`. `vec![0; n]` cria `n` zeros.
