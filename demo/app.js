/* Tela da demonstração: celular do cliente, fila de atendimentos e painel da equipe.
   Seis conversas prontas (roteiro.js). Quando a página roda no Claude, aparece também a conversa livre com IA. */
(function () {
  "use strict";
  const A = Agente, D = Documentos, R = Roteiro, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const relogio = (t) => new Date(t).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const pequena = matchMedia("(max-width:860px)");

  const COR = { camila: "#a8326e", diego: "#1f6f8b", helena: "#6a4bb0", renato: "#b3541e", sonia: "#2f7a4d", paulo: "#4a5a78", livre: "#0b45b5" };
  const STATUS = { agente: "Com o agente", aguardando: "Esperando a equipe", humano: "Com a equipe" };
  const LIVRE = { id: "livre", nome: "Você", servico: "Conversa livre", chamada: "Escrever do meu jeito", ia: true };
  const SUGESTOES = ["Comprei um carro e quero passar para o meu nome", "Quanto custa a transferência?", "Perdi o recibo do meu carro"];
  const PEDIDOS = [
    ["Conversa sem parecer formulário", "Pergunta aos poucos, entende o contexto e não pede de novo o que o cliente já respondeu.", "paulo", "Ver com o Paulo"],
    ["Lê os documentos", "Tira placa, Renavam, CPF e CNPJ da foto ou do PDF e compara os nomes entre eles.", "camila", "Ver com a Camila"],
    ["Só fala valor da sua tabela", "Se o caso foge da tabela ou o cliente pede desconto, quem confirma é a equipe.", "diego", "Ver com o Diego"],
    ["Percebe quando o caso é diferente", "Empresa vendendo, financiamento, nome trocado, outro estado: pede o que falta e avisa a equipe.", "helena", "Ver com a Helena"],
    ["Separa os serviços sozinho", "Transferência, primeiro emplacamento, consulta de débitos e 2ª via de CRV.", "renato", "Ver com o Renato"],
    ["Entrega o atendimento pronto", "Resumo, documentos recebidos, o que falta e o motivo do encaminhamento, em uma tela só.", "diego", "Ver o caso do Diego", true],
    ["Fica quieto quando a equipe assume", "O atendente entra na mesma conversa, com o histórico, e o agente para de responder.", "sonia", "Ver o caso da Sônia", true],
    ["Você muda as regras", "Valores, documentos e prazos ficam em uma tabela que a sua equipe atualiza.", "regras", "Abrir a tabela"],
  ];
  const ERROS = {
    not_granted: "A IA não foi autorizada nesta página. Recarregue para autorizar ou escolha uma das conversas prontas.",
    sampling_disabled: "A IA não está disponível para esta conta. Escolha uma das conversas prontas.",
    rate_limited: "O limite de uso da IA foi atingido. Aguarde um pouco e tente de novo.",
    session_expired: "Sua sessão no Claude expirou. Entre de novo e tente outra vez.",
    refused: "A IA não respondeu a esta mensagem. Tente escrever de outro jeito.",
  };

  const regras = A.REGRAS_INICIAIS.map((r) => ({ ...r }));
  const cenas = [...R.CENAS], ats = {};
  let atual = null, ia = null, limites = null, bandeja = [], sozinho = 0, focar = false, novidades = 0, pintado = "";

  // ---------- atendimentos ----------
  const novoAtendimento = (cena) => ({ id: cena.id, cena, conversa: [], estado: A.estadoInicial(), passo: null, veiculo: null, imagens: {}, usadas: [], run: 0, resto: [],
    ocupado: false, falha: null, respondeu: false, tocada: false, visto: 0, novos: new Set() });
  const falar = (at, de, texto, docs, hora = Date.now()) => at.conversa.push({ de, texto, docs, hora });
  const passoAtual = (at) => (at.passo ? at.cena.nos[at.passo] : null);
  const falaDaEquipe = (at) => (passoAtual(at)?.fim ? at.cena.humano(at.estado.ficha) : R.HUMANO_PADRAO);

  // Guarda o resultado de um passo e marca o que mudou, para o painel destacar
  function gravar(at, estado, no) {
    const antes = at.estado;
    for (const [k] of A.CAMPOS) if (estado.ficha[k] && estado.ficha[k] !== antes.ficha[k]) at.novos.add(k);
    for (const d of estado.documentos) if (!antes.documentos.some((x) => x.nome === d.nome && x.situacao === d.situacao)) at.novos.add("doc:" + d.nome);
    for (const l of ["particularidades", "duvidas"]) for (const t of estado[l]) if (!antes[l].includes(t)) at.novos.add("nota:" + t);
    if (at === atual) novidades += at.novos.size;
    if (no?.v) at.veiculo = no.v;
    for (const [nome, v] of Object.entries(no?.d || {})) if (Array.isArray(v)) at.imagens[nome] = v[2];
    at.estado = estado;
  }

  // Deixa um atendimento adiantado, para a fila não começar vazia
  function adiantar(id, passos, minutos, comEquipe) {
    const cena = cenas.find((c) => c.id === id), at = (ats[id] = novoAtendimento(cena));
    let hora = Date.now() - minutos * 60000, chave = "inicio";
    const passa = () => (hora += 35000);
    falar(at, "cliente", cena.abertura, [], hora);
    for (let i = 0; ; i++) {
      const no = cena.nos[chave], r = R.aplicar(at.estado, no, { regras, conversa: at.conversa });
      passa(); r.mensagens.forEach((t) => falar(at, "agente", t, [], hora));
      gravar(at, r.estado, no); at.passo = chave;
      if (no.fim || i >= passos) break;
      passa(); falar(at, "cliente", no.op[0].t, no.op[0].docs, hora); chave = no.op[0].vai;
    }
    if (comEquipe) {
      at.estado = { ...at.estado, status: "humano" }; at.respondeu = true;
      falar(at, "aviso", "A equipe assumiu a conversa. O agente parou de responder", [], hora);
      passa(); falar(at, "atendente", cena.humano(at.estado.ficha), [], hora);
      passa(); falar(at, "cliente", cena.fecho(at.estado.ficha), [], hora);
    }
    at.fim = !!cena.nos[at.passo].fim; at.novos.clear(); at.visto = at.conversa.length;
  }

  // ---------- respostas prontas ----------
  const vivo = (at, run) => ats[at.id] === at && at.run === run;
  async function responder(at, no, chave) {
    const run = ++at.run, r = R.aplicar(at.estado, no, { regras, conversa: at.conversa });
    const leu = at.conversa.at(-1)?.docs?.length;
    at.resto = r.mensagens.map((texto, i) => () => {
      if (!i) gravar(at, { ...r.estado, status: "agente" }, no);
      falar(at, "agente", texto);
      if (i === r.mensagens.length - 1) { at.estado = r.estado; if (chave) at.passo = chave; if (no.fim && !chave) at.passo = null; at.fim = !!no.fim; }
    });
    at.ocupado = true; desenhar();
    for (let i = 0; at.resto.length; i++) {
      await espera(i ? Math.min(1900, 700 + r.mensagens[i].length * 7) : leu ? 2300 : 1250);
      if (!vivo(at, run)) return;
      at.resto.shift()(); at.ocupado = at.resto.length > 0; desenhar();
    }
  }
  function clienteDiz(at, texto, docs = []) { at.tocada = true; at.falha = null; falar(at, "cliente", texto, docs); }
  function escolher(at, o) { clienteDiz(at, o.t, o.docs); return responder(at, at.cena.nos[o.vai], o.vai); }

  // ---------- conversa livre com IA ----------
  async function responderComIA(at) {
    if (at.estado.status === "humano") return;
    const run = ++at.run;
    at.falha = null; at.ocupado = true; desenhar();
    try {
      const { conversa, estado } = at;
      const ultimo = conversa.findLastIndex((m) => m.de === "agente" || m.de === "atendente");
      const docs = conversa.slice(ultimo + 1).flatMap((m) => m.docs || []);
      const comImagem = docs.length > 0 && limites?.images && docs.length <= limites.images.maxCount;
      let prompt = A.montarPrompt({ regras, estado, conversa, imagensAgora: comImagem ? docs.length : 0 });
      if (docs.length && !comImagem) prompt += `\n\nTexto dos documentos que o cliente acabou de enviar:\n${docs.map(D.comoTexto).join("\n\n")}`;
      const opcoes = { cache: false, modelTier: "default", signal: (at.ctl = new AbortController()).signal };
      if (comImagem) opcoes.images = await Promise.all(docs.map(D.imagem));
      const bruto = await ia.json(prompt, opcoes);
      if (!vivo(at, run)) return;
      const r = A.aplicarResposta(at.estado, bruto, { regras, conversa: at.conversa });
      gravar(at, r.estado);
      for (const [i, texto] of r.mensagens.entries()) {
        if (i) { await espera(900); if (!vivo(at, run)) return; }
        falar(at, "agente", texto); at.ocupado = i < r.mensagens.length - 1; desenhar();
      }
    } catch (e) {
      if (!vivo(at, run) || e?.code === "cancelled") return;
      console.warn("Falha na resposta da IA", e?.code || e);
      at.falha = ERROS[e?.code] || "A resposta não chegou. Verifique a conexão e tente de novo.";
    } finally {
      if (vivo(at, run)) { at.ocupado = false; at.ctl = null; desenhar(); }
    }
  }
  function enviarLivre(texto, docs) {
    texto = texto.trim();
    if ((!texto && !docs.length) || atual.ocupado) return;
    clienteDiz(atual, texto, docs); bandeja = []; abrirAnexos(false); desenhar();
    if (atual.estado.status !== "humano") responderComIA(atual);
  }

  // ---------- começar, trocar, assumir ----------
  function mostrar(at) { atual = at; novidades = 0; bandeja = []; abrirAnexos(false); sub("atendimento"); $("detalhe").scrollTop = 0; desenhar(); }
  function comecar(id) {
    const cena = cenas.find((c) => c.id === id);
    if (ats[id]) { ats[id].run++; ats[id].ctl?.abort(); }
    const at = (ats[id] = novoAtendimento(cena));
    at.tocada = true;
    if (cena.ia) { mostrar(at); return Promise.resolve(); }
    falar(at, "cliente", cena.abertura);
    mostrar(at);
    return responder(at, cena.nos.inicio, "inicio");
  }
  function escolherCena(id) {
    pararSozinho();
    const at = ats[id];
    if (at?.tocada && !at.fim && at.estado.status === "agente") mostrar(at); else comecar(id);
    aba("chat"); aproximar();
  }
  function assumir(at) {
    at.resto.splice(0).forEach((f) => f()); at.run++; at.ctl?.abort(); at.ocupado = false; at.falha = null; at.tocada = true;
    at.estado = { ...at.estado, status: "humano" };
    falar(at, "aviso", "A equipe assumiu a conversa. O agente parou de responder");
  }
  function devolver(at) {
    at.estado = { ...at.estado, status: at.fim ? "aguardando" : "agente" };
    falar(at, "aviso", at.fim ? "A conversa voltou para a fila da equipe" : "O agente voltou a atender");
  }
  // O atendente responde. Na primeira vez, em uma conversa pronta e concluída, o cliente agradece.
  async function equipeDiz(at, texto) {
    const agradece = !at.cena.ia && !at.respondeu && passoAtual(at)?.fim;
    at.respondeu = true; falar(at, "atendente", texto); desenhar();
    if (!agradece) return;
    const run = at.run;
    await espera(2200); if (!vivo(at, run)) return;
    falar(at, "cliente", at.cena.fecho(at.estado.ficha)); desenhar();
  }

  // ---------- assistir sozinho ----------
  function pararSozinho() { sozinho++; $("assistir").textContent = "Assistir sozinho"; $("assistir").setAttribute("aria-pressed", "false"); }
  async function assistir() {
    pararSozinho();
    const minha = sozinho, segue = () => minha === sozinho;
    $("assistir").textContent = "Pausar"; $("assistir").setAttribute("aria-pressed", "true");
    const leitura = () => { const m = []; for (const x of atual.conversa.toReversed()) { if (x.de !== "agente") break; m.push(x.texto); } return Math.min(7000, Math.max(2000, m.join("").length * 30)); };
    if (atual.cena.ia || atual.fim || atual.estado.status !== "agente") comecar(atual.cena.ia ? "camila" : atual.id);
    const at = atual;
    aproximar();
    while (segue()) {
      if (at.ocupado) { await espera(150); continue; }
      const no = passoAtual(at);
      if (at.fim || !no) break;
      await espera(leitura()); if (!segue()) return;
      if (at.ocupado) continue;
      escolher(at, no.op[0]);
    }
    if (!segue()) return;
    if (pequena.matches) { await espera(1500); if (!segue()) return; aba("painel"); }
    await espera(5000); if (!segue()) return;
    assumir(at); desenhar(); await espera(1600); if (!segue()) return;
    if (pequena.matches) aba("chat");
    await equipeDiz(at, falaDaEquipe(at));
    if (segue()) { pararSozinho(); desenhar(); }
  }

  // ---------- desenho: celular ----------
  const CLIPE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11.5 12.5 20a5.500 5.500 0 0 1-8-8L13 3.700a3.700 3.700 0 0 1 5.300 5.300L10 17.300a1.800 1.800 0 0 1-2.600-2.600L15 7"/></svg>';
  function desenharConversa() {
    const at = atual, { conversa, estado, ocupado } = at, el = $("msgs");
    const lendo = ocupado && conversa.at(-1)?.docs?.length ? conversa.length - 1 : -1;
    const html = conversa.map((m, i) => {
      const surge = i >= at.visto ? " surge" : "";
      if (m.de === "aviso") return `<p class="aviso${surge}">${esc(m.texto)}</p>`;
      const figs = (m.docs || []).map((id) => { const d = D.achar(id); return `<figure><button type="button" data-ver="${id}" aria-label="Ampliar: ${esc(d.rotulo)}"><img ${D.medidas(id)} src="${D.miniatura(id)}" alt=""></button><figcaption>${esc(d.rotulo)}</figcaption></figure>`; }).join("");
      return `<div class="m ${m.de}${i === lendo ? " lendo" : ""}${surge}">${m.de === "atendente" ? '<span class="quem">Equipe</span>' : ""}${figs}${esc(m.texto)}<time>${relogio(m.hora)}</time></div>`;
    });
    if (!conversa.length) html.push('<p class="aviso">Você está no lugar do cliente. Escreva do seu jeito, envie um documento fictício ou comece por uma das sugestões. Quem responde é a IA.</p>');
    if (ocupado) html.push('<div class="pontos" aria-label="Digitando"><i></i><i></i><i></i></div>');
    if (at.falha) html.push(`<div class="erro">${esc(at.falha)}<br><button type="button" class="b" id="denovo">Tentar de novo</button></div>`);
    at.visto = conversa.length;
    el.innerHTML = html.join("");
    $("presenca").textContent = estado.status === "humano" ? "Equipe na conversa" : ocupado ? (lendo >= 0 ? "lendo o documento…" : "digitando…") : "Assistente virtual";
    desenharAcoes();
    const descer = () => { el.scrollTop = el.scrollHeight; };
    descer(); setTimeout(descer, 120); // de novo, porque a fonte e as imagens mudam a altura
  }
  function desenharAcoes() {
    const at = atual, el = $("acoes"), no = passoAtual(at), { status } = at.estado;
    let html = "";
    if (at.cena.ia) {
      if (!at.conversa.length && $("anexos").hidden) html = SUGESTOES.map((s) => `<button type="button" class="resp" data-diz="${esc(s)}">${esc(s)}</button>`).join("");
    } else if (at.ocupado) html = "";
    else if (status === "aguardando")
      html = `<p>O cliente não precisa repetir nada. Veja o que chegou para a equipe.</p><button type="button" class="b p" data-faz="${pequena.matches ? "painel" : "assumir"}">${pequena.matches ? "Abrir o painel da equipe" : "Assumir como atendente"}</button>`;
    else if (status === "humano") {
      const i = cenas.indexOf(at.cena), prox = cenas.slice(i + 1).concat(cenas.slice(0, i)).find((c) => !c.ia);
      html = at.respondeu
        ? `<p>A equipe segue daqui. Que tal outro tipo de cliente?</p><button type="button" class="b p" data-cena="${prox.id}">Próxima: ${esc(prox.chamada)}</button>`
        : "<p>O agente fica em silêncio enquanto a equipe atende. Responda pelo painel.</p>";
    } else if (no?.op)
      html = `<p>Responda como cliente</p>${no.op.map((o, i) => `<button type="button" class="resp" data-op="${i}">${o.docs ? CLIPE : ""}<span>${esc(o.t)}</span></button>`).join("")}
        <div class="duvidas" role="group" aria-label="Outras perguntas">${at.cena.avulsas.filter((a) => !at.usadas.includes(a)).map((a) => `<button type="button" data-avulsa="${a}">${esc(R.AVULSAS[a].t)}</button>`).join("")}</div>`;
    if (el.contains(document.activeElement)) focar = true;
    el.innerHTML = html;
    if (focar && html) { focar = false; el.querySelector("button")?.focus({ preventScroll: true }); }
    $("envio").hidden = !at.cena.ia;
    $("enviar").disabled = at.ocupado;
  }

  // ---------- desenho: painel ----------
  const roda = (x) => `<circle cx="${x}" cy="66" r="15" fill="#1b1f27"/><circle cx="${x}" cy="66" r="7.500" fill="#c9ced8"/>`;
  function desenharVeiculo([tipo, cor]) {
    const luz = '<path d="M180 46l9 4v6h-8z" fill="#ffd44d"/>', chao = '<ellipse cx="100" cy="81" rx="92" ry="3.500" fill="#000" opacity=".14"/>', linha = 'fill="none" stroke="rgba(0,0,0,.28)" stroke-width="1.500"';
    const corpo = {
      carro: `<path d="M13 66c-4-3-5-13-3-23l10-18c5-9 14-13 26-13h47c14 0 23 4 33 14l12 11 32 5c12 2 20 7 20 15v9z" fill="${cor}"/><path d="M28 36l7-13c2-4 6-5 12-5h27v18zM80 18h13c10 0 16 3 23 9l9 9H80z" fill="#22304a"/><path d="M77 18v46M30 44h96" ${linha}/><path d="M10 43l7 1v8h-8z" fill="#d23a2a"/>${luz}${roda(46)}${roda(153)}`,
      seda: `<path d="M12 66c-5-5-5-16 0-24l24-6 18-17c6-6 13-8 24-8h27c13 0 21 4 30 12l14 13 26 5c11 2 17 7 17 16v9z" fill="${cor}"/><path d="M50 36l13-13c4-4 9-5 15-5h8v18zM92 18h13c9 0 15 3 21 9l10 9H92z" fill="#22304a"/><path d="M89 18v46M40 44h98" ${linha}/><path d="M12 42l9 1v7H9z" fill="#d23a2a"/>${luz}${roda(47)}${roda(154)}`,
      moto: `<g fill="none" stroke="#1b1f27"><circle cx="42" cy="60" r="18" stroke-width="6"/><circle cx="158" cy="60" r="18" stroke-width="6"/><path d="M130 22l28 38M42 60l50-2" stroke="#8b93a3" stroke-width="5"/><path d="M132 24l-12-11h-9" stroke-width="4" stroke-linecap="round"/><path d="M52 69l54-1" stroke="#aab1bf" stroke-width="7" stroke-linecap="round"/></g><path d="M80 44h36l-5 25H84z" fill="#59616f"/><path d="M34 27c16 1 34 3 58 4l-4 12H64c-14 0-24-6-30-16z" fill="#1b1f27"/><path d="M88 43c0-14 8-21 22-21 10 0 17 3 21 9l-9 12z" fill="${cor}"/><path d="M138 42c10-3 24 0 33 9l-4 3c-9-7-18-9-27-7z" fill="${cor}"/><circle cx="137" cy="27" r="7" fill="#ffd44d" stroke="#1b1f27" stroke-width="3"/>`,
    }[tipo];
    return `<svg viewBox="0 0 200 86" role="img" aria-label="Desenho do veículo">${chao}${corpo}</svg>`;
  }
  const iniciais = (n) => n.split(" ").map((p) => p[0]).slice(0, 2).join("");
  function desenharFila() {
    const lista = cenas.map((c) => ats[c.id]).filter((a) => a?.conversa.length), n = lista.filter((a) => a.estado.status === "aguardando").length;
    $("contagem").textContent = n ? `${n} esperando a equipe` : "Ninguém esperando";
    $("fila").innerHTML = lista.map((a) => `<li><button type="button" data-at="${a.id}" ${a === atual ? 'aria-current="true"' : ""}><span class="foto ${a.estado.status}" style="--c:${COR[a.id]}" aria-hidden="true">${iniciais(a.cena.nome)}</span><b>${esc(a.cena.nome.split(" ")[0])}<i> ${esc(a.cena.nome.split(" ").slice(1).join(" "))}</i></b><small>${esc(a.cena.servico)}</small><span class="st ${a.estado.status}">${STATUS[a.estado.status]}</span></button></li>`).join("");
  }
  const notas = (at, titulo, itens) => itens.length ? `<div><h4>${titulo}</h4><ul class="notas">${itens.map((t) => `<li class="${at.novos.has("nota:" + t) ? "novo" : ""}">${esc(t)}</li>`).join("")}</ul></div>` : "";
  function desenharPainel() {
    const at = atual, { estado } = at, { ficha, documentos, status } = estado;
    desenharFila();
    $("humano").hidden = status !== "humano" || $("atendimento").hidden;
    $("aviso-painel").hidden = !novidades || $("palco").dataset.aba === "painel"; $("aviso-painel").textContent = novidades;
    const marca = at.id + at.conversa.length * (at.conversa.length === 0) + JSON.stringify(estado);
    if (marca === pintado) return;
    pintado = marca;
    if (!Object.keys(ficha).length && !documentos.length) {
      $("detalhe").innerHTML = `<div class="vazio">${desenharVeiculo(["carro", "#8fa0bd"])}<p>A ficha começa a aparecer com a primeira resposta do agente.</p></div>`;
      return;
    }
    const p = A.conferirPlaca(ficha.placa), novo = (k) => (at.novos.has(k) ? "novo" : ""), ordem = [...at.novos], atraso = (k) => `style="--i:${Math.max(0, ordem.indexOf(k))}"`;
    const numero = ficha.placa ? (p.ok && p.padrao === "antigo" ? p.placa.slice(0, 3) + "-" + p.placa.slice(3) : p.placa) : "– – –";
    const antiga = ficha.placa && p.padrao === "antigo", zero = /emplacamento/i.test(ficha.servico || "");
    const conferes = [ficha.placa && (p.ok ? `Placa no formato ${p.padrao}` : "Placa fora do formato, conferir com o cliente"),
      ficha.renavam && (A.conferirRenavam(ficha.renavam) ? "dígito do Renavam confere" : "dígito do Renavam não confere")].filter(Boolean).join(", ");
    const campos = A.CAMPOS.filter(([k]) => ficha[k] && k !== "placa" && k !== "veiculo");
    const ok = documentos.filter((d) => d.situacao === "recebido").length, falta = documentos.length - ok;
    const conta = (n, um, varios) => `<li><b>${n}</b>${n === 1 ? um : varios}</li>`;
    $("detalhe").innerHTML = `
      <div class="cab"><div><h3>${esc(at.cena.ia ? ficha.nome_cliente || at.cena.nome : at.cena.nome)}</h3><p><span class="st ${status}">${STATUS[status]}</span>, última mensagem às ${relogio(at.conversa.at(-1).hora)}</p></div>
        <button type="button" class="b ${status === "aguardando" ? "p" : ""}" data-faz="${status === "humano" ? "devolver" : "assumir"}">${status === "humano" ? "Devolver ao agente" : "Assumir conversa"}</button></div>
      ${status !== "agente" && estado.resumo ? `<div class="pronto ${at.pronto === status ? "" : "surge"}"><h4>${esc(estado.motivo)}</h4><p>${esc(estado.resumo)}</p>
        <ul>${conta(ok, "documento recebido", "documentos recebidos")}${conta(falta, "documento pendente", "documentos pendentes")}${conta(estado.duvidas.length, "ponto para a equipe", "pontos para a equipe")}</ul>
        <button type="button" class="b" data-faz="copiar">Copiar resumo completo</button><details><summary>Ler o resumo completo</summary><pre>${esc(A.resumoParaEquipe(estado))}</pre></details></div>` : ""}
      <div class="carro"><div class="placa ${ficha.placa ? novo("placa") : "vazia"} ${antiga ? "antiga" : ""}"><span>${antiga ? esc((ficha.estado_registro || "Brasil").toUpperCase()) : "BRASIL"}</span><strong>${esc(numero)}</strong></div>${at.veiculo ? desenharVeiculo(at.veiculo) : ""}
        <div><b>${esc(ficha.veiculo || (ficha.placa ? "Modelo ainda não informado" : "Veículo ainda não informado"))}</b><p>${esc(conferes || (zero ? "Veículo novo, ainda sem placa." : "A placa aparece quando o cliente informa ou manda o documento."))}</p></div></div>
      <div class="cols">
        <div><h4>Dados coletados</h4><dl>${campos.map(([k, r]) => `<div class="${novo(k)}" ${atraso(k)}><dt>${r}</dt><dd>${esc(ficha[k])}</dd></div>`).join("")}</dl></div>
        <div><h4>Documentos</h4>${documentos.length ? `<ul class="docs">${documentos.map((d) => {
          const k = "doc:" + d.nome, img = at.imagens[d.nome], tem = d.situacao === "recebido";
          return `<li class="${tem ? "" : "pend"} ${novo(k)}" ${atraso(k)}>${tem && img ? `<button type="button" data-ver="${img}" data-lido="1" aria-label="Ver o que foi lido: ${esc(d.nome)}"><img src="${D.miniatura(img, true)}" alt=""></button>` : `<span class="falta" aria-hidden="true">${tem ? "Imagem" : "Falta"}</span>`}${esc(d.nome)}<small>${tem ? "Recebido" : "Pendente"}</small></li>`;
        }).join("")}</ul><p class="nota" style="margin-top:10px">Recebido não significa conferido. Quem valida é a equipe.</p>` : '<p class="nota">Nenhum documento pedido até agora.</p>'}</div>
        ${notas(at, "Particularidades", estado.particularidades)}${notas(at, "Para a equipe analisar", estado.duvidas)}${notas(at, "Bloqueado antes de chegar ao cliente", estado.travas)}
      </div>`;
    at.pronto = status; at.novos.clear();
  }
  function desenharCenas() {
    $("cenas").innerHTML = cenas.map((c) => `<button type="button" data-cena="${c.id}" aria-pressed="${c === atual?.cena}"><b>${esc(c.chamada)}</b><small>${esc(c.servico)}</small></button>`).join("");
  }
  function desenharRegras() {
    const nome = { fonte: "Fonte oficial", escopo: "Do seu escopo", confirmar: "A confirmar" };
    document.querySelector(".regras").innerHTML = regras.map((r) => `<li><label for="r-${r.id}"><span>${esc(r.rotulo)}</span><em class="${r.situacao}">${nome[r.situacao]}</em></label>
      ${r.tipo === "valor" ? `<input id="r-${r.id}" data-id="${r.id}" inputmode="decimal" value="${esc(A.moeda(r.valor))}">` : `<textarea id="r-${r.id}" data-id="${r.id}" rows="2">${esc(r.valor)}</textarea>`}<small>${esc(r.nota)}</small></li>`).join("");
  }
  function abrirAnexos(abrir) {
    $("anexos").hidden = !abrir; $("anexar").setAttribute("aria-expanded", abrir);
    if (abrir) document.querySelector("#anexos ul").innerHTML = D.DOCS.map((d) => `<li><button type="button" data-doc="${d.id}" aria-pressed="${bandeja.includes(d.id)}"><img src="${D.miniatura(d.id)}" alt="">${esc(d.rotulo)}</button></li>`).join("");
    $("texto").placeholder = bandeja.length ? `${bandeja.length} documento(s) para enviar` : "Escreva como cliente";
  }
  function desenhar() {
    for (const b of $("cenas").children) b.setAttribute("aria-pressed", b.dataset.cena === atual.id);
    desenharConversa(); desenharPainel();
  }

  // ---------- navegação ----------
  function aba(qual) {
    $("palco").dataset.aba = qual;
    for (const q of ["chat", "painel"]) $("aba-" + q).setAttribute("aria-selected", q === qual);
    if (qual === "painel") { novidades = 0; $("aviso-painel").hidden = true; } else $("msgs").scrollTop = 1e9;
  }
  function sub(qual) {
    for (const q of ["atendimento", "regras"]) { $(q).hidden = q !== qual; $("sub-" + q).setAttribute("aria-selected", q === qual); }
    $("humano").hidden = qual !== "atendimento" || atual?.estado.status !== "humano";
  }
  function aproximar() {
    if (pequena.matches) scrollTo({ top: $("palco").getBoundingClientRect().top + scrollY - 66 });
    else $("palco").scrollIntoView({ block: "nearest" });
  }
  function ampliar(id, lido) {
    const d = $("ver"), img = d.querySelector("img");
    img.src = D.miniatura(id, lido); img.alt = D.comoTexto(id); d.querySelector("p").hidden = !lido;
    d.showModal();
  }
  function fazer(oque, botao) {
    const at = atual;
    if (oque === "painel") { aba("painel"); $("detalhe").scrollTop = 0; return; }
    if (oque === "copiar") {
      navigator.clipboard.writeText(A.resumoParaEquipe(at.estado)).then(() => { botao.textContent = "Copiado"; }, () => { botao.nextElementSibling.open = true; botao.textContent = "Selecione o texto abaixo e copie"; });
      return;
    }
    pararSozinho();
    if (oque === "devolver") { devolver(at); $("texto-humano").value = ""; return desenhar(); }
    assumir(at); desenhar();
    $("texto-humano").value = at.respondeu ? "" : falaDaEquipe(at);
    $("texto-humano").focus({ preventScroll: true });
  }

  // ---------- eventos ----------
  document.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const { cena, at, op, avulsa, diz, faz, ver, lido, pedido } = b.dataset;
    if (cena) escolherCena(cena);
    else if (at) { pararSozinho(); mostrar(ats[at]); }
    else if (op) { pararSozinho(); focar = true; escolher(atual, passoAtual(atual).op[+op]); }
    else if (avulsa) { pararSozinho(); focar = true; atual.usadas.push(avulsa); clienteDiz(atual, R.AVULSAS[avulsa].t); responder(atual, R.AVULSAS[avulsa]); }
    else if (diz) enviarLivre(diz, []);
    else if (faz) fazer(faz, b);
    else if (ver) ampliar(ver, !!lido);
    else if (pedido) irParaPedido(PEDIDOS[+pedido]);
    else if (b.id === "denovo") responderComIA(atual);
  });
  function irParaPedido([, , alvo, , pronto]) {
    pararSozinho();
    if (alvo === "regras") { sub("regras"); aba("painel"); return aproximar(); }
    if (!pronto) return escolherCena(alvo);
    const quieto = alvo === "sonia", at = ats[alvo];
    if (quieto ? !at.respondeu : at.estado.status !== "aguardando") { at.run++; adiantar(alvo, 99, 5, quieto); }
    mostrar(ats[alvo]); aba(quieto ? "chat" : "painel"); aproximar();
  }
  $("aba-chat").onclick = () => aba("chat"); $("aba-painel").onclick = () => aba("painel");
  $("sub-atendimento").onclick = () => sub("atendimento"); $("sub-regras").onclick = () => sub("regras");
  $("assistir").onclick = () => ($("assistir").getAttribute("aria-pressed") === "true" ? pararSozinho() : assistir());
  $("recomecar").onclick = () => { pararSozinho(); comecar(atual.id); aba("chat"); aproximar(); };
  $("acoes").addEventListener("wheel", (e) => { const d = e.target.closest(".duvidas"); if (d && !e.deltaX) { d.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
  $("fechar").onclick = () => $("ver").close();
  $("ver").onclick = (e) => { if (e.target === $("ver")) $("ver").close(); };
  $("envio").onsubmit = (e) => { e.preventDefault(); if (atual.ocupado) return; const t = $("texto").value; $("texto").value = ""; enviarLivre(t, bandeja); };
  $("texto").onkeydown = (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); $("envio").requestSubmit(); } };
  $("anexar").onclick = () => { abrirAnexos($("anexos").hidden); desenharAcoes(); };
  $("anexos").onclick = (e) => { const id = e.target.closest("[data-doc]")?.dataset.doc; if (!id) return; bandeja = bandeja.includes(id) ? bandeja.filter((x) => x !== id) : [...bandeja, id]; abrirAnexos(true); document.querySelector(`[data-doc="${id}"]`).focus(); };
  $("humano").onsubmit = (e) => { e.preventDefault(); const t = $("texto-humano").value.trim(); if (!t) return; $("texto-humano").value = ""; equipeDiz(atual, t); if (pequena.matches) aba("chat"); };
  document.querySelector(".regras").addEventListener("change", (e) => {
    const r = regras.find((x) => x.id === e.target.dataset.id); if (!r) return;
    if (r.tipo === "valor") {
      const n = parseFloat(e.target.value.replace(/[^\d,.]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."));
      if (n > 0) r.valor = n;
      e.target.value = A.moeda(r.valor);
    } else if (e.target.value.trim()) r.valor = e.target.value.trim(); else e.target.value = r.valor;
  });
  pequena.addEventListener("change", () => desenharAcoes());

  // ---------- início ----------
  adiantar("diego", 99, 18); adiantar("helena", 2, 6); adiantar("renato", 99, 41); adiantar("sonia", 99, 64, true); adiantar("paulo", 99, 97);
  $("pedidos").innerHTML = PEDIDOS.map(([t, p, , b], i) => `<li><b>${t}</b><p>${p}</p><button type="button" data-pedido="${i}">${b}</button></li>`).join("");
  desenharRegras(); desenharCenas(); comecar("camila");
  document.fonts?.ready.then(() => { D.limpar(); pintado = ""; desenhar(); });

  (async () => {
    ia = (await self.claude?.use?.("sample")) ?? null;
    if (!ia || !A.montarPrompt) return;
    limites = await ia.limits().catch(() => null);
    cenas.unshift(LIVRE); desenharCenas();
    $("modo").textContent = "Pessoas e documentos são fictícios. As seis conversas prontas foram escritas para esta demonstração. Em “Escrever do meu jeito”, quem responde é a IA Claude, com o uso da sua conta.";
  })().catch((e) => console.warn("IA indisponível", e?.code || e));
})();
