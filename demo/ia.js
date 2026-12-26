/* Conversa livre com a IA. No claude.ai, a IA roda na conta de quem abre a página.
   No site público, a resposta vem do servidor da pasta servidor/, que guarda a chave e o limite por dia.
   Sem nenhum dos dois, a página fica só com as conversas prontas. */
(function (g) {
  "use strict";
  const A = g.Agente, D = g.Documentos, T = g.Demo, $ = (id) => document.getElementById(id);
  // Endereço do servidor no Cloudflare. Vazio: o site público fica só com as conversas prontas.
  const SERVIDOR = location.hostname === "localhost" ? "http://localhost:8787" : "https://hs-despachante-demo.gabryelfreitas04.workers.dev";
  const ERROS = {
    not_granted: "A IA não foi autorizada nesta página. Recarregue para autorizar ou use um dos exemplos.",
    sampling_disabled: "A IA não está disponível para esta conta. Use um dos exemplos.",
    rate_limited: "O limite de uso da IA foi atingido. Aguarde um pouco e tente de novo.",
    session_expired: "Sua sessão no Claude expirou. Entre de novo e tente outra vez.",
    refused: "A IA não respondeu a esta mensagem. Escreva de outro jeito.",
    ocupada: "A IA está com muitos pedidos agora. Aguarde um pouco e tente de novo.",
  };
  // Erros que não adianta repetir: encerram a conversa livre, e as conversas prontas continuam
  const FINAIS = {
    limite: "O limite de testes com a IA de hoje acabou. Os exemplos prontos continuam funcionando.",
    sem_ia: "A conversa com a IA está fora do ar agora. Os exemplos prontos continuam funcionando.",
    longa: "Esta conversa ficou longa demais para a demonstração. Recomece para testar outra.",
  };
  let pedir = null, fim = "", minha = 0, bandeja = [], ctl = null;

  // Campo de escrever, abaixo do que já estiver no rodapé
  function formulario(nota = "", escolhendo = false) {
    const rascunho = $("texto")?.value || "";
    $("caixa-livre")?.remove();
    if (fim) { $("acao").insertAdjacentHTML("beforeend", `<p id="caixa-livre">${T.esc(fim)}</p>`); return; }
    $("acao").insertAdjacentHTML("beforeend", `<div id="caixa-livre" style="display:grid;gap:8px">${nota ? `<p>${T.esc(nota)}</p>` : ""}
      ${escolhendo ? `<div id="escolher-docs">${D.DOCS.map((d) => `<button type="button" data-doc="${d.id}" aria-pressed="${bandeja.includes(d.id)}">${T.esc(d.rotulo)}</button>`).join("")}</div>` : ""}
      <form id="livre"><button type="button" id="anexar" aria-label="Anexar documento de exemplo" aria-expanded="${escolhendo}">${T.CLIPE}</button>
      <textarea id="texto" rows="1" aria-label="Mensagem do cliente" placeholder="${bandeja.length ? bandeja.length + (bandeja.length > 1 ? " documentos" : " documento") + " para enviar" : "Escreva como cliente"}">${T.esc(rascunho)}</textarea><button type="submit" aria-label="Enviar">${T.ENVIAR}</button></form></div>`);
    $("anexar").onclick = () => formulario(nota, !escolhendo);
    $("escolher-docs")?.addEventListener("click", (e) => { const id = e.target.dataset.doc; if (!id) return; bandeja = bandeja.includes(id) ? bandeja.filter((x) => x !== id) : [...bandeja, id]; formulario(nota, true); });
    $("texto").onkeydown = (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); $("livre").requestSubmit(); } };
    $("livre").onsubmit = (e) => { e.preventDefault(); enviar($("texto").value.trim()); };
  }
  function continuar() {
    const pronto = T.estado().status === "aguardando";
    T.rodape(pronto ? '<button type="button" class="b" id="ver-painel">Ver o painel da equipe</button>' : ""); formulario();
    if (document.body.dataset.aba === "chat") $("texto").focus({ preventScroll: true });
  }
  function enviar(texto) {
    if (!texto && !bandeja.length) return;
    if (!T.mensagens().length) minha = T.abrir();
    T.falar("cliente", texto, bandeja); bandeja = [];
    responder();
  }
  async function responder() {
    const vez = minha, regras = T.regras, estado = T.estado(), conversa = T.mensagens();
    T.digitando(); T.mudar(estado);
    try {
      const bruto = await pedir({ regras, estado, conversa }, (ctl = new AbortController()).signal);
      if (!T.vale(vez)) return;
      const r = A.aplicarResposta(estado, bruto, { regras, conversa });
      for (const [i, texto] of r.mensagens.entries()) {
        if (i) { T.digitando(); await T.espera(900); if (!T.vale(vez)) return; }
        T.falar("agente", texto); if (!i) T.mudar(r.estado);
      }
      continuar();
    } catch (e) {
      if (!T.vale(vez) || e?.code === "cancelled") return;
      console.warn("Falha na resposta da IA", e?.code || e);
      document.querySelector(".pontos")?.remove();
      if (FINAIS[e?.code]) {
        if (e.code !== "longa") fim = FINAIS[e.code];
        T.rodape(`<p>${T.esc(FINAIS[e.code])}</p><button type="button" class="b" id="inicio">Voltar ao início</button>`);
        return;
      }
      T.rodape(`<p>${T.esc(ERROS[e?.code] || "A resposta não chegou. Verifique a conexão e tente de novo.")}</p><button type="button" class="b" id="denovo">Tentar de novo</button>`);
      $("denovo").onclick = responder;
    }
  }

  // ---------- de onde vem a resposta ----------
  function peloClaude(ia, limites) {
    return async ({ regras, estado, conversa }, signal) => {
      const ultimo = conversa.findLastIndex((m) => m.de !== "cliente"), docs = conversa.slice(ultimo + 1).flatMap((m) => m.docs || []);
      const comImagem = docs.length > 0 && limites?.images && docs.length <= limites.images.maxCount;
      let prompt = A.montarPrompt({ regras, estado, conversa, imagensAgora: comImagem ? docs.length : 0 });
      if (docs.length && !comImagem) prompt += `\n\nTexto dos documentos que o cliente acabou de enviar:\n${docs.map(D.comoTexto).join("\n\n")}`;
      const opcoes = { cache: false, modelTier: "default", signal };
      if (comImagem) opcoes.images = await Promise.all(docs.map(D.imagem));
      return ia.json(prompt, opcoes);
    };
  }
  async function peloServidor({ regras, estado, conversa }, signal) {
    const valores = Object.fromEntries(regras.filter((r) => r.tipo === "valor").map((r) => [r.id, r.valor]));
    const { status, ficha, documentos, particularidades, duvidas } = estado;
    const r = await fetch(SERVIDOR + "/responder", { method: "POST", signal, headers: { "content-type": "application/json" }, body: JSON.stringify({ valores, estado: { status, ficha, documentos, particularidades, duvidas }, conversa }) });
    const corpo = await r.json();
    if (!r.ok) throw Object.assign(new Error("Resposta " + r.status), { code: corpo.erro });
    return corpo;
  }

  const parar = () => { ctl?.abort(); ctl = null; bandeja = []; };
  // A equipe devolveu a conversa: responde se o cliente ficou sem resposta
  function retomar() { minha = T.abrir(true); if (T.mensagens().at(-1)?.de === "cliente") responder(); else continuar(); }

  (async () => {
    const ia = (await self.claude?.use?.("sample")) ?? null;
    if (ia) pedir = peloClaude(ia, await ia.limits().catch(() => null));
    else if (SERVIDOR && !self.claude && (await (await fetch(SERVIDOR + "/situacao")).json()).disponivel) pedir = peloServidor;
    else return;
    // No site público, as regras em texto ficam só para leitura: o servidor usa as dele
    T.ligar({ convidar: () => formulario(ia ? "Ou escreva do seu jeito, e a IA responde." : "Ou escreva do seu jeito, e a IA responde. Não coloque dados reais."), editaTexto: !!ia, parar, retomar });
  })().catch((e) => console.warn("IA indisponível", e?.code || e));
})(globalThis);
