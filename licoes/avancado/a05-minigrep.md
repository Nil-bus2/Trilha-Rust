Hora de juntar tudo num projeto real: uma versão simples do `grep`, a ferramenta clássica que procura um texto dentro de arquivos. Ao final, você terá um programa de terminal com argumentos, leitura de arquivo, tratamento de erros, testes, variável de ambiente e saída de erro separada. É assim que se organiza um programa de linha de comando em Rust.

```bash
cargo run -- nome poema.txt          # mostra as linhas de poema.txt que contêm "nome"
IGNORAR_CAIXA=1 cargo run -- NOME poema.txt   # sem diferenciar maiúsculas
```

## Passo 1: ler os argumentos

```rust,nocheck
use std::env;

fn main() {
    let args: Vec<String> = env::args().collect();
    dbg!(&args);
}
```

- `env::args()` devolve um **iterador** com os argumentos. `collect()` junta tudo num `Vec<String>`. Aqui a anotação `Vec<String>` é obrigatória: `collect` pode criar vários tipos de coleção.
- `args[0]` é o caminho do próprio programa. Os seus argumentos começam em `args[1]`.

> [!ATENCAO]
> `env::args()` entra em pânico se algum argumento não for Unicode válido. Para aceitar qualquer coisa, existe `env::args_os()`, que devolve `OsString`.

## Passo 2: ler o arquivo

```rust,nocheck
use std::fs;

let conteudo = fs::read_to_string(caminho)
    .expect("Deveria ser possível ler o arquivo");
```

Até aqui tudo funciona, mas o `main` está fazendo coisa demais e usando `expect` para erros do usuário. Hora de refatorar.

## Passo 3: separar responsabilidades

A estrutura recomendada para programas de linha de comando:

1. `main.rs`: lê os argumentos, chama a configuração, chama `run` e trata o erro final. **Pouca lógica**, porque `main` é difícil de testar.
2. `lib.rs`: toda a lógica, testável.

Primeiro, agrupamos a configuração numa struct, com um construtor que devolve `Result` em vez de entrar em pânico:

```rust,nocheck
pub struct Config {
    pub busca: String,
    pub caminho: String,
    pub ignorar_caixa: bool,
}

impl Config {
    pub fn construir(args: &[String]) -> Result<Config, &'static str> {
        if args.len() < 3 {
            return Err("argumentos insuficientes. Uso: minigrep <busca> <arquivo>");
        }
        let busca = args[1].clone();
        let caminho = args[2].clone();
        let ignorar_caixa = std::env::var("IGNORAR_CAIXA").is_ok();
        Ok(Config { busca, caminho, ignorar_caixa })
    }
}
```

> [!PORQUE]
> **Por que `clone()` aqui?** `Config` precisa ser dona dos textos, e `args` é só um empréstimo. Clonar dois textos curtos uma vez na inicialização custa praticamente nada e deixa o código simples. Na lição de iteradores você verá uma versão sem clones.

## Passo 4: a função `run` com erros propagados

```rust,nocheck
use std::error::Error;
use std::fs;

pub fn run(config: Config) -> Result<(), Box<dyn Error>> {
    let conteudo = fs::read_to_string(&config.caminho)?;   // propaga o erro

    let resultados = if config.ignorar_caixa {
        buscar_sem_caixa(&config.busca, &conteudo)
    } else {
        buscar(&config.busca, &conteudo)
    };

    for linha in resultados {
        println!("{linha}");
    }
    Ok(())
}
```

## Passo 5: a busca, guiada por testes

Primeiro o teste, descrevendo o que queremos:

```rust,nocheck
#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn diferencia_caixa() {
        let busca = "duct";
        let texto = "Rust:\nseguro, rápido, productive.\nDuct tape.";
        assert_eq!(vec!["seguro, rápido, productive."], buscar(busca, texto));
    }

    #[test]
    fn ignora_caixa() {
        let busca = "rUsT";
        let texto = "Rust:\nseguro, rápido.\nTrust me.";
        assert_eq!(vec!["Rust:", "Trust me."], buscar_sem_caixa(busca, texto));
    }
}
```

Depois, a implementação:

```rust,lib
pub fn buscar<'a>(busca: &str, conteudo: &'a str) -> Vec<&'a str> {
    let mut resultados = Vec::new();
    for linha in conteudo.lines() {
        if linha.contains(busca) {
            resultados.push(linha);
        }
    }
    resultados
}

pub fn buscar_sem_caixa<'a>(busca: &str, conteudo: &'a str) -> Vec<&'a str> {
    let busca = busca.to_lowercase();
    let mut resultados = Vec::new();
    for linha in conteudo.lines() {
        if linha.to_lowercase().contains(&busca) {
            resultados.push(linha);
        }
    }
    resultados
}
```

Repare no lifetime `'a`: as linhas devolvidas são **fatias de `conteudo`**, então o resultado vale enquanto `conteudo` existir. A busca não precisa viver tanto.

## Passo 6: o `main` final, com erros na saída certa

```rust,nocheck
use std::env;
use std::process;
use minigrep::Config;   // a crate biblioteca tem o mesmo nome do pacote

fn main() {
    let args: Vec<String> = env::args().collect();

    let config = Config::construir(&args).unwrap_or_else(|erro| {
        eprintln!("Problema nos argumentos: {erro}");
        process::exit(1);
    });

    if let Err(e) = minigrep::run(config) {
        eprintln!("Erro na aplicação: {e}");
        process::exit(1);
    }
}
```

| Recurso | Por quê |
| --- | --- |
| `unwrap_or_else(\|erro\| { ... })` | Se der erro, executa a closure em vez de entrar em pânico |
| `eprintln!` | Escreve na **saída de erro** (stderr). Assim, `cargo run -- x a.txt > saida.txt` guarda só os resultados no arquivo, e os erros continuam aparecendo na tela |
| `process::exit(1)` | Encerra com código de saída diferente de zero, sinal universal de "falhou" para scripts e outros programas |
| `if let Err(e) = run(...)` | `run` devolve `()` no sucesso, então só o erro interessa |

## Variáveis de ambiente

`env::var("IGNORAR_CAIXA")` devolve `Result<String, VarError>`. Usamos `.is_ok()` porque só importa **se** a variável existe, não seu valor.

```bash
# Linux/macOS
IGNORAR_CAIXA=1 cargo run -- rust poema.txt
# PowerShell
$Env:IGNORAR_CAIXA=1; cargo run -- rust poema.txt
```

> [!DESAFIO]
> 1) Aceite uma opção `--ignorar-caixa` na linha de comando, com prioridade sobre a variável de ambiente. 2) Mostre o número da linha antes de cada resultado (dica: `lines().enumerate()`). 3) Escreva um teste para o caso de busca sem nenhum resultado.

> [!RESUMO]
> - Lógica em `lib.rs`, `main.rs` pequeno: assim tudo é testável.
> - Configuração com construtor que devolve `Result`; `run` devolve `Result<(), Box<dyn Error>>`.
> - Testes primeiro (TDD), implementação depois.
> - Erros em `eprintln!` (stderr) e `process::exit(1)`.

=== QUIZ ===

@@ Em `env::args().collect()`, o que contém a posição 0 do vetor?
- [ ] O primeiro argumento digitado pelo usuário
- [x] O caminho do próprio programa
- [ ] O nome do arquivo `Cargo.toml`
- [ ] Nada: começa vazio
> Os argumentos do usuário começam no índice 1.

@@ Por que escrever as mensagens de erro com `eprintln!` em vez de `println!`?
- [ ] Porque `eprintln!` é mais rápido
- [x] Para que erros vão para a saída de erro e não se misturem com os resultados redirecionados para arquivo
- [ ] Porque `println!` não aceita textos de erro
- [ ] Para deixar o texto vermelho
> A saída padrão (stdout) e a de erro (stderr) são canais separados.

@@ Por que a lógica fica em `lib.rs` e não em `main.rs`?
- [ ] Porque `main.rs` não pode ter funções
- [x] Porque funções de crates biblioteca podem ser testadas, inclusive por testes de integração
- [ ] Porque o Cargo exige
- [ ] Para compilar mais rápido
> `main` é difícil de testar diretamente. Deixá-la pequena reduz o código sem teste.

@@ Na assinatura `fn buscar<'a>(busca: &str, conteudo: &'a str) -> Vec<&'a str>`, por que só `conteudo` tem `'a`?
- [ ] Por engano; os dois deveriam ter
- [x] Porque as linhas devolvidas são fatias de `conteudo`, não de `busca`
- [ ] Porque `busca` é `'static`
- [ ] Porque `Vec` exige
> A anotação liga o resultado apenas ao parâmetro de onde os dados realmente vêm.

@@ Qual função encerra o programa imediatamente com um código de saída?
= process::exit | std::process::exit | exit
> `std::process::exit(1)` encerra sem desfazer a pilha normalmente; use-a no fim do `main`, depois de mostrar a mensagem.

@@ O que `env::var("X").is_ok()` verifica?
- [ ] Se o valor de X é "ok"
- [x] Se a variável de ambiente X existe (com valor Unicode válido)
- [ ] Se X é verdadeiro
- [ ] Se o programa tem permissão para ler variáveis
> `env::var` devolve `Ok(valor)` quando a variável existe.
