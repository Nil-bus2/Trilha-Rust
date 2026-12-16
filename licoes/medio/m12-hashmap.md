Um `HashMap<K, V>` guarda pares **chave → valor**. Em vez de perguntar "qual é o item da posição 2?", você pergunta "qual é a nota da Ana?". Ele é ideal para dicionários, contagens, caches e índices.

> [!ANALOGIA]
> Um **armário com chaves etiquetadas**: cada chave abre exatamente uma gaveta. Você não precisa saber em que posição a gaveta está, só a etiqueta.

## Criando e inserindo

`HashMap` não é trazido automaticamente; é preciso o `use`:

```rust
use std::collections::HashMap;

fn main() {
    let mut placar = HashMap::new();
    placar.insert(String::from("Azul"), 10);
    placar.insert(String::from("Amarelo"), 50);

    let time = String::from("Azul");
    let pontos = placar.get(&time).copied().unwrap_or(0);
    println!("{time}: {pontos}");

    for (nome, pts) in &placar {      // a ordem NÃO é garantida
        println!("{nome}: {pts}");
    }
}
```

- Todas as chaves têm o mesmo tipo, e todos os valores também.
- `get` devolve `Option<&V>`: `None` se a chave não existe.
- `.copied()` transforma `Option<&i32>` em `Option<i32>` (funciona para tipos `Copy`).

## HashMap e ownership

Valores com posse, como `String`, são **movidos** para dentro do mapa:

```rust,erro
use std::collections::HashMap;

fn main() {
    let cor = String::from("cor favorita");
    let valor = String::from("azul");
    let mut m = HashMap::new();
    m.insert(cor, valor);
    println!("{cor}");   // erro: cor foi movida para dentro do mapa
}
```

Tipos `Copy`, como `i32`, são copiados. Se você inserir **referências**, os valores originais precisam viver pelo menos tanto quanto o mapa.

## Atualizando valores

Há três situações comuns:

```rust
use std::collections::HashMap;

fn main() {
    let mut estoque = HashMap::new();

    // 1. Sobrescrever: insert com chave repetida troca o valor
    estoque.insert("maçã", 3);
    estoque.insert("maçã", 5);        // agora 5
    println!("{:?}", estoque);

    // 2. Inserir só se a chave não existir
    estoque.entry("banana").or_insert(10);  // insere 10
    estoque.entry("maçã").or_insert(99);    // maçã já existe: continua 5
    println!("{:?}", estoque);

    // 3. Atualizar com base no valor antigo
    let qtd = estoque.entry("maçã").or_insert(0); // devolve &mut i32
    *qtd += 1;                                     // maçã: 6
    println!("{:?}", estoque);
}
```

A API `entry` é a mais idiomática: ela procura a chave **uma vez só** e devolve um lugar onde você pode ler, inserir ou alterar.

### O clássico: contar palavras

```rust
use std::collections::HashMap;

fn main() {
    let texto = "o rato roeu a roupa do rei de roma o rato";
    let mut contagem: HashMap<&str, u32> = HashMap::new();

    for palavra in texto.split_whitespace() {
        *contagem.entry(palavra).or_insert(0) += 1;
    }

    println!("rato: {}", contagem["rato"]);  // 2 (o [] entra em pânico se a chave não existir)
    println!("{:?}", contagem.get("gato"));  // None
}
```

## Outras operações úteis

```rust
use std::collections::HashMap;

fn main() {
    let mut m: HashMap<&str, i32> = HashMap::from([("a", 1), ("b", 2)]);
    println!("{}", m.contains_key("a"));   // true
    println!("{:?}", m.remove("a"));       // Some(1)
    println!("{}", m.len());               // 1
    if let Some(v) = m.get_mut("b") {      // referência mutável ao valor
        *v *= 100;
    }
    println!("{:?}", m);                    // {"b": 200}
    m.entry("c").and_modify(|v| *v += 1).or_insert(1); // altera se existir; senão, insere
    println!("{:?}", m);
}
```

## Ordem e família de coleções

O `HashMap` **não guarda ordem**: ao percorrer, os pares podem aparecer em qualquer sequência, que pode mudar entre execuções. Se a ordem importa:

| Coleção | Quando usar |
| --- | --- |
| `HashMap<K, V>` | Busca rápida por chave, ordem irrelevante |
| `BTreeMap<K, V>` | Chaves sempre em ordem crescente |
| `HashSet<T>` | Conjunto de valores sem repetição |
| `BTreeSet<T>` | Conjunto ordenado |
| `VecDeque<T>` | Fila com inserção rápida nas duas pontas |

> [!CURIOSIDADE]
> Por padrão, o `HashMap` usa um algoritmo de *hash* chamado **SipHash**, que é resistente a ataques em que alguém envia chaves escolhidas para deixar o mapa lento de propósito. Para casos em que velocidade bruta importa mais, existem crates com algoritmos mais rápidos.

Para uma chave funcionar num `HashMap`, o tipo precisa implementar `Eq` e `Hash`. Tipos comuns (inteiros, `String`, `&str`, `char`, `bool`, tuplas desses) já implementam. Suas structs também podem, com `#[derive(PartialEq, Eq, Hash)]`.

> [!RESUMO]
> - `use std::collections::HashMap;` e `HashMap::new()`.
> - `insert` move valores com posse para dentro do mapa; repetir a chave sobrescreve.
> - `get` devolve `Option<&V>`; `m[&chave]` entra em pânico se a chave não existir.
> - `entry(k).or_insert(v)` insere se faltar e devolve `&mut V`: perfeito para contagens.
> - Sem ordem garantida; use `BTreeMap` para chaves ordenadas.

=== QUIZ ===

@@ O que imprime este programa?
```rust
use std::collections::HashMap;
fn main() {
    let mut m = HashMap::new();
    m.insert("x", 1);
    m.insert("x", 2);
    println!("{}", m["x"]);
}
```
- [ ] `1`
- [x] `2`
- [ ] `3`
- [ ] Entra em pânico
> Inserir uma chave que já existe substitui o valor antigo.

@@ O que imprime este programa?
```rust
use std::collections::HashMap;
fn main() {
    let mut m = HashMap::new();
    for letra in "banana".chars() {
        *m.entry(letra).or_insert(0) += 1;
    }
    println!("{}", m[&'a']);
}
```
- [ ] `1`
- [ ] `2`
- [x] `3`
- [ ] `6`
> "banana" tem três letras "a".

@@ Qual é o tipo devolvido por `mapa.get(&chave)` em um `HashMap<String, u32>`?
- [ ] `u32`
- [ ] `&u32`
- [x] `Option<&u32>`
- [ ] `Result<u32, String>`
> A chave pode não existir, por isso o resultado é um `Option` com uma referência ao valor.

@@ Você precisa percorrer as chaves sempre em ordem alfabética. Qual coleção usar?
- [ ] `HashMap`
- [x] `BTreeMap`
- [ ] `HashSet`
- [ ] `Vec<(K, V)>` sem ordenar
> `BTreeMap` mantém as chaves ordenadas; `HashMap` não garante ordem nenhuma.

@@ Este programa compila?
```rust
use std::collections::HashMap;
fn main() {
    let nome = String::from("Ana");
    let mut idades = HashMap::new();
    idades.insert(nome, 30);
    println!("{} tem {}", nome, idades.len());
}
```
- [ ] Sim
- [x] Não: `nome` foi movida para dentro do mapa
> Use `idades.insert(nome.clone(), 30)` ou imprima antes de inserir.

@@ Complete o método que procura uma chave e devolve um lugar para inserir ou alterar o valor: `mapa.___(chave).or_insert(0)`
= entry
> `entry` devolve uma `Entry`, que sabe se a chave existe ou não.
