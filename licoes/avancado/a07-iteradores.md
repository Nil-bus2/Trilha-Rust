Um **iterador** entrega os itens de uma sequência, um de cada vez. Em Rust, iteradores são **preguiçosos** e **combináveis**: você monta uma "esteira" de etapas (filtrar, transformar, somar) e nada acontece até alguém pedir o resultado. E tudo isso é tão rápido quanto um laço `for` escrito à mão.

> [!ANALOGIA]
> Uma **esteira de fábrica**: a matéria-prima entra, passa por estações (corta, pinta, embala) e sai do outro lado. As estações não fazem nada até o botão "ligar" ser apertado, que é a etapa final, como `sum` ou `collect`.

## O trait `Iterator`

Todo iterador implementa este trait, que tem um único método obrigatório:

```rust,nocheck
pub trait Iterator {
    type Item;                                   // o tipo dos itens entregues
    fn next(&mut self) -> Option<Self::Item>;    // Some(item) ou None quando acabar
    // ... dezenas de métodos prontos, todos construídos a partir de next
}
```

```rust
fn main() {
    let v = vec![1, 2, 3];
    let mut it = v.iter();          // precisa ser mut: next avança o iterador
    assert_eq!(it.next(), Some(&1));
    assert_eq!(it.next(), Some(&2));
    assert_eq!(it.next(), Some(&3));
    assert_eq!(it.next(), None);
    println!("ok");
}
```

O laço `for` é só uma forma conveniente de chamar `next` até receber `None`.

## Três formas de criar um iterador

| Método | Entrega | O que acontece com a coleção |
| --- | --- | --- |
| `.iter()` | `&T` | Continua intacta |
| `.iter_mut()` | `&mut T` | Pode ser alterada no lugar |
| `.into_iter()` | `T` | É consumida (movida) |

## Adaptadores: as estações da esteira

Adaptadores transformam um iterador em outro. Sozinhos, **não fazem nada**:

```rust
fn main() {
    let v = vec![1, 2, 3];
    v.iter().map(|x| x + 1);   // aviso: unused `Map` that must be used. Nada foi calculado!
}
```

Os mais usados:

| Adaptador | O que faz | Exemplo |
| --- | --- | --- |
| `map(f)` | Transforma cada item | `.map(\|x\| x * 2)` |
| `filter(p)` | Mantém os que passam no teste | `.filter(\|x\| **x > 0)` |
| `filter_map(f)` | Transforma e descarta os `None` | `.filter_map(\|s\| s.parse().ok())` |
| `enumerate()` | Junta o índice: `(i, item)` | `.enumerate()` |
| `zip(outro)` | Anda por dois iteradores juntos | `a.iter().zip(b.iter())` |
| `take(n)` / `skip(n)` | Pega / pula os primeiros n | `.take(3)` |
| `take_while(p)` / `skip_while(p)` | Pega / pula enquanto a condição valer | `.take_while(\|x\| **x < 10)` |
| `chain(outro)` | Emenda um iterador no fim de outro | `a.iter().chain(b.iter())` |
| `rev()` | Inverte a ordem | `(1..=3).rev()` |
| `flat_map(f)` / `flatten()` | Achata sequências de sequências | `.flat_map(\|s\| s.chars())` |
| `peekable()` | Permite espiar o próximo sem consumir | `.peekable()` |

## Consumidores: o botão "ligar"

Consumidores chamam `next` até o fim e produzem um resultado:

| Consumidor | Resultado |
| --- | --- |
| `collect()` | Junta numa coleção: `Vec`, `String`, `HashMap`... |
| `sum()` / `product()` | Soma / produto |
| `count()` | Quantidade de itens |
| `min()` / `max()` | `Option` com o menor / maior |
| `find(p)` | `Option` com o primeiro que passa no teste |
| `any(p)` / `all(p)` | Algum passa? Todos passam? |
| `position(p)` | `Option` com o índice do primeiro que passa |
| `fold(inicial, f)` | Acumula um valor passo a passo |
| `for_each(f)` | Executa algo para cada item |

```rust
use std::collections::HashMap;

fn main() {
    let nums = vec![3, 8, 1, 6, 10, 7];

    let pares_ao_quadrado: Vec<i32> = nums.iter()
        .filter(|n| *n % 2 == 0)     // 8, 6, 10
        .map(|n| n * n)              // 64, 36, 100
        .collect();
    println!("{pares_ao_quadrado:?}");

    let soma: i32 = nums.iter().sum();
    let maior = nums.iter().max();
    let tem_negativo = nums.iter().any(|n| *n < 0);
    let primeiro_maior_que_5 = nums.iter().find(|n| **n > 5);
    println!("{soma} {maior:?} {tem_negativo} {primeiro_maior_que_5:?}");

    let produto = nums.iter().fold(1, |acc, n| acc * n);
    println!("{produto}");

    let frase: String = vec!["rust", "é", "legal"].join(" ");
    let iniciais: String = frase.split(' ').filter_map(|p| p.chars().next()).collect();
    println!("{iniciais}"); // rél

    let tamanhos: HashMap<&str, usize> = ["pera", "uva"].iter().map(|f| (*f, f.len())).collect();
    println!("{tamanhos:?}");
}
```

> [!DICA]
> Quando `collect` não sabe o que criar, informe o tipo na variável (`let v: Vec<_> = ...`) ou com a "turbofish": `.collect::<Vec<_>>()`. O `_` pede ao compilador que deduza o tipo dos itens.

### Os `&` e `*` em `filter`

`iter()` entrega `&i32`, e `filter` passa uma referência ao item, então a closure recebe `&&i32`. Por isso aparecem `**x` ou padrões como `|&&x|`. Uma alternativa limpa é usar `.copied()` antes, que transforma `&i32` em `i32`:

```rust
fn main() {
    let v = vec![1, 5, 8, 12];
    let grandes: Vec<i32> = v.iter().copied().filter(|x| *x > 4).collect();
    println!("{grandes:?}");
}
```

## Criando seu próprio iterador

Implemente `Iterator` com o tipo `Item` e o método `next`; todos os outros métodos vêm de graça:

```rust
struct Contagem { n: u32 }

impl Iterator for Contagem {
    type Item = u32;
    fn next(&mut self) -> Option<u32> {
        if self.n < 5 {
            self.n += 1;
            Some(self.n)
        } else {
            None
        }
    }
}

fn main() {
    let total: u32 = Contagem { n: 0 }
        .zip(Contagem { n: 0 }.skip(1))  // (1,2) (2,3) (3,4) (4,5)
        .map(|(a, b)| a * b)             // 2 6 12 20
        .filter(|x| x % 3 == 0)          // 6 12
        .sum();
    println!("{total}");                 // 18
}
```

## Melhorando o minigrep

Com iteradores, `Config::construir` pode tomar posse dos argumentos em vez de cloná-los, e a busca vira uma linha:

```rust,nocheck
impl Config {
    pub fn construir(mut args: impl Iterator<Item = String>) -> Result<Config, &'static str> {
        args.next();                                   // pula o nome do programa
        let busca = args.next().ok_or("faltou o texto a buscar")?;
        let caminho = args.next().ok_or("faltou o caminho do arquivo")?;
        Ok(Config { busca, caminho, ignorar_caixa: std::env::var("IGNORAR_CAIXA").is_ok() })
    }
}

pub fn buscar<'a>(busca: &str, conteudo: &'a str) -> Vec<&'a str> {
    conteudo.lines().filter(|linha| linha.contains(busca)).collect()
}

// e no main: Config::construir(env::args())
```

## Desempenho: abstração de custo zero

Iteradores encadeados são compilados para o mesmo código de máquina (às vezes melhor) que um laço manual. O compilador elimina as etapas intermediárias, pode remover a verificação de limites e até "desenrolar" laços. Isso é o que o Rust chama de **abstração de custo zero**: você escreve código de alto nível e paga o preço de código de baixo nível.

> [!RESUMO]
> - `Iterator` exige só `next() -> Option<Item>`.
> - `iter()`, `iter_mut()` e `into_iter()` emprestam, emprestam mutável ou consomem.
> - Adaptadores (`map`, `filter`...) são preguiçosos; consumidores (`collect`, `sum`...) executam.
> - `collect` precisa saber o tipo de destino.
> - Iteradores são tão rápidos quanto laços manuais.

=== QUIZ ===

@@ O que imprime este programa?
```rust
fn main() {
    let v = vec![1, 2, 3, 4, 5, 6];
    let s: i32 = v.iter().filter(|x| **x % 2 == 1).map(|x| x * 10).sum();
    println!("{s}");
}
```
- [ ] `210`
- [x] `90`
- [ ] `120`
- [ ] `9`
> Ímpares: 1, 3, 5. Vezes 10: 10, 30, 50. Soma: 90.

@@ O que acontece nesta linha?
```rust
fn main() {
    let v = vec![1, 2, 3];
    v.iter().map(|x| { println!("{x}"); x * 2 });
}
```
- [ ] Imprime 1, 2 e 3
- [x] Nada é impresso: adaptadores são preguiçosos e nenhum consumidor foi chamado
- [ ] Não compila
> O compilador avisa que o `Map` não foi usado. Seria preciso um consumidor como `collect` ou `for_each`.

@@ Qual é o único método obrigatório ao implementar `Iterator`?
= next | next()
> Todos os outros métodos (`map`, `filter`, `sum`...) têm implementação padrão baseada em `next`.

@@ Qual método cria um iterador que entrega os itens por valor e consome a coleção?
- [ ] `iter()`
- [ ] `iter_mut()`
- [x] `into_iter()`
- [ ] `drain_ref()`
> `into_iter()` move os itens para fora; a coleção não pode ser usada depois.

@@ Por que este código não compila?
```rust
fn main() {
    let v = vec![1, 2, 3];
    let dobro = v.iter().map(|x| x * 2).collect();
}
```
- [ ] Porque `map` não aceita closures
- [x] Porque `collect` não sabe que coleção criar; falta o tipo, como `Vec<i32>`
- [ ] Porque `v` não é `mut`
- [ ] Porque `iter` consome o vetor
> Escreva `let dobro: Vec<i32> = ...` ou `.collect::<Vec<_>>()`.

@@ O que `fold(0, |acc, x| acc + x)` faz?
- [ ] Dobra o vetor ao meio
- [x] Acumula os itens a partir de 0, somando cada um ao acumulador
- [ ] Devolve o primeiro item maior que 0
- [ ] Ordena os itens
> `fold` começa com um valor inicial e o atualiza a cada item. Neste caso, equivale a `sum()`.
