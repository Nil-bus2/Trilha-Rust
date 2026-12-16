Todas as garantias que você estudou até aqui são verificadas pelo compilador. Mas a análise do compilador é **conservadora**: às vezes ele recusa código correto, só porque não consegue provar que é seguro. Além disso, conversar com o hardware ou com bibliotecas em C exige operações que nenhum compilador consegue verificar. Para isso existe o **Rust inseguro** (*unsafe Rust*).

> [!ANALOGIA]
> `unsafe` não desliga o fiscal. É uma **área de acesso restrito** em que você assina um termo: "eu, programador, garanto que estas operações específicas são seguras". O fiscal continua conferindo todo o resto.

## Os cinco superpoderes

Dentro de um bloco `unsafe { }` você pode:

1. Desreferenciar um **ponteiro bruto** (*raw pointer*).
2. Chamar uma **função ou método `unsafe`**.
3. Acessar ou alterar uma **variável estática mutável**.
4. Implementar um **trait `unsafe`**.
5. Acessar campos de uma **`union`**.

Só isso. O borrow checker, a verificação de tipos e todas as outras regras continuam valendo dentro de `unsafe`.

## Ponteiros brutos

`*const T` (somente leitura) e `*mut T` (mutável) são ponteiros sem garantias: podem ser nulos, apontar para memória liberada, ter vários mutáveis ao mesmo tempo. **Criá-los é seguro**; **desreferenciá-los** exige `unsafe`.

```rust
fn main() {
    let mut num = 5;

    let r1 = &raw const num;   // ponteiro bruto de leitura
    let r2 = &raw mut num;     // ponteiro bruto mutável (dois ao mesmo tempo: permitido!)

    unsafe {
        println!("r1 aponta para {}", *r1);
        *r2 = 10;
        println!("agora vale {}", *r2);
    }
}
```

O operador `&raw const`/`&raw mut` cria o ponteiro direto, sem passar por uma referência intermediária. Em código mais antigo você verá `&num as *const i32`.

## Funções `unsafe`

Uma função marcada `unsafe fn` tem **pré-condições** que o compilador não verifica: quem chama precisa garanti-las, e por isso a chamada fica num bloco `unsafe`.

```rust
/// Devolve o elemento sem conferir o índice.
///
/// # Segurança
///
/// `i` precisa ser menor que `v.len()`.
unsafe fn pegar_sem_conferir(v: &[i32], i: usize) -> i32 {
    unsafe { *v.as_ptr().add(i) }
}

fn main() {
    let v = [10, 20, 30];
    // SEGURANÇA: 2 < 3, o tamanho do array.
    let x = unsafe { pegar_sem_conferir(&v, 2) };
    println!("{x}");
}
```

> [!DICA]
> Convenção importante: toda `unsafe fn` documenta suas condições numa seção `# Segurança`, e todo bloco `unsafe` tem um comentário `// SEGURANÇA:` explicando por que as condições foram cumpridas. Revisores procuram exatamente esses blocos.

## Abstração segura sobre código inseguro

O uso mais importante de `unsafe` é construir uma **função segura** cujo interior usa `unsafe` com cuidado. Exemplo: `split_at_mut`, que você usou no nível Médio. Tentando escrever só com código seguro:

```rust,erro
fn dividir_mut(fatia: &mut [i32], meio: usize) -> (&mut [i32], &mut [i32]) {
    let n = fatia.len();
    assert!(meio <= n);
    (&mut fatia[..meio], &mut fatia[meio..])   // erro: dois empréstimos mutáveis de fatia
}

fn main() {}
```

Nós sabemos que as duas partes não se sobrepõem, mas o compilador não. Com `unsafe`:

```rust
use std::slice;

fn dividir_mut(fatia: &mut [i32], meio: usize) -> (&mut [i32], &mut [i32]) {
    let n = fatia.len();
    let p = fatia.as_mut_ptr();
    assert!(meio <= n);   // a garantia que torna o unsafe abaixo correto
    // SEGURANÇA: as duas faixas [0, meio) e [meio, n) estão dentro da fatia e não se sobrepõem.
    unsafe {
        (
            slice::from_raw_parts_mut(p, meio),
            slice::from_raw_parts_mut(p.add(meio), n - meio),
        )
    }
}

fn main() {
    let mut v = vec![1, 2, 3, 4, 5, 6];
    let (a, b) = dividir_mut(&mut v, 3);
    a[0] = 100;
    b[0] = 400;
    println!("{v:?}");
}
```

A função `dividir_mut` é **segura de usar**: nenhuma chamada a ela, com quaisquer argumentos, causa comportamento indefinido. O `assert!` garante a condição de que o `unsafe` depende.

## Chamando código C: FFI

Para chamar funções de outras linguagens, declare-as num bloco `extern`. A interface com C é sempre `unsafe`, porque o Rust não consegue verificar o que o código externo faz:

```rust
unsafe extern "C" {
    fn abs(entrada: i32) -> i32;   // função abs da biblioteca padrão de C
}

fn main() {
    // SEGURANÇA: abs aceita qualquer i32 e não tem outras pré-condições.
    unsafe {
        println!("Valor absoluto de -3 segundo o C: {}", abs(-3));
    }
}
```

Quando você **sabe** que uma função externa é segura para qualquer entrada, pode marcá-la como `safe fn abs(entrada: i32) -> i32;` dentro do bloco, e chamá-la sem `unsafe`. O caminho inverso também existe: `#[unsafe(no_mangle)] pub extern "C" fn` permite que C chame funções Rust.

## Variáveis estáticas

`static` declara uma variável global com endereço fixo e lifetime `'static`. Ler uma `static` imutável é seguro. Uma `static mut` é perigosa: qualquer thread poderia alterá-la ao mesmo tempo (corrida de dados).

```rust
static SAUDACAO: &str = "Olá";        // imutável: seguro
static mut CONTADOR: u32 = 0;

/// # Segurança
/// Chame só de uma thread por vez.
unsafe fn incrementar() {
    unsafe { CONTADOR += 1; }
}

fn main() {
    println!("{SAUDACAO}");
    // SEGURANÇA: este programa tem uma única thread.
    unsafe {
        incrementar();
        incrementar();
        println!("{}", *(&raw const CONTADOR));
    }
}
```

> [!DICA]
> Na prática, prefira alternativas seguras a `static mut`: tipos atômicos (`static CONTADOR: AtomicU32`), `Mutex` dentro de `static`, ou `std::sync::OnceLock` / `LazyLock` para valores inicializados uma vez.

## Traits `unsafe`

Um trait é `unsafe` quando implementá-lo exige promessas que o compilador não verifica. Os exemplos clássicos são `Send` e `Sync`:

```rust,nocheck
struct MeuPonteiro(*mut u8);

// SEGURANÇA: garanto que MeuPonteiro só é usado de forma exclusiva entre threads.
unsafe impl Send for MeuPonteiro {}
```

## Ferramentas: Miri

O [Miri](https://github.com/rust-lang/miri) é um interpretador oficial que executa seu programa (ou seus testes) e detecta comportamento indefinido: ponteiros inválidos, violações de aliasing, leituras de memória não inicializada. Instale com `rustup +nightly component add miri` e rode `cargo +nightly miri test`.

> [!ATENCAO]
> Use `unsafe` só quando for realmente necessário, mantenha os blocos **pequenos**, encapsule-os em funções seguras e documente cada garantia. A imensa maioria dos programas Rust não precisa escrever nenhuma linha de `unsafe`.

> [!RESUMO]
> - `unsafe` libera cinco operações: ponteiros brutos, funções unsafe, `static mut`, traits unsafe e unions.
> - O borrow checker continua ativo; você assume a responsabilidade só por essas operações.
> - Documente com `# Segurança` e `// SEGURANÇA:`.
> - O objetivo é construir abstrações **seguras** sobre um núcleo `unsafe` pequeno e auditado.
> - FFI com `extern "C"`; verificação com Miri.

=== QUIZ ===

@@ Qual destas operações exige `unsafe`?
- [ ] Criar um ponteiro bruto com `&raw const x`
- [x] Desreferenciar um ponteiro bruto
- [ ] Usar `Box::new`
- [ ] Ler uma `static` imutável
> Criar ponteiros brutos é seguro; segui-los até a memória é que exige `unsafe`.

@@ Dentro de um bloco `unsafe`, o borrow checker é desligado?
- [ ] Sim, totalmente
- [x] Não: ele continua verificando as referências normais; `unsafe` só libera cinco operações específicas
- [ ] Só para variáveis `mut`
> Por isso `unsafe` não é um "modo sem regras".

@@ Por que chamar uma função C via `extern "C"` é, por padrão, `unsafe`?
- [ ] Porque C é mais lento
- [x] Porque o compilador do Rust não consegue verificar o que o código externo faz com a memória
- [ ] Porque C não tem tipos
- [ ] Porque `extern` é uma palavra reservada
> Você pode marcar com `safe fn` as funções que sabe serem seguras para qualquer entrada.

@@ O que caracteriza uma "abstração segura" como `split_at_mut`?
- [ ] Não usar `unsafe` em lugar nenhum
- [x] Usar `unsafe` por dentro, mas garantir que nenhuma chamada com quaisquer argumentos cause comportamento indefinido
- [ ] Ser marcada como `unsafe fn`
- [ ] Usar `static mut`
> O `assert!` e a lógica da função garantem as condições de que o `unsafe` interno depende.

@@ Qual ferramenta oficial executa o programa e detecta comportamento indefinido em código `unsafe`?
= Miri | miri | cargo miri
> `cargo +nightly miri test` roda os testes no interpretador Miri.

@@ Qual destes traits precisa de `unsafe impl` para ser implementado manualmente?
- [ ] `Debug`
- [ ] `Clone`
- [x] `Send`
- [ ] `Default`
> `Send` e `Sync` fazem promessas sobre segurança entre threads que o compilador não consegue verificar.
