/* Tela da demonstração: a conversa do cliente de um lado e o painel da equipe do outro (no celular, em duas abas).
   As conversas prontas ficam em roteiro.js. A conversa livre com a IA fica em ia.js. */
(function (g) {
  "use strict";
  const A = g.Agente, D = g.Documentos, { CONVERSAS, aplicar } = g.Roteiro, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const CLIPE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11.500 12.500 20a5.500 5.500 0 0 1-8-8L13 3.700a3.700 3.700 0 0 1 5.300 5.300L10 17.300a1.800 1.800 0 0 1-2.600-2.600L15 7"/></svg>';
  const ENVIAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 5l7 7-7 7"/></svg>';
  const regras = A.REGRAS_INICIAIS.map((r) => ({ ...r }));
  const preencher = (t) => t.replace(/\{(\w+)\}/g, (_, id) => A.moeda(regras.find((r) => r.id === id).valor)).replace(/R\$ /g, "R$\u00a0"); // sem quebrar o valor no fim da linha

  let corrida = 0, conversa = null, passo = 0, faladas = 0, respondendo = false, estado, mensagens, vistos = {}, empilhou = false;
  let livre = null; // conversa com a IA, preenchida por ia.js

  // ---------- conversa ----------
  const descer = () => { $("msgs").scrollTop = $("msgs").scrollHeight; };
  function falar(de, texto, docs = []) {
    document.querySelector(".pontos")?.remove();
    mensagens.push({ de, texto, docs });
    const fotos = docs.length ? `<div class="fotos">${docs.map((id) => `<figure><img src="${D.miniatura(id)}" ${D.medidas(id)} alt=""><figcaption>${esc(D.achar(id).rotulo)}</figcaption></figure>`).join("")}</div>` : "";
    $("msgs").insertAdjacentHTML("beforeend", `<div class="m ${de} surge">${de === "atendente" ? "<small>Equipe</small>" : ""}${fotos}${esc(texto)}</div>`);
    descer(); setTimeout(descer, 120);
  }
  function avisar(texto) { document.querySelector(".pontos")?.remove(); $("msgs").insertAdjacentHTML("beforeend", `<p class="aviso">${esc(texto)}</p>`); descer(); }
  function rodape(html, classe = "") { $("acao").className = classe; $("acao").innerHTML = html; descer(); }
  function digitando() {
    document.querySelector(".pontos")?.remove();
    $("msgs").insertAdjacentHTML("beforeend", '<div class="pontos" aria-hidden="true"><i></i><i></i><i></i></div>');
    rodape("<p>O assistente está escrevendo…</p>");
  }

  function inicio() {
    corrida++; conversa = null; respondendo = false; mensagens = []; estado = A.estadoInicial(); vistos = {};
    livre?.parar();
    $("recomecar").hidden = true; $("texto-humano").value = "";
    $("msgs").innerHTML = '<p class="convite">Você é o cliente.<br>O que quer resolver?</p>';
    rodape(`<div class="exemplos">${CONVERSAS.map((c, i) => `<button type="button" data-i="${i}">${esc(c.chamada)}</button>`).join("")}</div>
      ${livre ? "" : "<p>Conversas de exemplo. No sistema, quem responde é a IA.</p>"}`);
    livre?.convidar();
    aba("chat"); painel(); $("msgs").scrollTop = 0;
  }
  function abrir(manter) {
    corrida++; if (!manter) $("msgs").innerHTML = ""; $("recomecar").hidden = false;
    // O botão de voltar do celular também recomeça
    if (!empilhou) try { history.pushState({ demo: 1 }, ""); empilhou = true; } catch {}
    return corrida;
  }
  const voltar = () => (empilhou ? history.back() : inicio());
  addEventListener("popstate", () => { empilhou = false; inicio(); });

  function comecar(i) { abrir(); conversa = CONVERSAS[i]; passo = 0; enviar(); }
  function enviar() {
    const p = conversa.passos[passo];
    falar("cliente", p.cliente, p.docs); faladas = 0; responder();
  }
  async function responder() {
    const minha = corrida, p = conversa.passos[passo];
    respondendo = true; rodape("");
    while (faladas < p.agente.length) {
      await espera(faladas ? 350 : 450); if (minha !== corrida) return;
      digitando(); painel();
      await espera(p.docs && !faladas ? 1600 : 1000); if (minha !== corrida) return;
      falar("agente", preencher(p.agente[faladas]));
      if (!faladas) { estado = { ...aplicar(estado, conversa, passo, preencher), ...(p.agente.length > 1 ? { status: "agente" } : {}) }; painel(); }
      faladas++;
    }
    respondendo = false; passo++;
    if (passo === conversa.passos.length) estado = { ...estado, status: "aguardando" };
    painel(); vez();
  }
  function vez() {
    const p = conversa.passos[passo], n = p?.docs?.length;
    if (p) rodape(`<p>Toque para responder como o cliente</p><button type="button" class="resposta" id="proxima"><span class="campo">${n ? CLIPE : ""}<span>${esc(p.cliente)}</span></span><span class="ir">${ENVIAR}</span></button>`, passo === 1 ? "primeira" : "");
    else rodape('<p>Pronto! Agora é com a equipe.</p><button type="button" class="b" id="ver-painel">Ver o painel da equipe</button><button type="button" class="b" id="outro">Ver outro exemplo</button>');
    if (document.body.dataset.aba === "chat") $("acao").querySelector("button")?.focus({ preventScroll: true });
  }

  // ---------- painel ----------
  function painel() {
    const { ficha, documentos, particularidades, duvidas, travas, status, resumo } = estado, comecou = mensagens.length > 0;
    const p = A.conferirPlaca(ficha.placa), antiga = p.ok && p.padrao === "antigo";
    // Marca de amarelo o que acabou de entrar
    const agora = {}, novo = (k, v) => { agora[k] = v; return comecou && vistos[k] !== v ? ' class="novo"' : ""; };
    $("estado").textContent = { agente: comecou ? "O assistente está atendendo" : "Nenhuma conversa ainda", aguardando: "Pronto, esperando a equipe", humano: "A equipe assumiu a conversa" }[status];
    $("presenca").textContent = status === "humano" ? "Equipe na conversa" : "Assistente virtual";
    $("assumir").hidden = !comecou; $("assumir").innerHTML = status === "humano" ? 'Devolver <span class="so-grande">ao assistente</span>' : "Assumir conversa";
    $("humano").hidden = status !== "humano";
    const campos = A.CAMPOS.filter(([k]) => ficha[k] && k !== "placa" && k !== "veiculo");
    const lista = (titulo, itens, classe = "") => (itens.length ? `<div><h3>${titulo}</h3><ul class="notas ${classe}">${itens.map((i) => `<li>${esc(i)}</li>`).join("")}</ul></div>` : "");
    const pronto = status !== "agente" && resumo;
    $("ficha").innerHTML = `
      ${pronto ? `<div id="resumo"><h3>Resumo para a equipe</h3><p>${esc(resumo)}</p>${duvidas.length ? `<ul>${duvidas.map((d) => `<li>${esc(d)}</li>`).join("")}</ul>` : "<br>"}<button type="button" id="copiar">Copiar resumo</button></div>` : ""}
      <div class="carro"><div class="placa ${ficha.placa ? "" : "vazia"} ${antiga ? "antiga" : ""}"><i>BRASIL</i><strong>${esc(!ficha.placa ? "– – –" : antiga ? p.placa.slice(0, 3) + "-" + p.placa.slice(3) : p.placa)}</strong></div>
        <div><b>${ficha.veiculo ? `<span${novo("veiculo", ficha.veiculo)}>${esc(ficha.veiculo)}</span>` : ficha.placa ? "Modelo não informado" : "Veículo ainda não informado"}</b><small>${ficha.placa ? (p.ok ? "" : "Placa fora do formato, conferir com o cliente") : ficha.veiculo ? "Ainda sem placa" : "A placa aparece aqui durante a conversa."}</small></div></div>
      <div class="cols">
        <div><h3>Dados coletados</h3>${campos.length ? `<dl>${campos.map(([k, r]) => `<div><dt>${r}</dt><dd><span${novo(k, ficha[k])}>${esc(ficha[k])}</span></dd></div>`).join("")}</dl>` : '<p class="vazio">O assistente preenche durante a conversa.</p>'}</div>
        <div><h3>Documentos</h3>${documentos.length ? `<ul class="docs">${documentos.map((d) => `<li>${esc(d.nome)}<em class="${d.situacao === "recebido" ? "" : "falta"}"><span${novo("doc " + d.nome, d.situacao)}>${d.situacao === "recebido" ? "Recebido" : "Pendente"}</span></em></li>`).join("")}</ul>` : '<p class="vazio">Nenhum documento pedido ainda.</p>'}</div>
        ${lista("Atenção", particularidades)}${pronto ? "" : lista("Para a equipe fazer", duvidas)}${lista("Bloqueado antes de chegar ao cliente", travas, "trava")}
      </div>`;
    // Na aba do celular: um ponto quando algo entrou, e "1" quando há cliente esperando a equipe
    const mudou = Object.keys(agora).some((k) => vistos[k] !== agora[k]), aviso = $("aviso-painel");
    aviso.textContent = status === "aguardando" ? "1" : "";
    aviso.hidden = status !== "aguardando" && (!comecou || status === "humano" || document.body.dataset.aba === "painel" || (aviso.hidden && !mudou));
    vistos = agora;
  }
  function desenharRegras() {
    const etiqueta = { confirmar: '<em class="c">A confirmar.</em>', cliente: "<em>Confirmado por vocês.</em>", fonte: "<em>Fonte oficial.</em>", escopo: "" }, valor = (r) => r.tipo === "valor";
    const item = (r) => `<div class="regra">${valor(r) ? `<label for="r-${r.id}">${esc(r.rotulo)}</label><input id="r-${r.id}" data-id="${r.id}" inputmode="decimal" value="${esc(A.moeda(r.valor))}">`
      : livre?.editaTexto ? `<label for="r-${r.id}">${esc(r.rotulo)}</label><textarea id="r-${r.id}" data-id="${r.id}" rows="2">${esc(r.valor)}</textarea>` : `<h3>${esc(r.rotulo)}</h3><p>${esc(r.valor)}.</p>`}<small>${etiqueta[r.situacao]} ${esc(r.nota)}</small></div>`;
    $("regras").innerHTML = `<p class="vazio">Mude um valor e comece uma conversa: o assistente passa a usar o novo.</p>${regras.filter(valor).map(item).join("")}${regras.filter((r) => !valor(r)).map(item).join("")}`;
  }

  // ---------- equipe assume ----------
  function assumir() {
    corrida++;
    const nome = (estado.ficha.nome_cliente || "").split(" ")[0];
    estado = { ...estado, status: "humano" };
    avisar("A equipe assumiu a conversa. O assistente parou de responder.");
    $("texto-humano").value = `Oi${nome ? ", " + nome : ""}! Aqui é da equipe do HS Despachante. Já li a conversa e continuo daqui.`;
    livre?.parar(); rodape("<p>A equipe responde pelo painel.</p>"); painel(); $("texto-humano").focus({ preventScroll: true });
  }
  function devolver() {
    corrida++;
    estado = { ...estado, status: !conversa ? "agente" : passo < conversa.passos.length ? "agente" : "aguardando" };
    avisar("O assistente voltou a atender."); painel();
    if (!conversa) livre.retomar(); else if (respondendo) responder(); else vez();
  }

  // ---------- eventos ----------
  function aba(qual) {
    document.body.dataset.aba = qual;
    for (const q of ["chat", "painel"]) $("aba-" + q).setAttribute("aria-selected", q === qual);
    if (qual === "chat") descer(); else if (estado.status !== "aguardando") $("aviso-painel").hidden = true;
  }
  function sub(qual) { for (const q of ["ficha", "regras"]) { $(q).hidden = q !== qual; $("sub-" + q).setAttribute("aria-selected", q === qual); } }
  $("aba-chat").onclick = () => aba("chat"); $("aba-painel").onclick = () => aba("painel");
  $("sub-ficha").onclick = () => sub("ficha"); $("sub-regras").onclick = () => sub("regras");
  $("recomecar").onclick = voltar;
  $("assumir").onclick = () => (estado.status === "humano" ? devolver() : assumir());
  $("acao").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.i) comecar(+b.dataset.i);
    else if (b.id === "proxima") enviar();
    else if (b.id === "outro" || b.id === "inicio") voltar();
    else if (b.id === "ver-painel") { sub("ficha"); aba("painel"); $("ficha").scrollTop = 0; }
  });
  $("humano").onsubmit = (e) => { e.preventDefault(); const t = $("texto-humano").value.trim(); if (!t) return; $("texto-humano").value = ""; falar("atendente", t); aba("chat"); };
  $("texto-humano").onkeydown = (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); $("humano").requestSubmit(); } };
  $("ficha").onclick = async (e) => { if (e.target.id !== "copiar") return; try { await navigator.clipboard.writeText(A.resumoParaEquipe(estado)); e.target.textContent = "Copiado"; } catch { e.target.textContent = "Não foi possível copiar"; } };
  $("regras").addEventListener("change", (e) => {
    const r = regras.find((x) => x.id === e.target.dataset.id); if (!r) return;
    if (r.tipo === "valor") {
      const n = parseFloat(e.target.value.replace(/[^\d,.]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."));
      if (n > 0) r.valor = n;
      e.target.value = A.moeda(r.valor);
    } else if (e.target.value.trim()) r.valor = e.target.value.trim(); else e.target.value = r.valor;
  });

  g.Demo = { esc, espera, CLIPE, ENVIAR, regras, falar, digitando, abrir, rodape, vale: (n) => n === corrida, mensagens: () => mensagens, estado: () => estado, mudar: (e) => { estado = e; painel(); },
    ligar: (l) => { livre = l; desenharRegras(); if (!mensagens.length) inicio(); } };
  desenharRegras(); inicio();
  document.fonts?.ready.then(() => D.limpar());
})(globalThis);
