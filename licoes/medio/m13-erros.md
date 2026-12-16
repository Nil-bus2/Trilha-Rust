Erros acontecem: arquivos somem, usuários digitam letras onde deveria haver números, a rede cai. Rust separa os erros em duas categorias e dá a cada uma sua ferramenta. O resultado é um código em que **nenhum erro passa despercebido**.

| Categoria | Ferramenta | Exemplo | Analogia |
| --- | --- | --- | --- |
| **Irrecuperável**: um bug, algo que "nunca deveria acontecer" | `panic!` | Índice fora do vetor | Alarme de incêndio: evacua o prédio |
| **Recuperável**: algo esperado, que o programa pode contornar | `Result<T, E>` | Arquivo não encontrado | Placa de desvio: você escolhe outro caminho |

Rust **não tem exceções**. Isso é uma escolha de projeto: os erros recuperáveis aparecem no **tipo** da função, então quem chama sabe que precisa lidar com eles.

## `panic!`: parar tudo

```rust,panic
fn main() {
    let v = vec![1, 2, 3];
    let i = v.len() + 96;
    println!("{}", v[i]);   // pânico: index out of bounds
}
```

Você também pode causar pânico de propósito:

```rust,panic
fn main() {
    let saldo = -10;
    if saldo < 0 {
        panic!("saldo negativo: {saldo}. Isso nunca deveria acontecer!");
    }
}
```

No pânico, o Rust mostra a mensagem, **desfaz a pilha** (libera a memória de cada função, de dentro para fora) e encerra. Rode com `RUST_BACKTRACE=1 cargo run` para ver o caminho de chamadas que levou ao erro.

## `Result<T, E>`: sucesso ou falha

```rust
enum Result<T, E> {
    Ok(T),    // deu certo, com o valor do tipo T
    Err(E),   // deu errado, com o erro do tipo E
}
```

Como `Option`, `Result` e suas variantes estão sempre disponíveis.

```rust
use std::fs::File;
use std::io::ErrorKind;

fn main() {
    let resultado = File::open("ola.txt");

    let _arquivo = match resultado {
        Ok(arq) => arq,
        Err(erro) => match erro.kind() {
            ErrorKind::NotFound => match File::create("ola.txt") {
                Ok(novo) => novo,
                Err(e) => panic!("não consegui criar o arquivo: {e:?}"),
            },
            outro => panic!("problema ao abrir: {outro:?}"),
        },
    };
    println!("arquivo pronto");
}
```

Funciona, mas é muito aninhado. Veja os atalhos.

## Atalhos: `unwrap` e `expect`

```rust,nocheck
let arq = File::open("ola.txt").unwrap();                      // pânico genérico se der erro
let arq = File::open("ola.txt").expect("ola.txt deve existir"); // pânico com sua mensagem
```

> [!DICA]
> Prefira `expect` a `unwrap` e escreva na mensagem **por que** você acredita que não pode falhar: `.expect("a configuração foi validada na inicialização")`. Quem ler o código ou o erro vai agradecer.

## O operador `?`: propagar o erro

Muitas vezes a função não sabe o que fazer com o erro: quem a chamou sabe. O `?` faz isso por você:

```rust
use std::fs;
use std::io;

fn ler_usuario() -> Result<String, io::Error> {
    let texto = fs::read_to_string("usuario.txt")?; // Err? devolve o erro na hora
    Ok(texto.trim().to_string())                    // Ok: continua normalmente
}

fn main() {
    match ler_usuario() {
        Ok(nome) => println!("Olá, {nome}"),
        Err(e) => println!("Não consegui ler: {e}"),
    }
}
```

O `?` depois de uma expressão `Result` equivale a:

```rust,nocheck
let texto = match fs::read_to_string("usuario.txt") {
    Ok(t) => t,
    Err(e) => return Err(e.into()),   // .into() converte o erro, se necessário
};
```

Regras do `?`:

- Só pode ser usado em funções que **devolvem** `Result` (ou `Option`, ou outro tipo compatível).
- Em funções que devolvem `Option`, `?` em um `None` devolve `None` na hora.
- O erro passa por `From::from`, então um tipo de erro pode ser convertido em outro automaticamente.

```rust,erro
fn main() {
    let n: i32 = "42".parse()?;   // erro: main devolve (), não Result
}
```

### `main` também pode devolver `Result`

```rust
use std::error::Error;

fn main() -> Result<(), Box<dyn Error>> {
    let n: i32 = "42".parse()?;
    let m: f64 = "3.5".parse()?;
    println!("{}", n as f64 + m);
    Ok(())
}
```

`Box<dyn Error>` significa "qualquer tipo de erro". É prático em programas pequenos e em `main`. Se `main` devolver `Err`, o programa termina com código de saída diferente de zero.

### `?` com `Option`

```rust
fn ultimo_char_da_primeira_linha(texto: &str) -> Option<char> {
    texto.lines().next()?.chars().last()
}

fn main() {
    println!("{:?}", ultimo_char_da_primeira_linha("Olá\nmundo")); // Some('á')
    println!("{:?}", ultimo_char_da_primeira_linha(""));           // None
}
```

## Criando seus próprios erros

Para bibliotecas, é comum definir um enum com os erros possíveis:

```rust
use std::fmt;

#[derive(Debug)]
enum ErroIdade {
    NaoNumerico,
    Negativa,
    Absurda(i32),
}

impl fmt::Display for ErroIdade {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            ErroIdade::NaoNumerico => write!(f, "idade precisa ser um número"),
            ErroIdade::Negativa => write!(f, "idade não pode ser negativa"),
            ErroIdade::Absurda(n) => write!(f, "{n} anos? difícil acreditar"),
        }
    }
}

fn ler_idade(texto: &str) -> Result<u8, ErroIdade> {
    let n: i32 = texto.trim().parse().map_err(|_| ErroIdade::NaoNumerico)?;
    if n < 0 { return Err(ErroIdade::Negativa); }
    if n > 150 { return Err(ErroIdade::Absurda(n)); }
    Ok(n as u8)
}

fn main() {
    for t in ["30", "abc", "-1", "999"] {
        match ler_idade(t) {
            Ok(i) => println!("ok: {i}"),
            Err(e) => println!("erro: {e}"),
        }
    }
}
```

`map_err` transforma o erro de um tipo em outro antes de passá-lo adiante com `?`.

## Quando usar `panic!` e quando usar `Result`

| Situação | Escolha |
| --- | --- |
| A falha é esperada e quem chama pode reagir (entrada do usuário, arquivo, rede) | `Result` |
| A falha indica um **bug**: o código chegou a um estado que viola suas próprias regras | `panic!` |
| Exemplos, protótipos e testes | `unwrap`/`expect` são aceitáveis |
| Você sabe mais que o compilador (ex.: um texto fixo que você sabe ser um IP válido) | `expect` explicando o motivo |

### Validação com tipos

Uma técnica poderosa: crie um tipo que **só pode existir válido**. Toda função que recebe esse tipo não precisa conferir de novo.

```rust
pub struct Palpite {
    valor: i32,   // privado: só dá para criar pelo construtor
}

impl Palpite {
    pub fn new(valor: i32) -> Palpite {
        if !(1..=100).contains(&valor) {
            panic!("O palpite deve estar entre 1 e 100, recebeu {valor}.");
        }
        Palpite { valor }
    }
    pub fn valor(&self) -> i32 { self.valor }
}

fn main() {
    let p = Palpite::new(42);
    println!("{}", p.valor());
}
```

> [!RESUMO]
> - `panic!` para bugs; `Result<T, E>` para falhas esperadas.
> - `unwrap`/`expect` transformam erro em pânico; prefira `expect` com uma boa mensagem.
> - `?` devolve o erro na hora (em funções que devolvem `Result` ou `Option`).
> - `main` pode devolver `Result<(), Box<dyn Error>>`.
> - Crie enums de erro e use `map_err` para convertê-los.

=== QUIZ ===

@@ Este programa compila?
```rust
fn dobro(texto: &str) -> i32 {
    let n: i32 = texto.parse()?;
    n * 2
}
fn main() { println!("{}", dobro("4")); }
```
- [ ] Sim, imprime `8`
- [x] Não: `?` só pode ser usado em funções que devolvem `Result` ou `Option`
> A função devolve `i32`. Mude para `-> Result<i32, std::num::ParseIntError>` e devolva `Ok(n * 2)`.

@@ O que o `?` faz quando a expressão é um `Err(e)`?
- [ ] Ignora o erro e continua
- [ ] Entra em pânico
- [x] Sai da função na hora, devolvendo o erro (convertido com `From`) para quem chamou
- [ ] Tenta de novo
> `?` propaga o erro. No caso `Ok(v)`, ele simplesmente entrega `v`.

@@ Qual é a melhor escolha para tratar um arquivo de configuração que o usuário pode ter esquecido de criar?
- [ ] `panic!`
- [ ] `unwrap()`
- [x] Devolver um `Result` e tratar o caso de arquivo ausente
- [ ] Ignorar o erro
> Arquivo ausente é uma falha esperada e recuperável: o programa pode criar um padrão ou avisar o usuário.

@@ O que imprime este programa?
```rust
fn primeiro_par(v: &[i32]) -> Option<i32> {
    let x = v.first()?;
    if x % 2 == 0 { Some(*x) } else { None }
}
fn main() {
    println!("{:?} {:?}", primeiro_par(&[]), primeiro_par(&[4, 1]));
}
```
- [ ] `None None`
- [x] `None Some(4)`
- [ ] Entra em pânico na lista vazia
- [ ] Não compila
> Com a lista vazia, `first()` devolve `None` e o `?` sai da função com `None`.

@@ Qual tipo de retorno de `main` permite usar `?` com erros de tipos diferentes?
- [ ] `()`
- [ ] `Result<(), String>`
- [x] `Result<(), Box<dyn Error>>`
- [ ] `Option<()>`
> `Box<dyn Error>` aceita qualquer tipo que implemente o trait `Error`; o `?` converte automaticamente.

@@ Qual método converte o erro de um `Result` em outro tipo de erro, sem mexer no valor de sucesso?
= map_err | map_err()
> `resultado.map_err(|e| MeuErro::from(e))` é comum antes de um `?`.
