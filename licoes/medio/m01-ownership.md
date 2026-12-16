**Ownership** (posse) é a característica mais marcante do Rust. É o que permite ao Rust garantir segurança de memória **sem coletor de lixo**. Leve esta lição com calma: tudo o que vem depois se apoia nela.

## O problema que o ownership resolve

Todo programa precisa usar memória e devolvê-la quando acaba. As linguagens resolvem isso de dois jeitos clássicos:

| Abordagem | Exemplo | Vantagem | Problema |
| --- | --- | --- | --- |
| Gerenciamento manual | C, C++ | Rápido e previsível | Esquecer de liberar (vazamento), liberar duas vezes, usar depois de liberar |
| Coletor de lixo | Java, Python, Go, JavaScript | Seguro e fácil | Pausas imprevisíveis e mais consumo de memória |
| **Ownership** | **Rust** | Seguro **e** rápido | Você precisa aprender as regras (é para isso que esta lição existe) |

Rust verifica um conjunto de regras **durante a compilação**. Se o programa compila, ele não tem esses erros de memória. E o programa em execução não gasta nada com isso.

## Pilha (stack) e heap

Para entender ownership, você precisa saber onde os dados moram.

> [!ANALOGIA]
> A **pilha** é uma pilha de pratos: você só coloca e tira pelo topo. É muito rápida, mas cada prato precisa ter **tamanho conhecido** antes. O **heap** é um guarda-volumes: você pede um espaço do tamanho que precisar, recebe um **tíquete** com o número do armário e guarda o tíquete com você. Mais flexível, um pouco mais lento.

- Cada chamada de função cria um **quadro** (*frame*) na pilha com as variáveis locais. Quando a função termina, o quadro some.
- Dados de tamanho fixo (`i32`, `bool`, `char`, arrays, tuplas desses tipos) ficam direto na pilha.
- Dados que podem crescer, como uma `String`, guardam o conteúdo no heap. Na pilha fica só o "tíquete": um **ponteiro** (o endereço), o tamanho e a capacidade.

```rust
fn main() {
    let n = 5;                          // na pilha
    let s = String::from("olá");        // ponteiro na pilha, letras no heap
    println!("{n} {s}");
}
```

<div class="mem">
<div class="mem-col"><b>Pilha</b><div class="frame"><div class="frame-nome">main</div><div class="slot"><span>n</span><span>5</span></div><div class="slot"><span>s</span><span>ptr · len 4 · cap 4 ●→</span></div></div></div>
<div class="mem-col"><b>Heap</b><div class="caixa-heap">o l á (4 bytes: o "á" ocupa 2)</div></div>
<div class="legenda-mem">A variável <code>s</code> fica na pilha e aponta para o texto no heap.</div>
</div>

## As três regras

1. Cada valor tem uma variável que é sua **dona** (*owner*).
2. Só pode haver **um dono por vez**.
3. Quando o dono **sai de escopo**, o valor é **descartado** (*dropped*) e sua memória, liberada.

Escopo é o trecho do código onde a variável vale, normalmente o bloco `{ }` em que foi criada:

```rust
fn main() {
    {                                   // s ainda não existe
        let s = String::from("oi");     // s passa a valer aqui
        println!("{s}");
    }                                   // fim do escopo: Rust chama "drop" e libera o heap
    // s não existe mais aqui
}
```

A regra 3 elimina vazamentos e liberações esquecidas: o Rust insere a liberação automaticamente no lugar certo.

## Mover: passando a posse

```rust,erro
fn main() {
    let s1 = String::from("olá");
    let s2 = s1;           // a posse MUDA de s1 para s2
    println!("{s1}");      // erro: borrow of moved value: `s1`
}
```

<div class="mem">
<div class="mem-col"><b>Pilha</b><div class="frame"><div class="frame-nome">main</div><div class="slot morto"><span>s1</span><span>movido</span></div><div class="slot"><span>s2</span><span>ptr ●→</span></div></div></div>
<div class="mem-col"><b>Heap</b><div class="caixa-heap">o l á</div></div>
<div class="legenda-mem">Depois de <code>let s2 = s1</code>: os dados no heap não foram copiados. Só o "tíquete" passou para <code>s2</code>, e <code>s1</code> deixou de valer.</div>
</div>

> [!PORQUE]
> Se `s1` e `s2` continuassem válidas apontando para o mesmo texto, no fim do escopo **as duas** tentariam liberar a mesma memória: o famoso *double free*, que corrompe memória. Copiar o texto inteiro resolveria, mas seria caro (imagine 1 GB). O Rust escolhe **mover**: barato e seguro. Isso também significa que Rust **nunca** faz cópias profundas escondidas de você.

> [!ANALOGIA]
> Mover é dar um skate de presente. Agora o skate é do seu amigo, e você não pode mais andar nele. Ninguém fabricou um skate novo.

## Clonar: cópia explícita

Se você realmente quer duas cópias independentes, peça com `.clone()`:

```rust
fn main() {
    let s1 = String::from("olá");
    let s2 = s1.clone();       // copia também os dados do heap
    println!("{s1} e {s2}");  // os dois valem
}
```

Ver `clone()` no código é um sinal visual de "aqui há um custo".

## Tipos `Copy`: cópia automática e barata

```rust
fn main() {
    let x = 5;
    let y = x;               // copia: x continua valendo
    println!("{x} {y}");
}
```

Por que aqui não houve movimento? Inteiros têm tamanho fixo e vivem inteiros na pilha: copiar é tão barato quanto mover. Tipos assim implementam a característica (*trait*) `Copy`:

- todos os inteiros, `f32`, `f64`, `bool`, `char`;
- tuplas e arrays **apenas** de tipos `Copy`, como `(i32, bool)` ou `[u8; 4]`;
- referências compartilhadas `&T` (próxima lição).

`String`, `Vec` e `Box` **não** são `Copy`, porque são donos de memória no heap.

## Funções também recebem e devolvem posse

Passar um valor para uma função funciona como uma atribuição: **move** (ou copia, se for `Copy`).

```rust
fn tomar_posse(texto: String) {
    println!("{texto}");
}   // texto sai de escopo: a memória é liberada aqui

fn copiar_numero(n: i32) {
    println!("{n}");
}

fn main() {
    let s = String::from("oi");
    tomar_posse(s);          // s foi movida para dentro da função
    // println!("{s}");      // erro: s já foi entregue

    let x = 5;
    copiar_numero(x);        // i32 é Copy
    println!("{x}");         // x continua valendo
}
```

Devolver um valor também transfere a posse de volta:

```rust
fn criar() -> String {
    String::from("novinha")  // a posse sai daqui para quem chamou
}

fn devolver(s: String) -> String {
    s                        // recebe e devolve a posse
}

fn main() {
    let a = criar();
    let b = devolver(a);     // a é movida; b é a nova dona
    println!("{b}");
}
```

Ficar passando e devolvendo posse o tempo todo seria cansativo. Por isso existem as **referências**, assunto da próxima lição.

## `Box`: o jeito mais simples de pôr algo no heap

`Box::new(valor)` guarda o valor no heap e devolve um "dono" desse espaço. Ele segue as mesmas regras de `String`:

```rust
fn main() {
    let a = Box::new([0u8; 1000]); // 1000 bytes no heap; na pilha, só o ponteiro
    let b = a;                     // move apenas o ponteiro, não os 1000 bytes
    println!("{}", b.len());
}   // b sai de escopo: o Box libera os 1000 bytes
```

> [!RESUMO]
> - Pilha: rápida, tamanho fixo, organizada por funções. Heap: flexível, acessado por ponteiro.
> - Regras: um dono por valor; um dono por vez; o valor é descartado quando o dono sai de escopo.
> - Atribuir ou passar para função **move** valores que não são `Copy`; o dono antigo deixa de valer.
> - `.clone()` faz cópia profunda explícita. Tipos `Copy` (números, bool, char) são copiados automaticamente.

=== QUIZ ===

@@ Este programa compila?
```rust
fn main() {
    let a = String::from("rust");
    let b = a;
    println!("{a}");
}
```
- [ ] Sim, imprime `rust`
- [x] Não: `a` foi movida para `b`
- [ ] Sim, mas imprime vazio
> `String` não é `Copy`. Depois de `let b = a`, a posse está com `b`, e usar `a` é proibido.

@@ Este programa compila? Se sim, o que imprime?
```rust
fn main() {
    let a = 10;
    let b = a;
    println!("{}", a + b);
}
```
- [x] `20`
- [ ] Não compila: `a` foi movida
- [ ] `10`
> `i32` é `Copy`: atribuir copia o valor e `a` continua válida.

@@ Por que o Rust não deixa `s1` e `s2` válidas depois de `let s2 = s1;` com Strings?
- [ ] Porque Strings são lentas
- [x] Porque as duas tentariam liberar a mesma memória do heap ao sair de escopo (double free)
- [ ] Porque o heap só aceita um ponteiro por vez
- [ ] Porque `s1` é apagada imediatamente da pilha
> Mover evita a liberação dupla sem precisar copiar os dados do heap.

@@ Qual destes tipos NÃO é `Copy`?
- [ ] `(i32, char)`
- [ ] `[bool; 3]`
- [x] `String`
- [ ] `f64`
> `String` é dona de memória no heap. Tuplas e arrays de tipos `Copy` também são `Copy`.

@@ Este programa compila?
```rust
fn consumir(v: String) -> usize {
    v.len()
}

fn main() {
    let nome = String::from("Ferris");
    let n = consumir(nome);
    println!("{} tem {} letras", nome, n);
}
```
- [ ] Sim, imprime `Ferris tem 6 letras`
- [x] Não: `nome` foi movida para dentro de `consumir`
> Passar `nome` para uma função que recebe `String` transfere a posse. Soluções: receber uma referência (`&String` ou `&str`) ou chamar `consumir(nome.clone())`.

@@ Quando a memória de uma `String` criada dentro de um bloco `{ }` é liberada?
- [ ] Quando o programa termina
- [ ] Quando o coletor de lixo passar
- [x] No fim do escopo da variável dona
- [ ] Nunca, é preciso chamar `free`
> O Rust insere automaticamente a chamada de liberação (`drop`) no fim do escopo do dono.

@@ Qual método cria uma cópia profunda e independente de uma `String`?
= clone | .clone() | clone()
> `.clone()` copia também os dados do heap. Por ser caro, o Rust nunca faz isso sem você pedir.
