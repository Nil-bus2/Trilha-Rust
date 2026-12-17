// =====================================================================
// sw.js — service worker: é ele que faz o app funcionar offline.
//
// Estratégia:
//  - Na instalação, guarda o "esqueleto" do app (HTML, CSS, JS, ícones).
//  - Lições (.md) são guardadas na primeira vez que forem abertas
//    (ou todas de uma vez pelo botão "Baixar todas" em Ajustes).
//  - Pedidos para outros domínios (o Supabase: login e banco) NUNCA passam
//    pelo cache: vão direto para a rede, sempre com dados atualizados.
//  - Para cada pedido, responde primeiro com a cópia guardada (rápido e
//    offline) e, em paralelo, busca a versão nova na internet para a
//    próxima visita ("stale-while-revalidate").
//
// IMPORTANTE: ao publicar uma atualização, aumente o número da VERSAO
// para que os aparelhos dos alunos baixem os arquivos novos.
// =====================================================================
const VERSAO = "trilha-rust-v5";

const ESQUELETO = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./css/style.css",
  "./js/config.js",
  "./js/vendor/supabase.js",
  "./js/conta.js",
  "./js/curso.js",
  "./js/markdown.js",
  "./js/app.js",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png"
];

self.addEventListener("install", evento => {
  evento.waitUntil(caches.open(VERSAO).then(c => c.addAll(ESQUELETO)));
});

self.addEventListener("activate", evento => {
  // Apaga caches de versões antigas.
  evento.waitUntil(
    caches.keys()
      .then(chaves => Promise.all(chaves.filter(k => k !== VERSAO).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", evento => {
  const req = evento.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;

  evento.respondWith(
    caches.open(VERSAO).then(async cache => {
      const guardada = await cache.match(req, { ignoreSearch: true });
      const daRede = fetch(req)
        .then(resp => { if (resp.ok) cache.put(req, resp.clone()); return resp; })
        .catch(() => guardada);
      return guardada || daRede;
    })
  );
});
