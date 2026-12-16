Ficar passando e devolvendo a posse o tempo todo seria cansativo. **Referências** permitem **usar** um valor sem se tornar dono dele. Criar uma referência se chama **emprestar** (*borrow*). Nesta lição você aprende as regras dos empréstimos usando um modelo simples de **permissões**, o mesmo que o compilador aplica por baixo dos panos.

> [!ANALOGIA]
> Emprestar um livro: seu amigo lê, mas o livro continua sendo seu e volta para você. Você não pode jogar o livro fora enquanto ele está emprestado, e ele não pode doar o livro, porque o livro não é dele.

## Referências compartilhadas: `&`

```rust
fn tamanho(texto: &String) -> usize {   // recebe um empréstimo
    texto.len()
}   // o empréstimo acaba; nada é liberado, porque a função não é dona

fn main() {
    let s = String::from("caranguejo");
    let n = tamanho(&s);                 // &s cria uma referência para s
    println!("'{s}' tem {n} letras");    // s continua válida
}
```

<div class="mem">
<div class="mem-col"><b>Pilha</b><div class="frame"><div class="frame-nome">main</div><div class="slot"><span>s</span><span>ptr ●→ heap</span></div></div><div class="frame"><div class="frame-nome">tamanho</div><div class="slot"><span>texto</span><span>●→ s</span></div></div></div>
<div class="mem-col"><b>Heap</b><div class="caixa-heap">c a r a n g u e j o</div></div>
<div class="legenda-mem">Uma referência é um ponteiro para outra variável, sem posse. Quando <code>tamanho</code> termina, só a referência some.</div>
</div>

O operador `*` (**desreferência**) segue a referência até o valor. Na maioria das chamadas de método o Rust faz isso sozinho, por isso `texto.len()` funciona direto.

```rust
fn main() {
    let x = 5;
    let r = &x;
    let soma = *r + 1;   // *r = "o valor para onde r aponta"
    println!("{soma}");
}
```

## Referências mutáveis: `&mut`

Para alterar um valor emprestado, o empréstimo precisa ser mutável, e o dono também precisa ser `mut`:

```rust
fn exclamar(texto: &mut String) {
    texto.push_str("!!!");
}

fn main() {
    let mut s = String::from("Rust");
    exclamar(&mut s);
    println!("{s}"); // Rust!!!
}
```

## O modelo de permissões

Imagine que cada variável carrega **permissões** sobre seus dados:

| Permissão | Letra | Significa |
| --- | --- | --- |
| Leitura | **R** (*read*) | Pode ler o valor |
| Escrita | **W** (*write*) | Pode alterar o valor |
| Posse | **O** (*own*) | Pode mover ou descartar o valor |

- `let x = ...` dá a `x` as permissões **R** e **O**.
- `let mut x = ...` dá **R**, **W** e **O**.
- **Criar um empréstimo retira permissões temporariamente** do dono, até o último uso da referência:

| Ação | O dono perde | A referência ganha |
| --- | --- | --- |
| `let r = &x;` | **W** e **O** (ninguém pode alterar nem mover enquanto alguém lê) | **R** |
| `let r = &mut x;` | **R**, **W** e **O** (ninguém mais toca no valor) | **R** e **W** |

Quando a referência é usada pela última vez, as permissões **voltam** para o dono.

```rust
fn main() {
    let mut v = vec![1, 2, 3];      // v: R W O
    let primeiro = &v[0];            // v perde W e O; primeiro: R
    println!("{primeiro}");          // último uso de primeiro: v recupera W e O
    v.push(4);                       // ok: v tem W de novo
    println!("{:?}", v);
}
```

Agora veja o que acontece se usarmos a referência **depois** de alterar:

```rust,erro
fn main() {
    let mut v = vec![1, 2, 3];
    let primeiro = &v[0];
    v.push(4);                       // erro: v está sem W (primeiro ainda vai ser usado)
    println!("{primeiro}");
}
```

Mensagem: *cannot borrow `v` as mutable because it is also borrowed as immutable*.

> [!PORQUE]
> **Por que isso é perigoso de verdade?** `push` pode precisar de mais espaço. Aí o vetor pede um armário maior no heap, copia os itens e **libera o armário antigo**. A referência `primeiro` ficaria apontando para memória já liberada: um ponteiro pendurado (*dangling pointer*). Em C++ esse bug existe e compila. Em Rust, não compila.

## A regra de ouro

Em qualquer momento, para um mesmo valor, você pode ter **ou**:

- **quantas referências `&` quiser** (todas só leem), **ou**
- **exatamente uma referência `&mut`** (uma pessoa escreve, ninguém mais olha).

Nunca as duas coisas ao mesmo tempo.

```rust,erro
fn main() {
    let mut s = String::from("oi");
    let r1 = &mut s;
    let r2 = &mut s;       // erro: segunda referência mutável
    println!("{r1} {r2}");
}
```

> [!ANALOGIA]
> Um quadro branco na sala: muita gente pode **ler** ao mesmo tempo. Mas se alguém vai **apagar e reescrever**, ninguém deve estar copiando naquele momento, senão copia metade de uma coisa e metade de outra. Essa situação se chama **corrida de dados** (*data race*), e a regra de ouro a elimina em tempo de compilação.

## O empréstimo dura até o último uso

O compilador é esperto: o empréstimo não dura até o fim do bloco, e sim até a **última vez** que a referência é usada (isso se chama *non-lexical lifetimes*).

```rust
fn main() {
    let mut s = String::from("oi");
    let r1 = &s;
    let r2 = &s;
    println!("{r1} e {r2}");  // último uso de r1 e r2
    let r3 = &mut s;          // ok: os leitores já terminaram
    r3.push('!');
    println!("{r3}");
}
```

## Referências nunca ficam penduradas

O compilador garante que uma referência **nunca** sobrevive ao dado para o qual aponta:

```rust,erro
fn pendurada() -> &String {
    let s = String::from("oi");
    &s
}   // s é liberada aqui, e a referência apontaria para o nada

fn main() {
    let r = pendurada();
}
```

O erro fala em *missing lifetime specifier* (você entenderá lifetimes no nível Avançado). A correção é devolver a própria `String`, transferindo a posse: `fn criar() -> String`.

## Permissões nos dados apontados

O modelo de permissões também vale **através** da referência. Com `let r = &x;`, a expressão `*r` tem só **R**: você pode ler, mas não escrever nem mover o valor para fora:

```rust,erro
fn main() {
    let v = vec![String::from("a")];
    let r = &v;
    let s = r[0];   // erro: tentaria MOVER a String para fora de um empréstimo
    println!("{s}");
}
```

Correções possíveis: `let s = &r[0];` (emprestar de novo) ou `let s = r[0].clone();` (copiar).

> [!RESUMO]
> - `&x` empresta para leitura; `&mut x` empresta para escrita (o dono precisa ser `mut`).
> - Emprestar retira permissões do dono até o **último uso** da referência: `&` tira W e O; `&mut` tira R, W e O.
> - Regra de ouro: muitos `&` **ou** um `&mut`, nunca os dois juntos.
> - Referências nunca podem viver mais que o valor para o qual apontam.
> - Não dá para mover um valor para fora de uma referência; empreste de novo ou clone.

=== QUIZ ===

@@ Este programa compila?
```rust
fn main() {
    let mut nums = vec![1, 2, 3];
    let r = &nums;
    nums.push(4);
    println!("{:?}", r);
}
```
- [ ] Sim, imprime `[1, 2, 3, 4]`
- [ ] Sim, imprime `[1, 2, 3]`
- [x] Não: `nums` é alterado enquanto `r` ainda vai ser usado
> Enquanto `r` está vivo (até o `println!`), `nums` perde a permissão de escrita.

@@ Este programa compila? Se sim, o que imprime?
```rust
fn main() {
    let mut nums = vec![1, 2, 3];
    let r = &nums;
    println!("{}", r.len());
    nums.push(4);
    println!("{}", nums.len());
}
```
- [x] Sim, imprime `3` e depois `4`
- [ ] Não: `r` ainda existe quando `push` é chamado
- [ ] Sim, imprime `4` e `4`
> O empréstimo termina no último uso de `r`. Depois disso, `nums` recupera a permissão de escrita.

@@ Ao criar `let r = &mut x;`, quais permissões `x` perde enquanto `r` estiver em uso?
- [ ] Só W
- [ ] W e O
- [x] R, W e O
- [ ] Nenhuma
> Uma referência mutável é exclusiva: nem o dono pode ler o valor enquanto ela é usada.

@@ Quantas referências mutáveis simultâneas ao mesmo valor o Rust permite?
- [ ] Nenhuma
- [x] Uma
- [ ] Duas
- [ ] Ilimitadas
> Exatamente uma `&mut` por vez, e nenhuma `&` ao mesmo tempo.

@@ Por que este código não compila?
```rust
fn primeira(v: &Vec<String>) -> String {
    v[0]
}

fn main() {
    let v = vec![String::from("a")];
    println!("{}", primeira(&v));
}
```
- [ ] Porque `v[0]` pode não existir
- [x] Porque tenta mover uma `String` para fora de um empréstimo, que só dá permissão de leitura
- [ ] Porque falta `mut`
- [ ] Porque `Vec` não aceita `String`
> Através de `&`, você só tem R. Para devolver uma `String`, use `v[0].clone()`, ou devolva `&String`.

@@ Complete o operador que acessa o valor para onde uma referência `r` aponta: `let y = ___r + 1;`
= *
> O operador de desreferência `*` segue a referência até o valor.
