// Simulador do supabase-js v2 para os testes. Mesma API usada pelo conta.js.
// O "servidor" fica fora do navegador (window.__srv, exposto pelo Playwright),
// para que duas abas/contextos diferentes compartilhem as mesmas contas.
(function () {
  const srv = (op, dados) => window.__srv(op, dados || {});
  function criarCliente(url, chave, opcoes) {
    const auth = opcoes.auth || {};
    const CH = auth.storageKey || "sb-auth";
    let sessao = null;
    const ouvintes = [];
    const notificar = (ev, s) => ouvintes.forEach(f => f(ev, s));
    const salvar = s => { sessao = s; if (s) localStorage.setItem(CH, JSON.stringify(s)); else localStorage.removeItem(CH); };

    const pronto = (async () => {
      const u = new URL(location.href);
      const code = u.searchParams.get("code");
      if (code && auth.detectSessionInUrl) {
        const r = await srv("trocarCodigo", { code });
        if (r.erro) return;
        salvar(r.sessao);
        setTimeout(() => notificar(r.tipo === "recovery" ? "PASSWORD_RECOVERY" : "SIGNED_IN", r.sessao), 0);
        return;
      }
      try { sessao = JSON.parse(localStorage.getItem(CH)); } catch (e) { sessao = null; }
      if (sessao) {
        const r = await srv("validarSessao", { token: sessao.access_token });
        if (r.erro) { salvar(null); return; }
        notificar("SIGNED_IN", sessao);          // como o real: restaurar também avisa SIGNED_IN
      }
    })();

    const resp = (r, extra) => r.erro ? { data: extra || { user: null, session: null }, error: { message: r.erro } } : null;

    const cliente = {
      auth: {
        async getSession() { await pronto; return { data: { session: sessao }, error: null }; },
        onAuthStateChange(cb) {
          ouvintes.push(cb);
          pronto.then(() => cb("INITIAL_SESSION", sessao));
          return { data: { subscription: { unsubscribe() { } } } };
        },
        async signInWithPassword({ email, password }) {
          await pronto;
          const r = await srv("entrar", { email, password });
          if (r.erro) return resp(r);
          salvar(r.sessao); notificar("SIGNED_IN", r.sessao);
          return { data: { user: r.sessao.user, session: r.sessao }, error: null };
        },
        async signUp({ email, password, options }) {
          const r = await srv("cadastrar", { email, password, nome: options.data.nome, redirect: options.emailRedirectTo });
          if (r.erro) return resp(r);
          if (r.sessao) { salvar(r.sessao); notificar("SIGNED_IN", r.sessao); }
          return { data: { user: r.user, session: r.sessao || null }, error: null };
        },
        async signInWithOAuth({ provider, options }) {
          const r = await srv("oauthIniciar", { provider, redirect: options.redirectTo });
          // o real redireciona para o GitHub e volta com ?code=...
          setTimeout(() => { location.href = options.redirectTo + "?code=" + r.code; }, 10);
          return { data: { provider, url: "https://github.com/login/oauth/authorize" }, error: null };
        },
        async resetPasswordForEmail(email, { redirectTo }) {
          const r = await srv("recuperar", { email, redirect: redirectTo });
          return { data: {}, error: r.erro ? { message: r.erro } : null };
        },
        async updateUser({ password }) {
          const r = await srv("novaSenha", { token: sessao && sessao.access_token, password });
          if (r.erro) return resp(r);
          notificar("USER_UPDATED", sessao);
          return { data: { user: sessao.user }, error: null };
        },
        async signOut() { salvar(null); notificar("SIGNED_OUT", null); return { error: null }; }
      },
      from(tabela) {
        const q = { tabela, filtros: [], ordem: null, limite: null, op: "select" };
        const b = {
          select(c) { if (q.op === "select") q.colunas = c; return b; },
          eq(c, v) { q.filtros.push([c, v]); return b; },
          order(c, o) { q.ordem = [c, o && o.ascending]; return b; },
          limit(n) { q.limite = n; return b; },
          maybeSingle() { q.unico = true; return b; },
          upsert(linha) { q.op = "upsert"; q.linha = linha; return b; },
          insert(linhas) { q.op = "insert"; q.linhas = Array.isArray(linhas) ? linhas : [linhas]; return b; },
          then(ok, falha) {
            return srv("query", Object.assign({ token: sessao && sessao.access_token }, q))
              .then(r => r.erro ? { data: null, error: { message: r.erro } } : { data: r.data, error: null })
              .then(ok, falha);
          }
        };
        return b;
      },
      async rpc(nome) {
        const r = await srv("rpc", { nome, token: sessao && sessao.access_token });
        return r.erro ? { data: null, error: { message: r.erro } } : { data: null, error: null };
      }
    };
    return cliente;
  }
  window.supabase = { createClient: criarCliente };
})();
