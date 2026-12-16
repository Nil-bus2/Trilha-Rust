Um **ponteiro** é uma variável que guarda um endereço de memória. A referência `&` é o ponteiro mais simples: só empresta, sem custo extra. **Smart pointers** (ponteiros inteligentes) são structs que agem como ponteiros, mas com poderes extras e, muitas vezes, **posse** dos dados. Você já usou dois: `String` e `Vec<T>`. Nesta lição você conhece `Box<T>` e os dois traits que fazem um smart pointer funcionar: `Deref` e `Drop`.

## `Box<T>`: guardar no heap

`Box::new(valor)` coloca o valor no heap e deixa na pilha só o ponteiro. Quando o `Box` sai de escopo, ele libera o heap.

```rust
fn main() {
    let b = Box::new(5);
    println!("b = {b}");   // usa como se fosse o próprio valor
}   // o Box é descartado e o 5 no heap é liberado
```

Guardar um único `i32` no heap não faz sentido. Os casos reais são:

1. **Tipos recursivos**, cujo tamanho o compilador não consegue calcular.
2. **Dados grandes** cuja posse você quer transferir sem copiar tudo (só o ponteiro é movido).
3. **Trait objects**: guardar "algum tipo que implementa um trait" (nível Expert).

## Tipos recursivos

Uma lista encadeada clássica: cada nó tem um valor e o resto da lista.

```rust,erro
enum Lista {
    No(i32, Lista),
    Fim,
}

fn main() {}
```

Erro: *recursive type `Lista` has infinite size*. Para saber quanto espaço reservar, o compilador soma o tamanho dos campos: um `i32` mais uma `Lista`, que tem um `i32` mais uma `Lista`, que tem...

Com `Box`, o campo vira um **ponteiro**, que tem tamanho fixo:

```rust
#[derive(Debug)]
enum Lista {
    No(i32, Box<Lista>),
    Fim,
}

use Lista::{Fim, No};

fn soma(l: &Lista) -> i32 {
    match l {
        No(valor, resto) => valor + soma(resto),
        Fim => 0,
    }
}

fn main() {
    let lista = No(1, Box::new(No(2, Box::new(No(3, Box::new(Fim))))));
    println!("{:?}", lista);
    println!("soma = {}", soma(&lista)); // 6
}
```

<div class="mem">
<div class="mem-col"><b>Pilha</b><div class="frame"><div class="frame-nome">main</div><div class="slot"><span>lista</span><span>No(1, ●→)</span></div></div></div>
<div class="mem-col"><b>Heap</b><div class="caixa-heap">No(2, ●→)</div><div class="caixa-heap">No(3, ●→)</div><div class="caixa-heap">Fim</div></div>
<div class="legenda-mem">Cada <code>Box</code> é um ponteiro de tamanho fixo para o próximo nó no heap.</div>
</div>

## `Deref`: agir como referência

O operador `*` segue uma referência até o valor. Com `Box`, funciona do mesmo jeito:

```rust
fn main() {
    let x = 5;
    let y = &x;
    let z = Box::new(x);
    assert_eq!(5, *y);
    assert_eq!(5, *z);   // funciona porque Box implementa Deref
    println!("ok");
}
```

Vamos construir nosso próprio "box" para entender:

```rust
use std::ops::Deref;

struct MeuBox<T>(T);             // struct de tupla com um campo

impl<T> MeuBox<T> {
    fn new(x: T) -> MeuBox<T> { MeuBox(x) }
}

impl<T> Deref for MeuBox<T> {
    type Target = T;             // tipo que *MeuBox entrega
    fn deref(&self) -> &T {
        &self.0                  // devolve uma referência ao valor de dentro
    }
}

fn main() {
    let b = MeuBox::new(5);
    assert_eq!(5, *b);           // o compilador transforma em *(b.deref())
    println!("funcionou");
}
```

### Coerção de deref

Quando você passa uma referência de um tipo que implementa `Deref` para uma função que espera outro tipo, o Rust chama `deref` quantas vezes forem necessárias, **automaticamente**:

```rust
use std::ops::Deref;
struct MeuBox<T>(T);
impl<T> Deref for MeuBox<T> { type Target = T; fn deref(&self) -> &T { &self.0 } }

fn saudar(nome: &str) {
    println!("Olá, {nome}!");
}

fn main() {
    let m = MeuBox(String::from("Rust"));
    saudar(&m);   // &MeuBox<String> -> &String -> &str, tudo automático
}
```

É por isso que `&String` funciona onde se espera `&str`: `String` implementa `Deref<Target = str>`. Sem a coerção, você teria de escrever `&(*m)[..]`. A coerção acontece na compilação, sem custo na execução. Para referências mutáveis existe `DerefMut`.

## `Drop`: código de limpeza

O trait `Drop` define o que acontece quando um valor sai de escopo: liberar memória, fechar arquivos, soltar conexões. É assim que `Box`, `Vec` e `String` liberam o heap.

```rust
struct Recurso {
    nome: String,
}

impl Drop for Recurso {
    fn drop(&mut self) {
        println!("Liberando '{}'", self.nome);
    }
}

fn main() {
    let _a = Recurso { nome: String::from("A") };
    let _b = Recurso { nome: String::from("B") };
    println!("Recursos criados.");
}   // imprime "Liberando 'B'" e depois "Liberando 'A'": ordem inversa da criação
```

### Liberando antes da hora: `drop`

Você **não pode** chamar `x.drop()` diretamente (o Rust chamaria de novo no fim do escopo: liberação dupla). Para liberar antes, use a função `std::mem::drop`, que está sempre disponível como `drop`:

```rust
struct Trava;
impl Drop for Trava {
    fn drop(&mut self) { println!("trava solta"); }
}

fn main() {
    let t = Trava;
    println!("usando a trava");
    drop(t);                     // move t para dentro de drop: ela é descartada aqui
    println!("depois do drop");
}
```

> [!PORQUE]
> **Por que isso importa tanto?** Esse padrão, chamado **RAII** (aquisição de recurso é inicialização), garante que todo recurso é liberado exatamente uma vez, sem você precisar lembrar. Arquivos fecham, travas de `Mutex` são soltas e memória volta ao sistema assim que o dono sai de cena, mesmo quando acontece um erro no meio do caminho.

> [!RESUMO]
> - Smart pointers são structs que agem como ponteiros e costumam ser donas dos dados.
> - `Box<T>` guarda no heap; é essencial para tipos recursivos.
> - `Deref` permite usar `*` e ativa a coerção automática (`&String` → `&str`).
> - `Drop` define a limpeza; os valores são descartados na ordem inversa da criação.
> - Para liberar antes da hora, use `drop(valor)`.

=== QUIZ ===

@@ Por que `enum Arvore { Folha(i32), Galho(Arvore, Arvore) }` não compila?
- [ ] Porque enums não podem conter a si mesmos de forma alguma
- [x] Porque o tipo teria tamanho infinito; os galhos precisam de indireção, como `Box<Arvore>`
- [ ] Porque falta `#[derive(Debug)]`
- [ ] Porque `i32` não pode ficar num enum
> Com `Box`, cada galho vira um ponteiro de tamanho fixo.

@@ O que imprime este programa?
```rust
struct S(&'static str);
impl Drop for S {
    fn drop(&mut self) { print!("{} ", self.0); }
}
fn main() {
    let _x = S("x");
    let _y = S("y");
    let _z = S("z");
}
```
- [ ] `x y z`
- [x] `z y x`
- [ ] Nada
- [ ] Não compila
> Variáveis são descartadas na ordem inversa da declaração.

@@ Qual trait permite usar o operador `*` em um tipo seu?
= Deref
> Implemente `Deref` com `type Target` e o método `deref`. Para `*x = ...`, implemente também `DerefMut`.

@@ Este programa compila?
```rust
struct R;
impl Drop for R { fn drop(&mut self) {} }
fn main() {
    let r = R;
    r.drop();
}
```
- [ ] Sim
- [x] Não: não é permitido chamar o método `drop` diretamente; use `drop(r)`
> Chamar o método diretamente causaria uma liberação dupla no fim do escopo.

@@ Por que `fn f(s: &str)` aceita `f(&minha_string)`, sendo `minha_string` uma `String`?
- [ ] Porque `String` e `str` são o mesmo tipo
- [x] Por coerção de deref: `String` implementa `Deref<Target = str>`
- [ ] Porque o compilador copia a `String`
- [ ] Por causa do `Drop`
> O compilador insere a chamada a `deref` automaticamente, sem custo na execução.

@@ Em qual ordem os itens são descartados ao sair de escopo?
- [ ] Na ordem em que foram criados
- [x] Na ordem inversa à criação
- [ ] Em ordem alfabética
- [ ] Em ordem aleatória
> O último a ser criado é o primeiro a ser descartado, como numa pilha.
