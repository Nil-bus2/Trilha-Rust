Uma **fatia** (*slice*) é uma referência para um **pedaço contínuo** de uma coleção, em vez da coleção inteira. Fatias explicam a diferença entre `String` e `&str`, uma das dúvidas mais comuns de quem começa em Rust.

> [!ANALOGIA]
> Uma fatia de pizza: você não leva a pizza inteira, só aponta "deste ponto até aquele". A pizza continua inteira na caixa (e continua sendo do dono).

## O problema que as fatias resolvem

Queremos uma função que devolva a primeira palavra de um texto. Sem fatias, poderíamos devolver o **índice** onde ela termina:

```rust
fn fim_primeira_palavra(s: &String) -> usize {
    for (i, &byte) in s.as_bytes().iter().enumerate() {
        if byte == b' ' {
            return i;
        }
    }
    s.len()
}

fn main() {
    let mut s = String::from("olá mundo");
    let fim = fim_primeira_palavra(&s); // 4 (o "á" ocupa 2 bytes)
    s.clear();                          // esvazia o texto...
    println!("{fim}");                  // ...e "fim" continua 4, agora sem sentido
}
```

O número `fim` não tem ligação com `s`. Se o texto muda, o índice vira lixo e o compilador não tem como avisar.

## A solução: devolver uma fatia

```rust
fn primeira_palavra(s: &str) -> &str {
    for (i, &byte) in s.as_bytes().iter().enumerate() {
        if byte == b' ' {
            return &s[..i];   // do início até i (sem incluir i)
        }
    }
    &s[..]                    // o texto inteiro
}

fn main() {
    let s = String::from("olá mundo");
    let palavra = primeira_palavra(&s);
    println!("{palavra}"); // olá
}
```

Agora `palavra` é um **empréstimo** de `s`. Se você tentar esvaziar `s` enquanto `palavra` ainda vai ser usada, o compilador recusa:

```rust,erro
fn primeira_palavra(s: &str) -> &str {
    s.split(' ').next().unwrap_or("")
}

fn main() {
    let mut s = String::from("olá mundo");
    let palavra = primeira_palavra(&s);
    s.clear();               // erro: s está emprestada para leitura
    println!("{palavra}");
}
```

Um bug que só apareceria em execução virou um erro de compilação.

## Sintaxe de intervalos

| Escrita | Significa |
| --- | --- |
| `&s[2..5]` | Do índice 2 até o 4 (o 5 fica de fora) |
| `&s[..3]` | Do início até o 2 |
| `&s[3..]` | Do 3 até o fim |
| `&s[..]` | Tudo |
| `&s[2..=5]` | Do 2 até o 5, inclusive |

Por dentro, uma fatia é um **ponteiro "gordo"** (*fat pointer*): guarda o endereço do primeiro elemento **e** o comprimento.

<div class="mem">
<div class="mem-col"><b>Pilha</b><div class="frame"><div class="frame-nome">main</div><div class="slot"><span>s</span><span>ptr · len 10 · cap 10</span></div><div class="slot"><span>palavra</span><span>ptr · len 4 ●→</span></div></div></div>
<div class="mem-col"><b>Heap</b><div class="caixa-heap">[o l á] ␣ m u n d o</div></div>
<div class="legenda-mem">A fatia <code>palavra</code> aponta para dentro do texto de <code>s</code>, com comprimento 4 bytes. Nada foi copiado.</div>
</div>

> [!ATENCAO]
> Em textos, os índices contam **bytes**, não letras. Em UTF-8, letras acentuadas ocupam 2 bytes e emojis, 4. Cortar no meio de uma letra (`&"olá"[0..3]`) faz o programa **entrar em pânico**. A lição de Strings mostra como percorrer letras com segurança.

## `String` x `&str`

| | `String` | `&str` |
| --- | --- | --- |
| O que é | Texto **dono** dos dados, no heap | **Fatia emprestada** de algum texto |
| Pode crescer? | Sim (`push`, `push_str`) | Não |
| Como surge | `String::from("oi")`, `"oi".to_string()`, `format!(...)` | Todo texto entre aspas no código, ou `&minha_string[..]` |
| Analogia | O caderno que é seu | Uma foto de algumas páginas do caderno |

Textos literais, como `"olá"`, ficam gravados **dentro do próprio programa**. Por isso seu tipo é `&'static str`: uma fatia que vale enquanto o programa existir.

### Prefira `&str` em parâmetros

```rust
fn saudar(nome: &str) {
    println!("Olá, {nome}!");
}

fn main() {
    let dono = String::from("Bia");
    saudar(&dono);      // &String vira &str automaticamente (deref coercion)
    saudar(&dono[1..]); // uma fatia: "ia"
    saudar("Caio");     // literal: já é &str
}
```

Uma função que recebe `&str` aceita todos os casos. Uma que recebe `&String` aceitaria só o primeiro.

## Fatias de outras coleções

Fatias funcionam com arrays e vetores também. O tipo é `&[T]`:

```rust
fn soma(numeros: &[i32]) -> i32 {
    let mut total = 0;
    for n in numeros {
        total += n;
    }
    total
}

fn main() {
    let array = [1, 2, 3, 4, 5];
    let vetor = vec![10, 20, 30];
    println!("{}", soma(&array[1..4])); // 2 + 3 + 4 = 9
    println!("{}", soma(&vetor));        // 60
}
```

Existem também fatias mutáveis, `&mut [T]`, que permitem alterar os elementos (mas não mudar o tamanho).

## Recapitulando o ownership

Até aqui você viu as quatro peças do sistema:

1. **Posse**: cada valor tem um dono, e é liberado quando o dono sai de escopo.
2. **Mover**: atribuir ou passar para função transfere a posse (exceto tipos `Copy`).
3. **Emprestar**: `&` para ler, `&mut` para alterar, com permissões retiradas do dono enquanto durar o empréstimo.
4. **Fatias**: empréstimos de **partes** de uma coleção, com o comprimento embutido.

Juntas, essas regras garantem em tempo de compilação: nada de usar memória liberada, nada de liberar duas vezes, nada de ponteiros pendurados e nada de corridas de dados.

> [!RESUMO]
> - Fatias são referências para um trecho contínuo: `&s[a..b]`, tipo `&str` ou `&[T]`.
> - Por dentro, guardam ponteiro + comprimento.
> - `String` é dona; `&str` é emprestada. Prefira `&str` em parâmetros.
> - Índices de texto contam bytes; cortar no meio de uma letra causa pânico.

=== QUIZ ===

@@ Qual é o tipo de `"Olá"` escrito diretamente no código?
- [ ] `String`
- [ ] `char`
- [x] `&'static str`
- [ ] `[char; 3]`
> Literais de texto ficam no próprio executável e são fatias que valem durante todo o programa.

@@ O que imprime este programa?
```rust
fn main() {
    let v = [10, 20, 30, 40, 50];
    let f = &v[1..3];
    println!("{:?}", f);
}
```
- [ ] `[10, 20, 30]`
- [x] `[20, 30]`
- [ ] `[20, 30, 40]`
- [ ] `[1, 3]`
> `1..3` pega os índices 1 e 2.

@@ Por que é melhor declarar `fn f(t: &str)` do que `fn f(t: &String)`?
- [ ] Porque `&str` é mais rápido de copiar
- [x] Porque `&str` aceita tanto literais quanto `String` emprestadas e fatias delas
- [ ] Porque `&String` não pode ser lido
- [ ] Não há diferença
> Uma `&String` é convertida automaticamente em `&str`, mas o contrário não acontece.

@@ Este programa compila?
```rust
fn main() {
    let mut s = String::from("abc def");
    let p = &s[0..3];
    s.push_str(" ghi");
    println!("{p}");
}
```
- [ ] Sim, imprime `abc`
- [x] Não: `s` é alterada enquanto a fatia `p` ainda vai ser usada
> A fatia é um empréstimo de leitura. Enquanto ela vive, `s` perde a permissão de escrita.

@@ O que uma fatia guarda internamente?
- [ ] Uma cópia dos elementos
- [ ] Só o endereço do primeiro elemento
- [x] O endereço do primeiro elemento e o comprimento
- [ ] O endereço e a capacidade total
> Fatias são ponteiros "gordos": endereço + comprimento.

@@ Qual é o tipo de uma fatia de um `Vec<i32>`?
= &[i32]
> Fatias de coleções de `T` têm o tipo `&[T]` (ou `&mut [T]`, se mutáveis).
