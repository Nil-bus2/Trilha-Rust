// =====================================================================
// conta.js — login e sincronização com o Supabase.
//
// O resto do app não conversa com o Supabase diretamente: usa só o objeto
// global "Conta" definido aqui. Assim, trocar de provedor no futuro mexe
// em um arquivo só.
//
//   Conta.iniciar()                → restaura a sessão (e conclui o login do GitHub)
//   Conta.aoMudar(f)               → avisa: sessao | saiu | recuperacao | atualizou | online | erro
//   Conta.usuario / Conta.nome     → quem está logado (ou null)
//   Conta.entrar / cadastrar / entrarComGitHub / sair / recuperarSenha / novaSenha
//   Conta.baixarProgresso / enviarProgresso
//   Conta.registrar(evento)        → guarda no histórico (com fila offline)
//   Conta.listarHistorico()        → histórico do servidor + o que está na fila
// =====================================================================
(function () {
  "use strict";

  const cfg = window.TRILHA_CONFIG || {};
  const configurado = Boolean(cfg.supabaseUrl && cfg.supabaseKey && window.supabase);
  let sb = null;
  let sessao = null;
  const ouvintes = [];

  if (configurado) {
    sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, {
      auth: {
        flowType: "pkce",          // o retorno do login vem como ?code=..., sem mexer no #/ do roteador
        persistSession: true,      // continua logado ao fechar e abrir o app
        autoRefreshToken: true,    // renova o token de acesso antes de expirar
        detectSessionInUrl: true,  // conclui sozinho o login do GitHub e os links de e-mail
        storageKey: "trilha-rust-auth"
      }
    });

    // Registrado JÁ na criação do cliente: o Supabase pode avisar durante a
    // inicialização (ex.: PASSWORD_RECOVERY ao abrir o link de nova senha).
    // Atenção: SIGNED_IN também chega quando a sessão salva é restaurada ao
    // abrir o app; quem decide se é um login novo é o app (ver aplicarSessao).
    sb.auth.onAuthStateChange((evento, nova) => {
      const antes = sessao ? sessao.user.id : null;
      sessao = nova;
      const depois = nova ? nova.user.id : null;
      if (evento === "PASSWORD_RECOVERY") emitir({ tipo: "recuperacao" });
      if (antes && !depois) emitir({ tipo: "saiu" });
      else if (depois && depois !== antes) emitir({ tipo: "sessao" });
      else if (evento === "USER_UPDATED") emitir({ tipo: "atualizou" });
    });
  }

  // Avisa o app sobre mudanças. O setTimeout tira o aviso de dentro do
  // onAuthStateChange: o Supabase recomenda não chamar a API lá dentro.
  function emitir(evento) {
    setTimeout(() => ouvintes.forEach(f => { try { f(evento); } catch (e) { console.error(e); } }), 0);
  }

  // Endereço para onde o Supabase devolve o aluno (o próprio app, sem o #/...).
  function enderecoDoApp() {
    return location.origin + location.pathname;
  }

  // Depois do login pelo GitHub ou de um link de e-mail, a barra de endereço
  // fica com ?code=...; limpamos para não reaproveitar um código já usado.
  function limparEndereco() {
    const u = new URL(location.href);
    if (u.searchParams.has("code") || u.searchParams.has("error")) {
      const erro = u.searchParams.get("error_description");
      ["code", "error", "error_code", "error_description"].forEach(p => u.searchParams.delete(p));
      history.replaceState(null, "", u.pathname + u.search + u.hash);
      if (erro) emitir({ tipo: "erro", mensagem: erro });
    }
  }

  function traduzir(erro) {
    const m = (erro && (erro.message || erro.error_description || String(erro))) || "erro desconhecido";
    const mapa = [
      [/invalid login credentials/i, "E-mail ou senha incorretos."],
      [/email not confirmed/i, "Confirme seu e-mail: abra o link que enviamos e depois entre."],
      [/already (been )?registered/i, "Este e-mail já tem conta. Use \"Entrar\" ou \"Esqueci a senha\"."],
      [/password should be at least|weak.?password/i, "Senha fraca: use pelo menos 8 caracteres, misturando letras e números."],
      [/rate limit|too many requests|security purposes/i, "Muitas tentativas seguidas. Espere um minuto e tente de novo."],
      [/unable to validate email|invalid.*email/i, "E-mail inválido."],
      [/failed to fetch|network|load failed/i, "Sem conexão com o servidor. Verifique a internet."],
      [/same.*password|different from the old/i, "A nova senha precisa ser diferente da anterior."]
    ];
    const achado = mapa.find(([re]) => re.test(m));
    return achado ? achado[1] : m;
  }

  function exigirCliente() {
    if (!sb) throw new Error("O login ainda não foi configurado neste site (veja SUPABASE.md).");
  }

  // ---------------------------------------------------- fila offline do histórico
  // Eventos vão primeiro para o localStorage e depois para o servidor.
  // Se estiver sem internet, ficam na fila e são enviados na próxima chance.
  const chaveFila = () => "trilha-rust-fila:" + (sessao ? sessao.user.id : "");
  function lerFila() { try { return JSON.parse(localStorage.getItem(chaveFila())) || []; } catch (e) { return []; } }
  function gravarFila(f) { try { localStorage.setItem(chaveFila(), JSON.stringify(f.slice(-500))); } catch (e) { } }

  let enviandoFila = null;
  async function enviarFila() {
    if (!sb || !sessao || !navigator.onLine) return;
    if (enviandoFila) return enviandoFila;
    enviandoFila = (async () => {
      const fila = lerFila();
      if (!fila.length) return;
      const { error } = await sb.from("historico").insert(fila.map(ev => ({
        tipo: ev.tipo, referencia: ev.referencia, xp: ev.xp, detalhes: ev.detalhes, criado_em: ev.criado_em
      })));
      if (error) throw error;
      // Remove só o que foi enviado (eventos novos podem ter chegado no meio).
      gravarFila(lerFila().slice(fila.length));
    })().catch(e => { console.warn("histórico: envio adiado", e.message); throw e; })
      .then(() => {
        enviandoFila = null;
        // Eventos que chegaram DURANTE o envio ficaram na fila: manda em seguida.
        if (lerFila().length) return enviarFila();
      }, () => { enviandoFila = null; });
    return enviandoFila;
  }

  window.addEventListener("online", () => { enviarFila(); emitir({ tipo: "online" }); });

  // ---------------------------------------------------- API pública
  const Conta = {
    configurado,

    get usuario() { return sessao ? sessao.user : null; },

    get nome() {
      const u = this.usuario;
      if (!u) return "";
      const m = u.user_metadata || {};
      return m.nome || m.full_name || m.user_name || (u.email || "").split("@")[0];
    },

    get avatar() { const u = this.usuario; return u && u.user_metadata ? u.user_metadata.avatar_url || "" : ""; },

    get provedor() { const u = this.usuario; return u && u.app_metadata ? u.app_metadata.provider || "email" : ""; },

    aoMudar(f) { ouvintes.push(f); },

    async iniciar() {
      if (!sb) return null;
      try {
        const { data, error } = await sb.auth.getSession();
        if (error) emitir({ tipo: "erro", mensagem: traduzir(error) });
        sessao = data ? data.session : null;
      } catch (e) {
        sessao = null;
        emitir({ tipo: "erro", mensagem: traduzir(e) });
      }
      limparEndereco();
      enviarFila();
      return this.usuario;
    },

    async entrar(email, senha) {
      exigirCliente();
      const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password: senha });
      if (error) throw new Error(traduzir(error));
    },

    // Devolve true se o Supabase exige confirmar o e-mail antes de entrar.
    async cadastrar(nome, email, senha) {
      exigirCliente();
      const { data, error } = await sb.auth.signUp({
        email: email.trim(),
        password: senha,
        options: { data: { nome: nome.trim() }, emailRedirectTo: enderecoDoApp() }
      });
      if (error) throw new Error(traduzir(error));
      // Com "Confirm email" ligado, o usuário é criado mas ainda sem sessão.
      // Se o e-mail já existia, o Supabase devolve um usuário sem identidades (por segurança, sem erro).
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        throw new Error(traduzir("already registered"));
      }
      return !data.session;
    },

    async entrarComGitHub() {
      exigirCliente();
      const { error } = await sb.auth.signInWithOAuth({ provider: "github", options: { redirectTo: enderecoDoApp() } });
      if (error) throw new Error(traduzir(error));
      // O navegador agora vai para o GitHub e volta para o app com ?code=...
    },

    async recuperarSenha(email) {
      exigirCliente();
      const { error } = await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: enderecoDoApp() });
      if (error) throw new Error(traduzir(error));
    },

    async novaSenha(senha) {
      exigirCliente();
      const { error } = await sb.auth.updateUser({ password: senha });
      if (error) throw new Error(traduzir(error));
    },

    async sair() {
      if (!sb) return;
      await enviarFila();
      await sb.auth.signOut();
      sessao = null;
    },

    async excluirConta() {
      exigirCliente();
      const { error } = await sb.rpc("excluir_minha_conta");
      if (error) throw new Error(traduzir(error));
      try { localStorage.removeItem(chaveFila()); } catch (e) { }
      await sb.auth.signOut().catch(() => { });
      sessao = null;
    },

    // ------------------------------------------------ progresso
    async baixarProgresso() {
      exigirCliente();
      const { data, error } = await sb.from("progresso").select("dados").eq("user_id", sessao.user.id).maybeSingle();
      if (error) throw new Error(traduzir(error));
      return data ? data.dados : null;
    },

    async enviarProgresso(dados) {
      exigirCliente();
      const { error } = await sb.from("progresso").upsert({ user_id: sessao.user.id, dados });
      if (error) throw new Error(traduzir(error));
    },

    // ------------------------------------------------ histórico
    registrar({ tipo, referencia = "", xp = 0, detalhes = {} }) {
      if (!sessao) return;
      const fila = lerFila();
      fila.push({ tipo, referencia, xp: Math.max(0, Math.round(xp)), detalhes, criado_em: new Date().toISOString() });
      gravarFila(fila);
      enviarFila();
    },

    pendentes() { return lerFila().length; },

    async listarHistorico(limite = 300) {
      const fila = lerFila().map(ev => Object.assign({ pendente: true }, ev));
      if (!sb || !sessao) return { eventos: fila.reverse(), offline: true };
      try {
        await enviarFila();
        const { data, error } = await sb.from("historico")
          .select("tipo, referencia, xp, detalhes, criado_em")
          .order("criado_em", { ascending: false })
          .limit(limite);
        if (error) throw error;
        const aindaNaFila = lerFila().map(ev => Object.assign({ pendente: true }, ev)).reverse();
        return { eventos: aindaNaFila.concat(data || []), offline: false };
      } catch (e) {
        return { eventos: fila.reverse(), offline: true, erro: traduzir(e) };
      }
    },

    sincronizarPendentes: enviarFila
  };

  window.Conta = Conta;
})();
