/* Tela do protótipo do painel. Tudo acontece na memória da página: recarregar volta ao começo (só o modo claro ou escuro fica guardado).
   Os dados e o resumo visual vêm de dados.js, e a tela Hoje de hoje.js. */
(function (g) {
  "use strict";
  const A = g.Agente, D = g.Documentos, P = g.Painel, { EQUIPE, MIN } = P, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const icone = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const I = Object.fromEntries(Object.entries({
    voltar: '<path d="M15 5l-7 7 7 7"/>', frente: '<path d="M9 5l7 7-7 7"/>', mais: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.500"/>', enviar: '<path d="M4 12h15M13 5l7 7-7 7"/>',
    clipe: '<path d="M20 11.500 12 20a5.200 5.200 0 0 1-7.400-7.400L13 4.200a3.500 3.500 0 0 1 5 5L9.700 17.500a1.750 1.750 0 0 1-2.500-2.500L15 7.300"/>', pronta: '<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M8 9h8M8 12h5"/>',
    audio: '<path d="M4 10v4M8 6v12M12 9v6M16 4v16M20 10v4"/>', arquivo: '<path d="M6 3h8l4 4v14H6zM14 3v5h4"/>', som: '<path d="M4 9v6h4l5 4V5L8 9zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>', mudo: '<path d="M4 9v6h4l5 4V5L8 9zM17 9.500l5 5M22 9.500l-5 5"/>',
    lua: '<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z"/>', sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400"/>',
    copiar: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 9V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h4"/>', certo: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', alerta: '<path d="M12 4 2.800 19.500h18.400zM12 10v4.500M12 17.200v.01"/>', nota: '<path d="M5 4h14v11l-5 5H5zM19 15h-5v5"/>',
    fala: '<path d="M4 5h16v11H10l-5 4v-4H4z"/>', relogio: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>', conferido: '<circle cx="12" cy="12" r="9"/><path d="M8 12.300l2.700 2.700L16 9.500"/>', falta: '<circle cx="12" cy="12" r="8.500" stroke-dasharray="3.200 3.500"/>', regra: '<path d="M6 4h12v16H6zM9 9h6M9 13h6"/>', etiqueta: '<path d="M4 4h8l8.500 8.500-8 8L4 12zM8 8h.01"/>',
    atendimentos: '<path d="M4 5h16v11H10l-5 4v-4H4z"/>', hoje: '<path d="M4 20h16M6.500 20v-6M12 20V5M17.500 20v-9"/>', clientes: '<circle cx="12" cy="8" r="4"/><path d="M4 20c1-4 4-6 8-6s7 2 8 6"/>', regras: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/>',
    "Transferência de propriedade": '<path d="M4 8.500h15l-4-4M20 15.500H5l4 4"/>', "Primeiro emplacamento": '<rect x="2.500" y="7" width="19" height="11" rx="2"/><path d="M2.500 10.500h19M7 14.500h3M14 14.500h3"/>', "Consulta de débitos": '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9.500 8h5M9.500 12h5"/>',
    "2ª via de CRV": '<path d="M8 8h11v13H8zM5 16V3h11v2M11 13h5M11 17h5"/>', Licenciamento: '<rect x="4" y="5.500" width="16" height="15" rx="2"/><path d="M4 10.500h16M8.500 3v4M15.500 3v4M9 15.300l2 2 4-4"/>', CNH: '<rect x="2.500" y="5" width="19" height="14" rx="2"/><circle cx="8" cy="10.500" r="2"/><path d="M5 16c.6-2.400 5.400-2.400 6 0M14 10h4.500M14 14h4.500"/>',
  }).map(([k, v]) => [k, icone(v)]));

  const S = { eu: "marcos", tela: "", aberto: null, aba: "conversa", cliente: null, grupo: 0, som: true, mostrarConcluidos: false, regras: A.REGRAS_INICIAIS.map((r) => ({ ...r })), mudancas: {}, registro: [], feriados: P.FERIADOS.map((f) => [...f]) };
  const T0 = performance.now(), agora = () => P.INICIO + performance.now() - T0;
  const atendimentos = P.FICHAS.filter((f) => f.quando.length).map((f) => P.montar(f, S.regras));

  const pessoa = (id) => EQUIPE.find((p) => p.id === id), eu = () => pessoa(S.eu), achar = (id) => atendimentos.find((a) => a.id === id), atual = () => achar(S.aberto);
  const primeiro = (a) => P.nomeDe(a).split(" ")[0], meu = (a) => a.situacao === "equipe" && a.com === S.eu;
  const hora = (t) => new Date(t).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const diasAtras = (t) => Math.round((new Date(P.INICIO).setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5), dia = (t) => (diasAtras(t) ? "Ontem" : "Hoje");
  const minutos = (a) => Math.max(0, Math.floor((agora() - a.desde) / MIN)), tempo = (m) => (m < 1 ? "agora" : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h`), ha = (m) => (m < 1 ? "" : ` há ${tempo(m)}`);
  const limpo = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(), digitos = (s) => limpo(s).replace(/[^a-z0-9]/g, "");
  const combina = (busca, textos) => !busca.trim() || textos.some((t) => limpo(t).includes(limpo(busca.trim())) || (digitos(busca) && digitos(t).includes(digitos(busca))));
  const minuscula = (s) => (/^(ATPV|CNH|CRV|CND|CNPJ)/.test(s) ? s : s[0].toLowerCase() + s.slice(1));
  const iniciais = (nome) => { const p = nome.split(" ").filter((x) => x.length > 2); return (p[0][0] + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase(); };

  // Troca o conteúdo sem perder o foco de quem usa o teclado. Nada mudou, não mexe.
  const seletor = (f) => (f.id ? "#" + CSS.escape(f.id) : [...f.attributes].filter((x) => x.name.startsWith("data-")).map((x) => `[${x.name}="${CSS.escape(x.value)}"]`).join(""));
  function pintar(el, html) {
    if (el.feito === html) return;
    const f = el.contains(document.activeElement) ? seletor(document.activeElement) : "";
    el.innerHTML = el.feito = html;
    if (f) el.querySelector(f)?.focus({ preventScroll: true });
  }

  // ---------- placa e veículo ----------
  const placa = (s) => { const p = A.conferirPlaca(s), antiga = p.ok && p.padrao === "antigo"; return { antiga, texto: antiga ? p.placa.slice(0, 3) + "-" + p.placa.slice(3) : p.placa }; };
  const chapa = (s) => { if (!s) return ""; const p = placa(s); return `<span class="chapa ${p.antiga ? "antiga" : ""}">${esc(p.texto)}</span>`; };
  const placaGrande = (s, faixa = "BRASIL", classe = "") => { const p = placa(s); return `<div class="placa ${s ? "" : "vazia"} ${p.antiga ? "antiga" : ""} ${classe}"><i>${faixa}</i><strong>${s ? esc(p.texto) : "– – –"}</strong></div>`; };
  const TINTA = { prata: "#c5ccd6", branco: "#ffffff", branca: "#ffffff", vermelha: "#e0392c", vermelho: "#e0392c", preto: "#2a2f3a", preta: "#2a2f3a", azul: "#6aa0ff", cinza: "#8e97a5" };
  const desenho = ({ tipo, cor }) => { const c = TINTA[cor] || "#c5ccd6"; return tipo === "moto"
    ? `<svg class="desenho" viewBox="0 0 132 52" aria-hidden="true" style="--tinta:${c}"><g fill="none" stroke="#0a1020" stroke-width="5"><circle cx="27" cy="37" r="11.500"/><circle cx="105" cy="37" r="11.500"/></g><path d="M27 37 41 11h-7M66 38h39M78 30l27 7" fill="none" stroke="#e7ebf3" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/><path class="pintura" d="M43 17c5-7 15-9 23-6l8 5 21-3c5 0 9 2 11 6l-22 4-8 9H56c-5-3-11-8-13-15z"/><path d="M73 15l23-3c4 0 8 1 10 4l-29 4z" fill="#0a1020"/><path d="M54 32h22l-4 9H59z" fill="#e7ebf3"/></svg>`
    : `<svg class="desenho" viewBox="0 0 132 52" aria-hidden="true" style="--tinta:${c}"><path class="pintura" d="M4 36c0-8 3-12 11-14l15-3C40 9 49 5 62 5h10c12 0 20 4 29 13l17 3c8 2 11 6 11 13v5c0 2-1 3-3 3H8c-3 0-4-2-4-6z"/><path d="M38 19c7-7 14-10 23-10h3v10zM69 9h4c8 0 15 3 21 10H69z" fill="#0f1a33"/><g fill="#0a1020"><circle cx="33" cy="41" r="9.500"/><circle cx="102" cy="41" r="9.500"/></g><g fill="#c9d1de"><circle cx="33" cy="41" r="4"/><circle cx="102" cy="41" r="4"/></g></svg>`; };

  // ---------- avisos, som e modo escuro ----------
  let audio;
  addEventListener("pointerdown", () => { try { audio ??= new AudioContext(); audio.resume(); } catch {} });
  function tocar() {
    if (!S.som || !audio) return;
    [660, 880].forEach((f, i) => { const o = audio.createOscillator(), v = audio.createGain(), t = audio.currentTime + i * 0.17; o.frequency.value = f; v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(0.16, t + 0.02); v.gain.exponentialRampToValueAtTime(0.0001, t + 0.34); o.connect(v).connect(audio.destination); o.start(t); o.stop(t + 0.36); });
  }
  function avisar(texto, botao, acao) {
    const d = document.createElement("div");
    d.innerHTML = `<p>${esc(texto)}</p>${botao ? `<button type="button">${esc(botao)}</button>` : ""}`;
    const sai = () => { d.classList.add("sai"); setTimeout(() => d.remove(), 200); };
    if (botao) d.querySelector("button").onclick = () => { d.remove(); acao(); };
    $("avisos").append(d); while ($("avisos").children.length > 2) $("avisos").firstChild.remove();
    setTimeout(sai, botao ? 9000 : 4500);
  }
  const sistemaEscuro = matchMedia("(prefers-color-scheme: dark)"), escuro = () => (document.documentElement.dataset.tema || (sistemaEscuro.matches ? "escuro" : "claro")) === "escuro";
  function mudarTema() {
    const novo = escuro() ? "claro" : "escuro", aplicar = () => { document.documentElement.dataset.tema = novo; trilho(); };
    try { localStorage.setItem("painel-tema", novo); } catch {}
    if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(aplicar); else aplicar();
  }
  sistemaEscuro.addEventListener("change", () => trilho());

  // ---------- lista ----------
  const ultima = (a) => a.msgs[a.msgs.length - 1].t;
  const pilula = (a) => { const m = minutos(a); return `<span class="tempo ${m >= 30 ? "m30" : m >= 15 ? "m15" : ""}" title="Esperando a equipe${ha(m)}">${m < 1 ? "chegou" : tempo(m)}</span>`; };
  const quemDe = (a) => (a.com === "celular" ? "Celular" : a.com === S.eu ? "Você" : pessoa(a.com).nome);
  const previa = (a) => {
    if (a.situacao === "fila") return esc(P.PEDIDOS[a.id]);
    const m = a.msgs.findLast((x) => x.de !== "aviso"), de = m.de === "assistente" ? "Assistente" : m.de === "equipe" ? (m.quem === "celular" ? "Celular" : m.quem === eu().nome ? "Você" : m.quem) : "";
    return `${de ? `<em>${de}:</em> ` : ""}${esc(m.arquivo || m.texto)}`;
  };
  function linha(a) {
    const s = a.estado.ficha.servico;
    return `<button type="button" class="linha" data-acao="abrir" data-id="${a.id}" ${a.id === S.aberto ? 'aria-current="true"' : ""}>
      <span class="tipo" title="${esc(s || "Ainda sem serviço")}">${I[s] || I.fala}</span><b>${esc(P.nomeDe(a))}</b>${a.situacao === "fila" ? pilula(a) : `<time>${diasAtras(ultima(a)) ? "Ontem" : hora(ultima(a))}</time>`}
      <span class="previa">${previa(a)}</span>${a.novas ? `<span class="novas" aria-label="${a.novas} mensagem nova">${a.novas}</span>` : ""}
      <span class="pe-linha"><span>${esc(P.servicoDe(a))}</span>${chapa(a.estado.ficha.placa)}${a.situacao === "equipe" ? `<span class="quem ${meu(a) ? "voce" : ""}">${quemDe(a)}</span>` : ""}</span></button>`;
  }
  const fila = () => atendimentos.filter((a) => a.situacao === "fila").sort((x, y) => x.desde - y.desde);
  function lista() {
    const busca = $("busca").value, desce = (x, y) => ultima(y) - ultima(x);
    const visiveis = atendimentos.filter((a) => combina(busca, [P.nomeDe(a), a.estado.ficha.placa || "", a.fone, P.servicoDe(a)])), de = (s, ordem) => visiveis.filter((a) => a.situacao === s).sort(ordem);
    const esperando = fila().filter((a) => visiveis.includes(a)), equipe = de("equipe", (x, y) => meu(y) - meu(x) || desce(x, y)), assistente = de("assistente", desce), fim = de("concluido", desce);
    const grupo = (titulo, itens, classe, vazio) => (itens.length || (vazio && !busca) ? `<h2 class="grupo ${classe}"><span>${titulo}</span><span>${itens.length || ""}</span></h2>${itens.map(linha).join("") || `<p class="vazio">${vazio}</p>`}` : "");
    const abertoFim = S.mostrarConcluidos || busca;
    pintar($("lista"), (grupo("Esperando a equipe", esperando, "g-fila", "Ninguém esperando agora. Quando o assistente passar um cliente, ele aparece aqui.") + grupo("Com a equipe", equipe, "g-equipe") + grupo("Com o assistente", assistente, "g-assistente") +
      (fim.length ? `<button type="button" class="grupo g-fim" data-acao="concluidos" aria-expanded="${!!abertoFim}"><span>Concluídos hoje</span><span>${abertoFim ? "Esconder" : `Ver ${fim.length}`}</span></button>${abertoFim ? fim.map(linha).join("") : ""}` : "")) || `<p class="vazio">Nada encontrado para “${esc(busca)}”. Tente parte do nome, a placa ou o final do telefone.</p>`);
    const n = fila().length, conta = $("nav").querySelector("[data-tela=atendimentos] i");
    conta.hidden = !n; conta.textContent = n; document.title = `${n ? `(${n}) ` : ""}Painel de atendimento`;
    if (S.tela === "hoje") telaHoje();
  }

  // ---------- conversa ----------
  const descer = () => { $("msgs").scrollTop = $("msgs").scrollHeight; };
  function balao(m, antes, nova) {
    const novoDia = !antes || dia(antes.t) !== dia(m.t) ? `<p class="dia"><span>${dia(m.t)}</span></p>` : "";
    if (m.de === "aviso") return `${novoDia}<p class="aviso ${nova ? "nova" : ""}"><span>${esc(m.texto)}</span><time>${hora(m.t)}</time></p>`;
    const rotulo = m.de === "assistente" ? "Assistente" : m.de === "equipe" ? (m.quem === "celular" ? "Equipe, pelo celular" : m.quem) : "", repete = antes && !novoDia && antes.de === m.de && antes.quem === m.quem;
    return `${novoDia}<div class="m ${m.de} ${repete ? "segue" : ""} ${nova ? "nova" : ""}">${rotulo && !repete ? `<small>${esc(rotulo)}</small>` : ""}${m.docs?.length ? `<div class="fotos">${m.docs.map((id) => `<button type="button" data-acao="documento" data-doc="${id}"><img src="${D.miniatura(id)}" ${D.medidas(id)} alt=""><span>${esc(D.achar(id).rotulo)}</span></button>`).join("")}</div>` : ""}
      ${m.audio ? `<div class="audio">${I.audio}<span>Áudio de ${m.audio}<small>O assistente ouviu e transcreveu</small></span></div>` : ""}${m.arquivo ? `<div class="arquivo">${I.arquivo}${esc(m.arquivo)}</div>` : ""}${esc(m.texto)}<time>${hora(m.t)}</time></div>`;
  }
  function mostrar(a, novas) {
    if (a.id !== S.aberto) return;
    $("msgs").querySelector(".pontos")?.remove();
    for (const m of novas) $("msgs").insertAdjacentHTML("beforeend", balao(m, a.msgs[a.msgs.indexOf(m) - 1], true));
    descer();
  }
  function digitando(a, de) { if (a.id !== S.aberto) return; $("msgs").insertAdjacentHTML("beforeend", `<div class="m ${de} pontos" aria-hidden="true"><i></i><i></i><i></i></div>`); descer(); }

  const estadoDe = (a) => ({ fila: `Esperando a equipe${ha(minutos(a))}`, assistente: "Com o assistente", concluido: "Concluído", equipe: a.com === "celular" ? "Respondido pelo celular" : meu(a) ? "Com você" : `Com ${pessoa(a.com)?.nome}` })[a.situacao];
  function cabeca(a) {
    const principal = { fila: ["assumir", "Assumir"], assistente: ["assumir", "Assumir"], concluido: ["reabrir", "Reabrir"], equipe: meu(a) ? ["concluir", "Concluir"] : ["assumir", "Assumir"] }[a.situacao];
    const outros = a.situacao === "equipe" ? EQUIPE.filter((p) => p.id !== a.com && p.id !== S.eu) : EQUIPE.filter((p) => p.id !== S.eu);
    const menu = a.situacao === "concluido" ? "" : `<div class="ancora"><button type="button" class="ico" data-acao="menu" data-menu="menu-mais" aria-label="Mais opções" aria-haspopup="true">${I.mais}</button><div class="menu" id="menu-mais" hidden>${outros.map((p) => `<button type="button" data-acao="passar" data-para="${p.id}">Passar para ${p.nome}</button>`).join("")}${a.situacao !== "assistente" ? '<button type="button" data-acao="devolver">Devolver ao assistente</button>' : ""}</div></div>`;
    pintar($("topo-conversa"), `<button type="button" class="ico voltar" data-acao="voltar" aria-label="Voltar para a lista">${I.voltar}</button><span class="rosto" aria-hidden="true">${esc(iniciais(P.nomeDe(a)))}</span>
      <div class="nome"><h2>${esc(P.nomeDe(a))}</h2><p><span class="selo ${a.situacao}">${estadoDe(a).replace(" a equipe", '<span class="so-largo"> a equipe</span>')}</span><span class="fone">${a.fone}</span></p></div>
      <div class="acoes"><button type="button" class="${meu(a) ? "feito" : a.situacao === "concluido" ? "" : "b"}" data-acao="${principal[0]}">${principal[1]}</button>${menu}</div>`);
  }
  const prontas = (a) => {
    const r = (id) => S.regras.find((x) => x.id === id).valor, faltam = a.estado.documentos.filter((d) => d.situacao !== "recebido").map((d) => minuscula(d.nome));
    return [...(faltam.length ? [["Pedir o que falta", `${primeiro(a)}, para continuar eu ainda preciso de: ${faltam.join(", ")}. Pode me mandar por aqui?`]] : []),
      ["Marcar a vistoria", "Qual dia e horário ficam melhores para a vistoria?"], ["Passar o endereço", `Estamos na ${r("endereco")}.`], ["Formas de pagamento", `Aceitamos ${minuscula(r("pagamento").split(". ")[0])}.`], ["Serviço pronto", `${primeiro(a)}, o seu serviço ficou pronto! Pode passar aqui para retirar. 😊`]];
  };
  const ARQUIVOS = ["Orçamento.pdf", "Guia para pagamento.pdf", "Declaração para assinar.pdf"];
  function pe(a) {
    if (!meu(a)) return pintar($("pe"), `<p class="parado">${{ fila: "O assistente já parou de responder aqui. Assuma para continuar.", assistente: "O assistente responde sozinho. Assuma se quiser escrever.", concluido: "Se o cliente escrever de novo, a conversa volta para o assistente.", equipe: a.com === "celular" ? "Assuma para continuar por aqui." : `${pessoa(a.com)?.nome} está respondendo.` }[a.situacao]}</p>`);
    pintar($("pe"), `<form id="escrever"><textarea id="texto" name="texto" rows="1" placeholder="Escreva para ${esc(primeiro(a))}…" aria-label="Responder ao cliente"></textarea><div class="ferramentas">
      <div class="ancora"><button type="button" class="leve" data-acao="menu" data-menu="menu-prontas" aria-haspopup="true">${I.pronta}Respostas prontas</button><div class="menu sobe" id="menu-prontas" hidden>${prontas(a).map(([t, x], i) => `<button type="button" data-acao="pronta" data-i="${i}">${esc(t)}<small>${esc(x)}</small></button>`).join("")}</div></div>
      <div class="ancora"><button type="button" class="leve" data-acao="menu" data-menu="menu-anexo" aria-haspopup="true">${I.clipe}<span class="so-largo">Arquivo</span></button><div class="menu sobe" id="menu-anexo" hidden><p>Arquivos de exemplo</p>${ARQUIVOS.map((n, i) => `<button type="button" data-acao="anexar" data-i="${i}">${n}</button>`).join("")}</div></div>
      <button class="enviar">Enviar${I.enviar}</button></div></form>`);
    $("texto").value = a.rascunho;
  }
  function escrever(a, texto) { a.rascunho = texto; if (!$("texto")) return; $("texto").value = texto; $("texto").focus(); }

  async function enviar(a, texto, arquivo) {
    mostrar(a, [P.falar(a, { de: "equipe", quem: eu().nome, texto, docs: [], arquivo, t: agora() })]); lista();
    if (a.respondeu) return; a.respondeu = true; // no protótipo, o cliente responde uma vez
    await espera(3500); digitando(a, "cliente"); await espera(2200);
    const m = P.falar(a, { de: "cliente", texto: "Certo, combinado! 👍", docs: [], t: agora() });
    if (a.situacao === "equipe" && (a.id !== S.aberto || S.tela !== "atendimentos")) a.novas++;
    mostrar(a, [m]); lista();
  }

  // ---------- ficha: capa, abas e conteúdo ----------
  const botaoCopiar = (texto, rotulo) => `<button type="button" class="ico copiar" data-acao="copiar" data-texto="${esc(texto)}" aria-label="Copiar ${esc(rotulo)}" title="Copiar">${I.copiar}</button>`;
  const secao = (titulo, conta, corpo, classe = "") => `<section class="${classe}"><header><h3>${titulo}</h3>${conta ? `<span>${conta}</span>` : ""}</header>${corpo}</section>`;
  let mudou = () => "";

  function capa(a) {
    const f = a.estado.ficha, r = P.resumoDe(a), v = r.veiculo, temCarro = f.placa || v.modelo || (r.pontos.length > 0);
    pintar($("capa"), `<p class="servico">${I[f.servico] || I.fala}<b>${f.servico ? esc(P.servicoDe(a)) : "Novo contato"}</b>${f.papel_cliente ? `<span>${esc(f.papel_cliente)}</span>` : ""}</p>
      <p class="pedido">${esc(r.pedido || "O assistente está começando a conversa.")}</p>
      ${temCarro ? `<div class="carro">${!f.placa && r.placaPedida ? placaGrande(r.placaPedida, "PEDIU ESTA", "pedida") : placaGrande(f.placa)}<div class="modelo">${v.modelo ? `${desenho(v)}<b>${esc(v.modelo)}</b><span>${esc([v.ano, v.cor].filter(Boolean).join(", "))}</span>` : `<span>${f.placa ? "Modelo ainda não informado" : "Placa ainda não informada"}</span>`}</div>${f.placa ? botaoCopiar(A.conferirPlaca(f.placa).placa, "placa") : ""}</div>` : ""}`);
  }
  function abas(a) {
    const docs = a.estado.documentos.length, itens = [["conversa", "Conversa"], ["resumo", "Resumo"], ["documentos", "Documentos", docs ? `${P.resumoDe(a).recebidos}/${docs}` : ""], ["dados", "Dados"], ["notas", "Notas", a.notas.length || ""]], aqui = S.aba === "conversa" ? "resumo" : S.aba;
    const botao = ([k, nome, n], sel) => `<button type="button" role="tab" data-acao="aba" data-aba="${k}" aria-selected="${sel}" tabindex="${sel ? 0 : -1}">${nome}${n ? `<i>${n}</i>` : ""}</button>`;
    pintar($("abas-topo"), itens.map((x) => botao(x, x[0] === S.aba)).join("")); pintar($("abas-ficha"), itens.slice(1).map((x) => botao(x, x[0] === aqui)).join(""));
    $("t-atendimentos").dataset.aba = S.aba;
  }

  const ESTADO = { documento: ["No documento", "arquivo"], cliente: ["O cliente disse", "fala"], confirmar: ["A confirmar", "relogio"], regra: ["Pela regra", "regra"], equipe: ["Conferido", "conferido"], falta: ["", "falta"], dito: ["Falta o valor final", "etiqueta"] };
  const CONTEUDO = {
    resumo(a) {
      const r = P.resumoDe(a), { particularidades, documentos, resumo } = a.estado, nota = a.notas[a.notas.length - 1], proxima = r.tarefas.find((t) => !t.feita), feitas = r.tarefas.filter((t) => t.feita).length, antes = P.HISTORICO.find((h) => h.nome === P.nomeDe(a));
      const tarefa = (t) => `<label class="${t === proxima && a.situacao !== "concluido" ? "proxima" : ""}"><input type="checkbox" data-tarefa="${t.i}" ${t.feita ? "checked" : ""}><span${mudou("fazer " + t.texto)}>${esc(t.texto)}</span></label>`;
      const ponto = (p) => `<li class="e-${p.estado}">${I[ESTADO[p.estado][1]]}<div><span>${p.rotulo}</span><b${mudou(p.k)}>${esc(p.valor)}</b></div>${p.doc ? `<button type="button" class="link" data-acao="documento" data-doc="${p.doc}">No documento</button>` : `<small>${ESTADO[p.estado][0]}</small>`}</li>`;
      const mini = (d) => d.situacao === "recebido" ? `<li><button type="button" data-acao="documento" data-doc="${a.imagens[d.nome]}"><img src="${D.miniatura(a.imagens[d.nome])}" alt=""><span${mudou("doc " + d.nome)}>${esc(d.nome)}</span></button></li>`
        : `<li class="falta">${meu(a) ? `<button type="button" data-acao="pedir" data-nome="${esc(d.nome)}"><i>Pedir</i><span>${esc(d.nome)}</span></button>` : `<div><i>Falta</i><span>${esc(d.nome)}</span></div>`}</li>`;
      return (a.situacao === "assistente" ? `<p class="vivo"><i></i>O assistente está conversando. Esta ficha se preenche sozinha.</p>` : "") +
        (particularidades.length || nota ? `<ul class="alertas">${particularidades.map((x) => `<li>${I.alerta}<p>${esc(x)}</p></li>`).join("")}${nota ? `<li class="da-equipe">${I.nota}<p>${esc(nota.texto)}<small>Nota de ${esc(nota.quem)}</small></p></li>` : ""}</ul>` : "") +
        (r.tarefas.length ? secao("Para fazer", `${feitas} de ${r.tarefas.length}`, `<div class="tarefas">${r.tarefas.map(tarefa).join("")}</div>`) : "") +
        (r.pontos.length ? secao("O que já sabemos", "", `<ul class="pontos-lista">${r.pontos.map(ponto).join("")}</ul>`) : "") +
        (documentos.length ? secao("Documentos", `${r.recebidos} de ${r.total}`, `<div class="medidor" aria-hidden="true">${documentos.map((d) => `<i class="${d.situacao}"></i>`).join("")}</div><ul class="minis">${documentos.map(mini).join("")}</ul>`) : "") +
        (resumo ? `<details class="texto"><summary>Ler o resumo em texto</summary><p>${esc(resumo)}</p><button type="button" data-acao="copiar-resumo">Copiar resumo</button></details>` : "") +
        (antes ? `<p class="antes">${I.relogio}<span>Já foi atendido antes: ${esc(minuscula(antes.servico))} do ${esc(antes.veiculo)}, em ${antes.data}. <a href="#clientes/${encodeURIComponent(P.nomeDe(a))}">Ver histórico</a></span></p>` : "") || `<p class="vazio">Ainda não há nada para resumir.</p>`;
    },
    documentos(a) {
      const docs = a.estado.documentos;
      return docs.length ? `<ul class="docs">${docs.map((d) => d.situacao === "recebido" ? `<li><button type="button" class="abre" data-acao="documento" data-doc="${a.imagens[d.nome]}"><img src="${D.miniatura(a.imagens[d.nome])}" alt=""><span><b>${esc(d.nome)}</b><small>Chegou às ${hora(a.chegou[d.nome])}, ${D.achar(a.imagens[d.nome]).campos.length} dados lidos</small></span></button></li>`
        : `<li class="falta"><i></i><span><b>${esc(d.nome)}</b><small>Falta receber</small></span>${meu(a) ? `<button type="button" data-acao="pedir" data-nome="${esc(d.nome)}">Pedir</button>` : ""}</li>`).join("")}</ul><p class="rodape">O assistente só lê. Quem confere e valida é a equipe.</p>` : '<p class="vazio">Nenhum documento pedido neste atendimento.</p>';
    },
    dados(a) {
      const f = a.estado.ficha, rotulos = Object.fromEntries(A.CAMPOS);
      const item = (k, rotulo, valor) => `<div><dt>${rotulo}</dt><dd><span${mudou(k)}>${esc(valor)}</span>${a.origem[k]?.doc ? `<button type="button" class="ico" data-acao="documento" data-doc="${a.origem[k].doc}" aria-label="Ver ${esc(rotulo)} no documento" title="Ver no documento">${I.arquivo}</button>` : ""}${botaoCopiar(k === "placa" ? A.conferirPlaca(valor).placa : valor, rotulo)}</dd></div>`;
      const grupo = ([titulo, campos]) => { const tem = campos.filter((k) => f[k]); return tem.length || titulo === "Cliente" ? secao(titulo, "", `<dl>${titulo === "Cliente" ? item("fone", "Telefone", a.fone) : ""}${tem.map((k) => item(k, rotulos[k], f[k])).join("")}</dl>`) : ""; };
      return GRUPOS_DADOS.map(grupo).join("") + '<button type="button" class="largo" data-acao="copiar-dados">Copiar todos os dados</button>';
    },
    notas(a) {
      return `<form id="nota"><textarea id="texto-nota" name="nota" rows="2" placeholder="Algo que a equipe precisa saber…" aria-label="Nova nota"></textarea><div><small>O cliente não vê.</small><button class="b">Salvar nota</button></div></form>${a.notas.length ? `<ul class="notas">${[...a.notas].reverse().map((n) => `<li><span class="rosto" aria-hidden="true">${esc(n.quem[0])}</span><p>${esc(n.texto)}<small>${esc(n.quem)}, às ${hora(n.t)}</small></p></li>`).join("")}</ul>` : '<p class="vazio">Nenhuma nota ainda.</p>'}`;
    },
  };
  const GRUPOS_DADOS = [["Cliente", ["nome_cliente", "papel_cliente"]], ["Veículo", ["placa", "veiculo", "renavam", "estado_registro"]], ["Compra e venda", ["vendedor", "comprador", "valor_venda", "nota_fiscal", "documento_transferencia", "assinatura", "proprietario", "procuracao"]], ["Serviço", ["servico", "financiamento", "debitos", "comunicado_venda", "escolha_placa", "placas", "guias", "vistoria"]]];
  const textoDados = (a) => [`Telefone: ${a.fone}`, ...A.CAMPOS.filter(([k]) => a.estado.ficha[k]).map(([k, r]) => `${r}: ${a.estado.ficha[k]}`)].join("\n");

  function ficha(a) {
    // Marca de amarelo o que acabou de entrar
    const tem = { ...a.estado.ficha }; for (const d of a.estado.documentos) tem["doc " + d.nome] = d.situacao; for (const t of a.estado.duvidas) tem["fazer " + t] = 1;
    const antes = a.vistos; mudou = (k) => (antes && tem[k] && antes[k] !== tem[k] ? ' class="novo"' : "");
    capa(a); abas(a); pintar($("ficha"), CONTEUDO[S.aba === "conversa" ? "resumo" : S.aba](a)); a.vistos = tem;
  }
  function atualizar(a) { lista(); if (a.id === S.aberto) { cabeca(a); pe(a); ficha(a); descer(); } }
  const estreito = () => innerWidth <= 1180;
  function aba(qual) { S.aba = qual; ficha(atual()); if (qual === "conversa") descer(); else { const c = $("col-ficha"); c.scrollTop = Math.min(c.scrollTop, $("capa").offsetHeight); } }
  function abrir(id) {
    const a = achar(id), t = $("t-atendimentos");
    S.aberto = a ? id : null; t.toggleAttribute("data-vazio", !a); document.body.classList.toggle("dentro", !!a);
    if (!a) return lista();
    // Na tela estreita, quem está esperando abre pelo resumo
    S.aba = estreito() && a.situacao === "fila" ? "resumo" : "conversa"; a.novas = 0; a.vistos = null; cabeca(a); pe(a); ficha(a); $("col-ficha").scrollTop = 0;
    $("msgs").innerHTML = a.msgs.map((m, i) => balao(m, a.msgs[i - 1])).join(""); lista(); descer(); setTimeout(descer, 120);
  }

  // ---------- documento ----------
  let docsAbertos = [], docAtual = 0;
  function documento() {
    const d = D.achar(docsAbertos[docAtual]), n = docsAbertos.length;
    pintar($("doc"), `<div class="topo-doc"><h2 id="doc-titulo">${esc(d.rotulo)}</h2>${n > 1 ? `<div class="passar"><button type="button" class="ico" data-acao="outro-doc" data-passo="-1" aria-label="Documento anterior">${I.voltar}</button><span>${docAtual + 1} de ${n}</span><button type="button" class="ico" data-acao="outro-doc" data-passo="1" aria-label="Próximo documento">${I.frente}</button></div>` : ""}<button type="button" data-acao="fechar-doc">Fechar</button></div>
      <div class="corpo-doc"><img src="${D.miniatura(d.id, true)}" ${D.medidas(d.id)} alt="Documento fictício, com os dados lidos marcados de amarelo"><div>${secao("O que o assistente leu", "", `<dl>${d.campos.map(([r, v]) => `<div><dt>${esc(r)}</dt><dd><span>${esc(v)}</span>${botaoCopiar(v, r)}</dd></div>`).join("")}</dl>`)}<p class="rodape">O assistente só lê. Quem confere e valida é a equipe.</p></div></div>`);
  }

  // ---------- hoje ----------
  function telaHoje() {
    const e = A.situacaoDaEquipe(new Date(agora())), por = (s) => atendimentos.filter((a) => a.situacao === s), f = fila(), comigo = atendimentos.filter(meu).length, tabela = $("t-hoje").querySelector("details")?.open, rola = $("t-hoje").querySelector(".rola")?.scrollTop;
    const esperando = f.length ? `<ul class="esperando">${f.map((a) => `<li><span class="tipo">${I[a.estado.ficha.servico] || I.fala}</span><div><a href="#atendimentos/${a.id}">${esc(P.nomeDe(a))}</a><p>${esc(P.PEDIDOS[a.id])}</p></div>${pilula(a)}<button type="button" data-acao="assumir-hoje" data-id="${a.id}">Assumir</button></li>`).join("")}</ul>` : '<p class="vazio">Ninguém esperando agora.</p>';
    const equipe = `<ul class="pessoas">${EQUIPE.map((p) => { const c = por("equipe").filter((a) => a.com === p.id), k = por("concluido").filter((a) => a.com === p.id).length; return `<li><span class="rosto">${p.nome[0]}</span><div><b>${p.nome}${p.id === S.eu ? ", você" : ""}</b><p>${c.length ? c.map((a) => `<a href="#atendimentos/${a.id}">${esc(P.nomeDe(a))}</a>`).join(", ") : "Livre agora"}</p></div><small>${k === 1 ? "1 concluído" : `${k} concluídos`}</small></li>`; }).join("")}</ul>`;
    pintar($("t-hoje"), P.hoje({ data: "Segunda-feira, 21 de dezembro de 2026", situacao: e.aberta ? "Equipe atendendo" : `Equipe volta ${e.volta}`, aberta: e.aberta, espera: esperando, equipe,
      agora: [["Esperando a equipe", f.length, f.length ? `a mais antiga${ha(minutos(f[0])) || " chegou agora"}` : "fila vazia"], ["Com a equipe", por("equipe").length, comigo ? `${comigo} com você` : "nenhuma com você"], ["Com o assistente", por("assistente").length, "ele responde sozinho"], ["Concluídas", por("concluido").length, "desde as 8h"]] }));
    if (tabela) $("t-hoje").querySelector("details").open = true; if (rola) $("t-hoje").querySelector(".rola").scrollTop = rola;
  }

  // ---------- clientes ----------
  function pessoas() {
    const m = new Map(), de = (nome, fone) => m.get(nome) || m.set(nome, { nome, fone, itens: [] }).get(nome);
    for (const a of atendimentos) { const f = a.estado.ficha; de(P.nomeDe(a), a.fone).itens.push({ id: a.id, tipo: f.servico, servico: P.servicoDe(a), veiculo: f.veiculo || "", placa: f.placa, data: diasAtras(ultima(a)) ? "Ontem" : "Hoje", situacao: estadoDe(a) }); }
    for (const h of P.HISTORICO) de(h.nome, h.fone).itens.push({ ...h, tipo: h.servico === "Transferência" ? "Transferência de propriedade" : h.servico, situacao: `Feito por ${h.quem}` });
    return [...m.values()].sort((x, y) => x.nome.localeCompare(y.nome, "pt-BR"));
  }
  function clientes() {
    const todas = pessoas(), achadas = todas.filter((c) => combina($("busca-clientes").value, [c.nome, c.fone, ...c.itens.map((i) => i.placa || "")])), c = todas.find((x) => x.nome === S.cliente), ver = c || (innerWidth > 760 ? achadas[0] : null);
    document.querySelector(".duas").toggleAttribute("data-aberto", !!c);
    pintar($("clientes"), achadas.map((x) => `<button type="button" class="cli" data-acao="cliente" data-nome="${esc(x.nome)}" ${x === ver ? 'aria-current="true"' : ""}><span class="rosto" aria-hidden="true">${esc(iniciais(x.nome))}</span><span><b>${esc(x.nome)}</b><small>${x.fone}</small></span><span class="chapas">${[...new Set(x.itens.map((i) => i.placa).filter(Boolean))].map(chapa).join("")}</span><small>${esc(x.itens[0].servico)}<br>${x.itens[0].data}</small></button>`).join("") || '<p class="vazio">Nenhum cliente encontrado. Tente parte do nome, a placa ou o final do telefone.</p>');
    if (!ver) return pintar($("cliente"), "");
    const carros = [...new Map(ver.itens.filter((i) => i.placa).map((i) => [i.placa, i.veiculo])).entries()].map(([p, v]) => [p, v || ver.itens.find((i) => i.placa === p && i.veiculo)?.veiculo || "Modelo não informado"]);
    pintar($("cliente"), `<button type="button" class="so-celular volta" data-acao="voltar-clientes">${I.voltar}Clientes</button><header class="quem-e"><span class="rosto" aria-hidden="true">${esc(iniciais(ver.nome))}</span><div><h2>${esc(ver.nome)}</h2><p>${ver.fone}${botaoCopiar(ver.fone, "telefone")}</p></div></header>
      ${carros.length ? `<ul class="carros">${carros.map(([p, v]) => `<li>${placaGrande(p)}<span>${esc(v.split(",")[0])}</span></li>`).join("")}</ul>` : ""}
      ${secao("Atendimentos", ver.itens.length, `<ol class="tempos">${ver.itens.map((i) => `<li class="${i.id ? "vivo-agora" : ""}"><i>${I[i.tipo] || I.fala}</i><div><b>${esc(i.servico)}</b><small>${i.data}. ${esc(i.situacao)}.</small>${i.apagado ? `<small>Documentos apagados em ${i.apagado}, pelo prazo de guarda.</small>` : ""}</div>${i.id ? `<button type="button" data-acao="abrir" data-id="${i.id}">Abrir conversa</button>` : ""}</li>`).join("")}</ol>`)}`);
  }

  // ---------- regras ----------
  const lerPreco = (t) => parseFloat(t.replace(/[^\d,.]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."));
  const dataCurta = (s) => s.split("-").reverse().join("/"), MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const folha = (s) => { const [a, m, d] = s.split("-"); return `<span class="folha"><i>${MESES[m - 1]}</i><b>${+d}</b><small>${a}</small></span>`; };
  const exemplo = (id, valor) => esc(P.EXEMPLOS[id]).replace(`{${id}}`, () => `<b>${A.moeda(valor).replace(" ", "\u00a0")}</b>`);
  function regras() {
    const pode = !!eu().editaRegras, nomes = [...P.GRUPOS.map(([n]) => n), "Feriados"], trava = pode ? "" : "disabled", mudadas = (i) => (P.GRUPOS[i]?.[1] || []).filter((id) => id in S.mudancas).length;
    $("quem-edita").textContent = pode ? "O assistente usa o que está aqui. Salvou, já vale na próxima mensagem." : "Só o responsável muda as regras. Você pode consultar.";
    pintar($("grupos"), nomes.map((n, i) => `<button type="button" role="tab" data-acao="grupo" data-i="${i}" aria-selected="${i === S.grupo}" tabindex="${i === S.grupo ? 0 : -1}">${n}${mudadas(i) ? `<i>${mudadas(i)}</i>` : ""}</button>`).join(""));
    const registro = S.registro.length ? secao("Últimas mudanças", "", `<ul class="mudancas">${S.registro.slice(0, 6).map((r) => `<li>${esc(r)}</li>`).join("")}</ul>`) : "";
    if (S.grupo === P.GRUPOS.length) $("regras").innerHTML = `<p class="explica">Nestes dias, o assistente atende e avisa quando a equipe volta.</p><ul class="feriados">${S.feriados.map(([a, b, n], i) => `<li>${folha(a)}${b ? `<span class="ate">a</span>${folha(b)}` : ""}<b>${esc(n)}</b>${pode ? `<button type="button" data-acao="tirar-feriado" data-i="${i}" aria-label="Tirar ${esc(n)}">Tirar</button>` : ""}</li>`).join("")}</ul>
      ${pode ? '<form id="novo-feriado"><label>Dia<input type="date" id="feriado-dia" name="dia" required></label><label>Nome<input id="feriado-nome" name="nome" required maxlength="60" autocomplete="off" placeholder="Ponte, recesso…"></label><button class="b">Incluir</button></form>' : ""}${registro}`;
    else $("regras").innerHTML = P.GRUPOS[S.grupo][1].map((id) => {
      const r = S.regras.find((x) => x.id === id), preco = r.tipo === "valor", v = S.mudancas[id] ?? (preco ? A.moeda(r.valor) : r.valor), classe = id in S.mudancas ? "mudou" : "";
      return `<div class="regra ${preco ? "de-preco" : ""}"><label for="r-${id}">${esc(r.rotulo)}${r.nota && r.situacao !== "escopo" ? `<small>${esc(r.nota)}</small>` : ""}</label>${preco ? `<input id="r-${id}" name="${id}" data-regra="${id}" class="preco ${classe}" inputmode="decimal" autocomplete="off" value="${esc(v)}" ${trava}><div class="fala"><small>O assistente fala assim</small><p data-exemplo="${id}">${exemplo(id, lerPreco(v))}</p></div>` : `<textarea id="r-${id}" name="${id}" data-regra="${id}" class="${classe}" rows="2" ${trava}>${esc(v)}</textarea>`}</div>`;
    }).join("") + registro;
    barra();
  }
  function barra() {
    const n = Object.keys(S.mudancas).length, conta = $("nav").querySelector("[data-tela=regras] i");
    $("salvar").hidden = !n || !eu().editaRegras; $("salvar-texto").textContent = n === 1 ? "1 mudança para salvar" : `${n} mudanças para salvar`; conta.hidden = !n; conta.textContent = n;
  }
  const registrar = (t) => S.registro.unshift(`${hora(agora())}, ${eu().nome}. ${t}`);

  // ---------- telas ----------
  const TELAS = [["atendimentos", "Atendimentos"], ["hoje", "Hoje"], ["clientes", "Clientes"], ["regras", "Regras"]];
  function rota() {
    const [tela, resto] = decodeURIComponent(location.hash.slice(1)).split("/");
    S.tela = TELAS.some(([t]) => t === tela) ? tela : "atendimentos";
    for (const [t] of TELAS) { $("t-" + t).hidden = t !== S.tela; const l = $("nav").querySelector(`[data-tela=${t}]`); if (t === S.tela) l.setAttribute("aria-current", "page"); else l.removeAttribute("aria-current"); }
    document.body.classList.remove("dentro");
    if (S.tela === "atendimentos") abrir(resto || (innerWidth > 760 ? S.aberto || fila()[0]?.id || atendimentos[0].id : null));
    if (S.tela === "hoje") telaHoje();
    if (S.tela === "clientes") { S.cliente = resto || null; clientes(); }
    if (S.tela === "regras") regras();
  }
  const ir = (h) => { if (location.hash === "#" + h) rota(); else location.hash = h; };
  function trilho() {
    const modo = escuro() ? `${I.sol}<span>Modo claro</span>` : `${I.lua}<span>Modo escuro</span>`, som = `${S.som ? I.som : I.mudo}<span>${S.som ? "Som ligado" : "Som desligado"}</span>`;
    pintar($("tema"), modo); pintar($("som"), som); $("som").setAttribute("aria-pressed", S.som);
    pintar($("eu"), `<span class="rosto">${eu().nome[0]}</span><span>${eu().nome}</span>`);
    pintar($("menu-eu"), `<p>${eu().nome}, ${eu().papel.toLowerCase()}</p><button type="button" class="so-celular" data-acao="tema">${modo}</button><button type="button" class="so-celular" data-acao="som">${som}</button><button type="button" data-acao="sair">Sair ou trocar de pessoa</button>`);
    document.querySelector("meta[name=theme-color]").content = escuro() ? "#0c1424" : "#0b2358";
  }

  // ---------- ações ----------
  function assumir(a, quem) {
    const antes = a.com; a.situacao = "equipe"; a.com = quem.id; a.desde = agora();
    mostrar(a, [P.falar(a, { de: "aviso", texto: `${quem.nome} assumiu a conversa.${antes ? "" : " O assistente parou de responder."}`, t: agora() })]);
    if (quem.id === S.eu && !a.rascunho && !a.msgs.some((m) => m.quem === quem.nome)) a.rascunho = `Oi, ${primeiro(a)}! Aqui é ${quem.artigo} ${quem.nome}, do HS Despachante. Já li a conversa e continuo daqui.`;
    atualizar(a);
  }
  function assumirEu() { const a = atual(); assumir(a, eu()); if (estreito()) aba("conversa"); if (innerWidth > 760) $("texto")?.focus({ preventScroll: true }); }
  const trocarDoc = (n) => { docAtual = (docAtual + n + docsAbertos.length) % docsAbertos.length; documento(); };
  async function copiar(b, texto) {
    if (b.ocupado) return; b.ocupado = true; const antes = b.innerHTML, ico = b.classList.contains("ico");
    try { await navigator.clipboard.writeText(texto); b.innerHTML = ico ? I.certo : "Copiado"; b.classList.add("copiado"); if (ico) avisar("Copiado."); } catch { if (ico) avisar("O navegador não deixou copiar."); else b.textContent = "Não copiou"; }
    setTimeout(() => { b.innerHTML = antes; b.classList.remove("copiado"); b.ocupado = false; }, 1600);
  }
  const ACOES = {
    menu: (b) => { const m = $(b.dataset.menu), abre = m.hidden; fecharMenus(); m.hidden = !abre; },
    tema: mudarTema, som: () => { S.som = !S.som; trilho(); tocar(); },
    sair: () => { $("entrar").hidden = false; $("pessoas").querySelector("button").focus(); },
    entrar: (b) => { S.eu = b.dataset.id; $("entrar").hidden = true; trilho(); S.aberto = null; ir("atendimentos"); },
    abrir: (b) => ir("atendimentos/" + b.dataset.id), voltar: () => ir("atendimentos"), aba: (b) => aba(b.dataset.aba),
    concluidos: () => { S.mostrarConcluidos = !S.mostrarConcluidos; lista(); },
    assumir: assumirEu, reabrir: assumirEu,
    "assumir-hoje": (b) => { assumir(achar(b.dataset.id), eu()); ir("atendimentos/" + b.dataset.id); },
    passar: (b) => { const a = atual(), p = pessoa(b.dataset.para); assumir(a, p); avisar(`${P.nomeDe(a)} agora está com ${p.nome}.`); },
    devolver: () => { const a = atual(); a.situacao = "assistente"; a.com = null; a.desde = agora(); mostrar(a, [P.falar(a, { de: "aviso", texto: "O assistente voltou a atender.", t: agora() })]); atualizar(a); seguir(a); },
    concluir: () => { const a = atual(), { com, desde } = a; a.situacao = "concluido"; a.desde = agora(); const m = P.falar(a, { de: "aviso", texto: `${eu().nome} concluiu o atendimento.`, t: agora() }); mostrar(a, [m]); atualizar(a);
      avisar(`Atendimento de ${primeiro(a)} concluído.`, "Desfazer", () => { a.situacao = "equipe"; a.com = com; a.desde = desde; a.msgs.splice(a.msgs.indexOf(m), 1); S.tela === "atendimentos" && a.id === S.aberto ? abrir(a.id) : lista(); }); },
    pronta: (b) => escrever(atual(), prontas(atual())[b.dataset.i][1]),
    anexar: (b) => enviar(atual(), "Segue o arquivo.", ARQUIVOS[b.dataset.i]),
    pedir: (b) => { if (estreito()) aba("conversa"); escrever(atual(), `${primeiro(atual())}, você consegue me mandar: ${minuscula(b.dataset.nome)}? Pode ser foto ou PDF.`); },
    copiar: (b) => copiar(b, b.dataset.texto), "copiar-resumo": (b) => copiar(b, A.resumoParaEquipe(atual().estado)), "copiar-dados": (b) => copiar(b, textoDados(atual())),
    documento: (b) => { docsAbertos = atual().msgs.flatMap((m) => m.docs || []); docAtual = docsAbertos.indexOf(b.dataset.doc); documento(); $("doc").showModal(); },
    "outro-doc": (b) => trocarDoc(+b.dataset.passo), "fechar-doc": () => $("doc").close(),
    cliente: (b) => ir("clientes/" + encodeURIComponent(b.dataset.nome)), "voltar-clientes": () => ir("clientes"),
    grupo: (b) => { S.grupo = +b.dataset.i; regras(); $("regras").scrollTop = 0; },
    descartar: () => { S.mudancas = {}; regras(); },
    salvar: () => {
      for (const [id, v] of Object.entries(S.mudancas)) { const r = S.regras.find((x) => x.id === id);
        if (r.tipo === "valor") { const n = lerPreco(v); registrar(`${r.rotulo.replace(/, a partir de$/, "")}: de ${A.moeda(r.valor)} para ${A.moeda(n)}`); r.valor = n; } else { registrar(`${r.rotulo}: texto novo`); r.valor = v.trim(); } }
      S.mudancas = {}; regras(); avisar("Salvo. O assistente já usa as regras novas.");
    },
    "tirar-feriado": (b) => { const [f] = S.feriados.splice(b.dataset.i, 1); registrar(`Feriado retirado: ${f[2]}`); regras(); avisar(`“${f[2]}” saiu da lista.`, "Desfazer", () => { S.feriados.push(f); S.feriados.sort(); S.registro.shift(); if (S.tela === "regras") regras(); }); },
  };
  const fecharMenus = () => document.querySelectorAll(".menu:not([hidden])").forEach((m) => { m.hidden = true; });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-acao]");
    if (b?.dataset.acao !== "menu" && !e.target.closest(".menu p")) fecharMenus();
    if (b) ACOES[b.dataset.acao](b);
  });
  document.addEventListener("keydown", (e) => {
    const t = e.target, digita = /^(INPUT|TEXTAREA)$/.test(t.tagName);
    if (e.key === "Escape") { const m = document.querySelector(".menu:not([hidden])"); if (m) { fecharMenus(); document.querySelector(`[data-menu="${m.id}"]`)?.focus(); } }
    if (e.key === "/" && !digita && !$("doc").open) { const b = { atendimentos: "busca", clientes: "busca-clientes" }[S.tela]; if (b) { e.preventDefault(); $(b).focus(); } }
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing && (t.id === "texto" || t.id === "texto-nota")) { e.preventDefault(); t.form.requestSubmit(); }
    const passo = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (passo && t.getAttribute?.("role") === "tab") { e.preventDefault(); const irmas = [...t.parentElement.children], outra = irmas[(irmas.indexOf(t) + passo + irmas.length) % irmas.length], dona = t.parentElement, s = seletor(outra); outra.click(); dona.querySelector(s)?.focus(); }
    else if (passo && $("doc").open && docsAbertos.length > 1 && !e.key.endsWith("p") && e.key !== "ArrowDown") trocarDoc(passo);
  });
  $("doc").addEventListener("click", (e) => { if (e.target === $("doc")) $("doc").close(); });
  document.addEventListener("submit", (e) => {
    e.preventDefault(); const a = atual();
    if (e.target.id === "escrever") { const t = $("texto").value.trim(); if (!t) return; $("texto").value = a.rascunho = ""; enviar(a, t); }
    if (e.target.id === "nota") { const t = $("texto-nota").value.trim(); if (!t) return; a.notas.push({ quem: eu().nome, texto: t, t: agora() }); ficha(a); $("texto-nota").focus(); }
    if (e.target.id === "novo-feriado") { const d = $("feriado-dia").value, n = $("feriado-nome").value.trim(); if (!d || !n) return; S.feriados.push([d, "", n]); S.feriados.sort(); registrar(`Feriado incluído: ${n}, ${dataCurta(d)}`); regras(); avisar("Feriado incluído."); }
  });
  document.addEventListener("input", (e) => {
    const t = e.target;
    if (t.id === "texto") atual().rascunho = t.value;
    if (t.id === "busca") lista();
    if (t.id === "busca-clientes") clientes();
    if (t.dataset.regra) { const r = S.regras.find((x) => x.id === t.dataset.regra), preco = r.tipo === "valor", n = preco && lerPreco(t.value), igual = preco ? n === r.valor : t.value.trim() === r.valor;
      if (igual || !t.value.trim()) delete S.mudancas[r.id]; else S.mudancas[r.id] = t.value; t.classList.toggle("mudou", !igual); if (preco) document.querySelector(`[data-exemplo=${r.id}]`).innerHTML = exemplo(r.id, n > 0 ? n : r.valor); barra(); }
  });
  document.addEventListener("change", (e) => {
    const t = e.target;
    if (t.dataset.tarefa) { const a = atual(), i = +t.dataset.tarefa; if (t.checked) a.feitas.add(i); else a.feitas.delete(i); ficha(a); }
    // Preço vazio ou zerado volta ao valor anterior
    if (t.dataset.regra) { const r = S.regras.find((x) => x.id === t.dataset.regra), n = lerPreco(t.value); if (r.tipo === "valor") { if (!(n > 0)) { delete S.mudancas[r.id]; t.classList.remove("mudou"); } else if (r.id in S.mudancas) S.mudancas[r.id] = A.moeda(n); t.value = A.moeda(n > 0 ? n : r.valor); } else if (!t.value.trim()) { t.value = r.valor; t.classList.remove("mudou"); } barra(); }
  });
  // Dica dos gráficos
  document.addEventListener("pointermove", (e) => {
    const c = e.target.closest?.("[data-dica]"), d = $("dica"); d.hidden = !c; if (!c) return;
    const [titulo, ...linhas] = c.dataset.dica.split("|"); d.replaceChildren(...[titulo, ...linhas].map((t, i) => { const x = document.createElement(i ? "span" : "b"); x.textContent = t; return x; }));
    const r = c.getBoundingClientRect(); d.style.left = Math.min(Math.max(r.left + r.width / 2, 110), innerWidth - 110) + "px"; d.style.top = r.top + "px";
  });

  // ---------- ao vivo: o assistente termina o atendimento da Camila, e depois chega um cliente novo ----------
  async function seguir(a) {
    if (a.seguindo || a.passo >= a.conversa.passos.length || !AO_VIVO.includes(a.id)) return;
    a.seguindo = true; const vale = () => a.situacao === "assistente";
    while (vale()) {
      await espera(5500); if (!vale()) break;
      if (a.falou !== a.passo) { mostrar(a, [P.clienteFala(a, agora())]); lista(); }
      await espera(1200); if (!vale()) break;
      digitando(a, "assistente"); await espera(2400); if (!vale()) { $("msgs").querySelector(".pontos")?.remove(); break; }
      mostrar(a, P.assistenteFala(a, agora(), S.regras)); atualizar(a);
      if (a.situacao === "fila") { tocar(); avisar(`${P.nomeDe(a)} está esperando a equipe.`, "Abrir", () => ir("atendimentos/" + a.id)); if (S.tela === "clientes") clientes(); }
    }
    a.seguindo = false;
  }
  const AO_VIVO = ["camila", "fabio"];
  async function aoVivo() {
    seguir(achar("camila")); await espera(50000);
    const a = P.montar(P.FICHAS.find((f) => f.id === "fabio"), S.regras);
    P.clienteFala(a, agora()); atendimentos.push(a); lista(); seguir(a);
  }

  $("nav").innerHTML = TELAS.map(([t, n]) => `<a href="#${t}" data-tela="${t}">${I[t]}<span>${n}</span><i hidden></i></a>`).join("");
  $("pessoas").innerHTML = EQUIPE.map((p) => `<button type="button" data-acao="entrar" data-id="${p.id}"><span class="rosto">${p.nome[0]}</span><span>${p.nome}<small>${p.papel}</small></span>${I.frente}</button>`).join("");
  trilho(); addEventListener("hashchange", rota); rota(); lista(); barra(); aoVivo();
  setInterval(() => { if (document.hidden) return; lista(); if (S.tela === "atendimentos" && atual()?.situacao === "fila") cabeca(atual()); }, 20000);
  // Os documentos são desenhados com a fonte da página: refaz quando ela chegar
  document.fonts?.ready.then(() => { D.limpar(); if (S.tela === "atendimentos" && atual()) { const v = atual().rascunho; abrir(S.aberto); atual().rascunho = v; } });
})(globalThis);
