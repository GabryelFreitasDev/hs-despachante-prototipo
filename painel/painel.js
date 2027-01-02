/* Tela do protótipo do painel. Tudo acontece na memória da página: recarregar volta ao começo. Os dados estão em dados.js. */
(function (g) {
  "use strict";
  const A = g.Agente, D = g.Documentos, P = g.Painel, { EQUIPE, MIN } = P, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const icone = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const I = { voltar: icone('<path d="M15 5l-7 7 7 7"/>'), mais: icone('<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>'), enviar: icone('<path d="M4 12h15M13 5l7 7-7 7"/>'), clipe: icone('<path d="M21 11.500 12.500 20a5.500 5.500 0 0 1-8-8L13 3.700a3.700 3.700 0 0 1 5.300 5.300L10 17.300a1.800 1.800 0 0 1-2.600-2.600L15 7"/>'), pronta: icone('<path d="M4 6h16M4 12h10M4 18h13"/>'),
    audio: icone('<path d="M4 10v4M8 6v12M12 9v6M16 4v16M20 10v4"/>'), arquivo: icone('<path d="M6 3h8l4 4v14H6zM14 3v5h4"/>'), som: icone('<path d="M4 9v6h4l5 4V5L8 9zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>'), mudo: icone('<path d="M4 9v6h4l5 4V5L8 9zM17 9.500l5 5M22 9.500l-5 5"/>') };

  const S = { eu: "marcos", tela: "", aberto: null, cliente: null, grupo: 0, som: true, mostrarConcluidos: false, regras: A.REGRAS_INICIAIS.map((r) => ({ ...r })), mudancas: {}, registro: [], feriados: P.FERIADOS.map((f) => [...f]) };
  const T0 = performance.now(), agora = () => P.INICIO + performance.now() - T0;
  let atendimentos = P.FICHAS.filter((f) => f.quando.length).map((f) => P.montar(f, S.regras));

  const pessoa = (id) => EQUIPE.find((p) => p.id === id), eu = () => pessoa(S.eu), achar = (id) => atendimentos.find((a) => a.id === id), atual = () => achar(S.aberto);
  const primeiro = (a) => P.nomeDe(a).split(" ")[0], meu = (a) => a.situacao === "equipe" && a.com === S.eu;
  const doisDigitos = (n) => String(n).padStart(2, "0"), hora = (t) => { const d = new Date(t); return `${doisDigitos(d.getHours())}:${doisDigitos(d.getMinutes())}`; };
  const diasAtras = (t) => Math.round((new Date(P.INICIO).setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5), dia = (t) => (diasAtras(t) ? "Ontem" : "Hoje");
  const ha = (t) => { const m = Math.max(0, Math.floor((agora() - t) / MIN)); return m < 1 ? "agora" : m < 60 ? `há ${m} min` : `há ${Math.floor(m / 60)} h`; };
  const limpo = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(), digitos = (s) => limpo(s).replace(/[^a-z0-9]/g, "");
  const combina = (busca, textos) => !busca.trim() || textos.some((t) => limpo(t).includes(limpo(busca.trim())) || (digitos(busca) && digitos(t).includes(digitos(busca))));
  const placa = (s) => { const p = A.conferirPlaca(s), antiga = p.ok && p.padrao === "antigo"; return { antiga, texto: antiga ? p.placa.slice(0, 3) + "-" + p.placa.slice(3) : p.placa }; };
  const chapa = (s) => { if (!s) return ""; const p = placa(s); return `<span class="chapa ${p.antiga ? "antiga" : ""}">${esc(p.texto)}</span>`; };

  // ---------- avisos e som ----------
  let audio;
  addEventListener("pointerdown", () => { try { audio ??= new AudioContext(); audio.resume(); } catch {} });
  function tocar() {
    if (!S.som || !audio) return;
    [660, 880].forEach((f, i) => { const o = audio.createOscillator(), v = audio.createGain(), t = audio.currentTime + i * 0.17; o.frequency.value = f; v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(0.16, t + 0.02); v.gain.exponentialRampToValueAtTime(0.0001, t + 0.34); o.connect(v).connect(audio.destination); o.start(t); o.stop(t + 0.36); });
  }
  function avisar(texto, botao, acao) {
    const d = document.createElement("div");
    d.innerHTML = `<p>${esc(texto)}</p>${botao ? `<button type="button">${esc(botao)}</button>` : ""}`;
    if (botao) d.querySelector("button").onclick = () => { d.remove(); acao(); };
    $("avisos").append(d); while ($("avisos").children.length > 2) $("avisos").firstChild.remove();
    setTimeout(() => d.remove(), botao ? 9000 : 4500);
  }

  // ---------- lista ----------
  const ultima = (a) => a.msgs[a.msgs.length - 1].t;
  function linha(a) {
    const fila = a.situacao === "fila", min = (agora() - a.desde) / MIN, quem = a.com === "celular" ? "Pelo celular" : a.com ? (a.com === S.eu ? "Com você" : `Com ${pessoa(a.com).nome}`) : "";
    return `<button type="button" class="linha ${fila ? "fila" : ""}" data-acao="abrir" data-id="${a.id}" ${a.id === S.aberto ? 'aria-current="true"' : ""}>
      <b>${esc(P.nomeDe(a))}</b>${fila ? `<time class="${min >= 15 ? "muito" : ""}">${ha(a.desde)}</time>` : `<time>${diasAtras(ultima(a)) ? "Ontem" : hora(ultima(a))}</time>`}
      <span class="tipo">${esc(P.servicoDe(a))} ${chapa(a.estado.ficha.placa)}</span>${a.novas ? `<span class="novas" aria-label="${a.novas} mensagem nova">${a.novas}</span>` : a.situacao === "equipe" ? `<span class="quem">${quem}</span>` : ""}</button>`;
  }
  function lista() {
    const busca = $("busca").value, sobe = (x, y) => x.desde - y.desde, desce = (x, y) => ultima(y) - ultima(x);
    const visiveis = atendimentos.filter((a) => combina(busca, [P.nomeDe(a), a.estado.ficha.placa || "", a.fone, P.servicoDe(a)])), de = (s, ordem) => visiveis.filter((a) => a.situacao === s).sort(ordem);
    const fila = de("fila", sobe), equipe = de("equipe", (x, y) => meu(y) - meu(x) || desce(x, y)), assistente = de("assistente", desce), fim = de("concluido", desce);
    const grupo = (titulo, itens, vazio) => (itens.length || (vazio && !busca) ? `<h2 class="grupo"><span>${titulo}</span><span>${itens.length || ""}</span></h2>${itens.map(linha).join("") || `<p class="nota" style="border:0">${vazio}</p>`}` : "");
    const abertoFim = S.mostrarConcluidos || busca;
    $("lista").innerHTML = (grupo("Esperando a equipe", fila, "Ninguém esperando agora.") + grupo("Com a equipe", equipe) + grupo("Com o assistente", assistente) +
      (fim.length ? `<button type="button" class="grupo" data-acao="concluidos" aria-expanded="${!!abertoFim}"><span>Concluídos hoje</span><span>${abertoFim ? "Esconder" : `Ver ${fim.length}`}</span></button>${abertoFim ? fim.map(linha).join("") : ""}` : "")) || `<p class="nota" style="border:0">Nada encontrado para "${esc(busca)}".</p>`;
    const n = atendimentos.filter((a) => a.situacao === "fila").length;
    $("conta-fila").hidden = !n; $("conta-fila").textContent = n; document.title = `${n ? `(${n}) ` : ""}Painel de atendimento`;
  }

  // ---------- conversa ----------
  const descer = () => { $("msgs").scrollTop = $("msgs").scrollHeight; };
  function balao(m, antes) {
    const novoDia = !antes || dia(antes.t) !== dia(m.t) ? `<p class="dia">${dia(m.t)}</p>` : "";
    if (m.de === "aviso") return `${novoDia}<p class="aviso">${esc(m.texto)}</p>`;
    const rotulo = m.de === "assistente" ? "Assistente" : m.de === "equipe" ? (m.quem === "celular" ? "Equipe, pelo celular" : m.quem) : "", repete = antes && antes.de === m.de && antes.quem === m.quem;
    return `${novoDia}<div class="m ${m.de}">${rotulo && !repete ? `<small>${esc(rotulo)}</small>` : ""}${m.docs?.length ? `<div class="fotos">${m.docs.map((id) => `<button type="button" data-acao="documento" data-doc="${id}"><img src="${D.miniatura(id)}" ${D.medidas(id)} alt="">${esc(D.achar(id).rotulo)}</button>`).join("")}</div>` : ""}
      ${m.audio ? `<div class="audio">${I.audio}Áudio de ${m.audio}, transcrito</div>` : ""}${m.arquivo ? `<div class="arquivo">${I.arquivo}${esc(m.arquivo)}</div>` : ""}${esc(m.texto)}<time>${hora(m.t)}</time></div>`;
  }
  function mostrar(a, novas) {
    if (a.id !== S.aberto) return;
    $("msgs").querySelector(".pontos")?.remove();
    for (const m of novas) $("msgs").insertAdjacentHTML("beforeend", balao(m, a.msgs[a.msgs.indexOf(m) - 1]));
    descer();
  }
  function digitando(a, de) { if (a.id !== S.aberto) return; $("msgs").insertAdjacentHTML("beforeend", `<div class="m ${de} pontos" aria-hidden="true"><i></i><i></i><i></i></div>`); descer(); }

  const estadoDe = (a) => ({ fila: `Esperando a equipe ${ha(a.desde)}`.replace(" agora", ""), assistente: "O assistente está atendendo", concluido: "Atendimento concluído", equipe: a.com === "celular" ? "A equipe respondeu pelo celular" : meu(a) ? "Com você" : `Com ${pessoa(a.com)?.nome}` })[a.situacao];
  function cabeca(a) {
    const principal = { fila: ["assumir", "Assumir"], assistente: ["assumir", "Assumir"], concluido: ["reabrir", "Reabrir"], equipe: meu(a) ? ["concluir", "Concluir"] : ["assumir", "Assumir"] }[a.situacao];
    const outros = a.situacao === "equipe" ? EQUIPE.filter((p) => p.id !== a.com && p.id !== S.eu) : EQUIPE.filter((p) => p.id !== S.eu);
    const menu = a.situacao === "concluido" ? "" : `<div class="ancora"><button type="button" class="so-icone" data-acao="menu" data-menu="menu-mais" aria-label="Mais opções" aria-haspopup="true">${I.mais}</button><div class="menu" id="menu-mais" hidden>${outros.map((p) => `<button type="button" data-acao="passar" data-para="${p.id}">Passar para ${p.nome}</button>`).join("")}${a.situacao !== "assistente" ? '<button type="button" data-acao="devolver">Devolver ao assistente</button>' : ""}</div></div>`;
    $("topo-conversa").innerHTML = `<button type="button" class="voltar" data-acao="voltar" aria-label="Voltar para a lista">${I.voltar}</button><div><h2>${esc(P.nomeDe(a))}</h2><small>${estadoDe(a)}</small></div>
      <div class="acoes"><button type="button" class="${meu(a) || a.situacao === "concluido" ? "" : "b"}" data-acao="${principal[0]}">${principal[1]}</button>${menu}</div>`;
  }
  const prontas = (a) => {
    const r = (id) => S.regras.find((x) => x.id === id).valor, faltam = a.estado.documentos.filter((d) => d.situacao !== "recebido").map((d) => minuscula(d.nome));
    return [...(faltam.length ? [["Pedir o que falta", `${primeiro(a)}, para continuar eu ainda preciso de: ${faltam.join(", ")}. Pode me mandar por aqui?`]] : []),
      ["Marcar a vistoria", "Qual dia e horário ficam melhores para a vistoria?"], ["Passar o endereço", `Estamos na ${r("endereco")}.`], ["Formas de pagamento", `Aceitamos ${minuscula(r("pagamento").split(". ")[0])}.`], ["Serviço pronto", `${primeiro(a)}, o seu serviço ficou pronto! Pode passar aqui para retirar. 😊`]];
  };
  const minuscula = (s) => (/^(ATPV|CNH|CRV|CND|CNPJ)/.test(s) ? s : s[0].toLowerCase() + s.slice(1));
  const ARQUIVOS = ["Orçamento.pdf", "Guia para pagamento.pdf", "Declaração para assinar.pdf"];
  function pe(a) {
    if (!meu(a)) {
      $("pe").innerHTML = `<p>${{ fila: "Assuma para responder ao cliente.", assistente: "O assistente responde sozinho. Assuma para escrever.", concluido: "Se o cliente escrever de novo, a conversa volta para o assistente.", equipe: a.com === "celular" ? "Assuma para continuar por aqui." : `${pessoa(a.com)?.nome} está respondendo.` }[a.situacao]}</p>`;
      return;
    }
    $("pe").innerHTML = `<form id="escrever"><div class="ancora"><button type="button" class="so-icone" data-acao="menu" data-menu="menu-prontas" aria-label="Respostas prontas" title="Respostas prontas" aria-haspopup="true">${I.pronta}</button><div class="menu sobe" id="menu-prontas" hidden>${prontas(a).map(([t], i) => `<button type="button" data-acao="pronta" data-i="${i}">${esc(t)}</button>`).join("")}</div></div>
      <div class="ancora"><button type="button" class="so-icone" data-acao="menu" data-menu="menu-anexo" aria-label="Enviar arquivo" title="Enviar arquivo" aria-haspopup="true">${I.clipe}</button><div class="menu sobe" id="menu-anexo" hidden><p>Arquivos de exemplo</p>${ARQUIVOS.map((n, i) => `<button type="button" data-acao="anexar" data-i="${i}">${n}</button>`).join("")}</div></div>
      <textarea id="texto" rows="1" placeholder="Responder" aria-label="Responder ao cliente"></textarea><button class="so-icone enviar" aria-label="Enviar">${I.enviar}</button></form>`;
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

  // ---------- ficha ----------
  function ficha(a) {
    const { ficha: f, documentos, particularidades, duvidas, resumo } = a.estado, campos = A.CAMPOS.filter(([k]) => f[k] && k !== "placa" && k !== "veiculo" && k !== "nome_cliente"), p = placa(f.placa), feitas = duvidas.filter((_, i) => a.feitas.has(i)).length;
    const antes = P.HISTORICO.filter((h) => h.nome === P.nomeDe(a));
    // Marca de amarelo o que acabou de entrar
    const agoraTem = {}, novo = (k, v) => { agoraTem[k] = v; return a.vistos && a.vistos[k] !== v ? ' class="novo"' : ""; };
    $("ficha").innerHTML = `
      ${resumo ? `<div id="resumo"><h3>Resumo do assistente</h3><p>${esc(resumo)}</p><button type="button" data-acao="copiar-resumo">Copiar</button></div>` : ""}
      ${duvidas.length ? `<div class="tarefas"><h3>Para fazer${feitas ? `, ${feitas} de ${duvidas.length} prontas` : ""}</h3>${duvidas.map((d, i) => `<label><input type="checkbox" data-tarefa="${i}" ${a.feitas.has(i) ? "checked" : ""}><span${novo("fazer " + d, "1")}>${esc(d)}</span></label>`).join("")}</div>` : ""}
      <div><div class="carro"><div class="placa ${f.placa ? "" : "vazia"} ${p.antiga ? "antiga" : ""}"><i>BRASIL</i><strong>${f.placa ? esc(p.texto) : "– – –"}</strong></div><div><b>${f.veiculo ? `<span${novo("veiculo", f.veiculo)}>${esc(f.veiculo)}</span>` : f.placa ? "Modelo não informado" : "Ainda sem placa"}</b>${f.placa ? `<button type="button" class="copiar" style="margin:6px 0 0" data-acao="copiar" data-texto="${esc(A.conferirPlaca(f.placa).placa)}">Copiar placa</button>` : ""}</div></div>
        <dl><div><dt>Telefone</dt><dd>${a.fone}</dd></div>${campos.map(([k, r]) => `<div><dt>${r}</dt><dd><span${novo(k, f[k])}>${esc(f[k])}</span>${k === "renavam" ? `<button type="button" class="copiar" data-acao="copiar" data-texto="${esc(f[k])}">Copiar</button>` : ""}</dd></div>`).join("")}</dl></div>
      ${documentos.length ? `<div><h3>Documentos</h3><ul class="docs">${documentos.map((d) => d.situacao === "recebido" ? `<li><button type="button" class="abre" data-acao="documento" data-doc="${a.imagens[d.nome]}"><img src="${D.miniatura(a.imagens[d.nome])}" alt=""><span${novo("doc " + d.nome, d.situacao)}>${esc(d.nome)}</span></button></li>` : `<li><i class="falta"></i><span>${esc(d.nome)}<br><em>Falta receber</em></span>${meu(a) ? `<button type="button" data-acao="pedir" data-nome="${esc(d.nome)}">Pedir</button>` : ""}</li>`).join("")}</ul></div>` : ""}
      ${particularidades.length ? `<div class="atencao"><h3>Atenção</h3><ul>${particularidades.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}
      ${antes.length ? `<div><h3>Já foi atendido antes</h3><p>${esc(antes[0].servico)}, ${esc(antes[0].veiculo)}, em ${antes[0].data}. <a href="#clientes/${encodeURIComponent(P.nomeDe(a))}">Ver histórico</a></p></div>` : ""}`;
    a.vistos = agoraTem;
  }
  function notas(a) {
    $("notas").innerHTML = `<h3>Observações da equipe</h3><ul>${a.notas.map((n) => `<li>${esc(n.texto)}<small>${esc(n.quem)}, ${hora(n.t)}</small></li>`).join("")}</ul><form id="nota"><textarea id="texto-nota" rows="1" placeholder="O cliente não vê" aria-label="Nova observação"></textarea><button>Salvar</button></form>`;
  }

  function atualizar(a) { lista(); if (a.id === S.aberto) { cabeca(a); pe(a); ficha(a); descer(); } }
  function aba(qual) { $("t-atendimentos").dataset.aba = qual; for (const q of ["conversa", "ficha"]) $("aba-" + q).setAttribute("aria-selected", q === qual); if (qual === "conversa") descer(); }
  function abrir(id) {
    const a = achar(id), t = $("t-atendimentos");
    S.aberto = a ? id : null; t.toggleAttribute("data-vazio", !a); document.body.classList.toggle("dentro", !!a);
    if (!a) return lista();
    a.novas = 0; a.vistos = null; aba("conversa"); cabeca(a); pe(a); ficha(a); notas(a); $("col-ficha").scrollTop = 0;
    $("msgs").innerHTML = a.msgs.map((m, i) => balao(m, a.msgs[i - 1])).join(""); lista(); descer(); setTimeout(descer, 120);
  }

  // ---------- documento ----------
  let docsAbertos = [], docAtual = 0;
  function documento() {
    const d = D.achar(docsAbertos[docAtual]), n = docsAbertos.length;
    $("doc").innerHTML = `<div class="topo-doc"><h2 id="doc-titulo">${esc(d.rotulo)}</h2>${n > 1 ? `<button type="button" data-acao="outro-doc" data-passo="-1" aria-label="Documento anterior">‹</button><span>${docAtual + 1} de ${n}</span><button type="button" data-acao="outro-doc" data-passo="1" aria-label="Próximo documento">›</button>` : ""}<button type="button" data-acao="fechar-doc">Fechar</button></div>
      <div class="corpo-doc"><img src="${D.miniatura(d.id, true)}" ${D.medidas(d.id)} alt="Documento fictício, com os dados lidos marcados de amarelo"><div><h3>O que o assistente leu</h3><dl>${d.campos.map(([r, v]) => `<div><dt>${esc(r)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl><small>O assistente só lê. Quem confere e valida é a equipe.</small></div></div>`;
  }

  // ---------- clientes ----------
  function pessoas() {
    const m = new Map(), de = (nome, fone) => m.get(nome) || m.set(nome, { nome, fone, itens: [] }).get(nome);
    for (const a of atendimentos) { const f = a.estado.ficha; de(P.nomeDe(a), a.fone).itens.push({ id: a.id, servico: P.servicoDe(a), veiculo: f.veiculo || "", placa: f.placa, data: diasAtras(ultima(a)) ? "Ontem" : "Hoje", situacao: estadoDe(a) }); }
    for (const h of P.HISTORICO) de(h.nome, h.fone).itens.push({ ...h, situacao: `Feito por ${h.quem}` });
    return [...m.values()].sort((x, y) => x.nome.localeCompare(y.nome, "pt-BR"));
  }
  function clientes() {
    const todas = pessoas(), achadas = todas.filter((c) => combina($("busca-clientes").value, [c.nome, c.fone, ...c.itens.map((i) => i.placa || "")])), c = todas.find((x) => x.nome === S.cliente);
    const largo = innerWidth > 760, ver = c || (largo ? achadas[0] : null);
    document.querySelector(".duas").toggleAttribute("data-aberto", !!c);
    $("clientes").innerHTML = achadas.map((x) => `<button type="button" class="cli" data-acao="cliente" data-nome="${esc(x.nome)}" ${x === ver ? 'aria-current="true"' : ""}><span><b>${esc(x.nome)}</b><small>${x.fone}</small></span><span class="chapas">${[...new Set(x.itens.map((i) => i.placa).filter(Boolean))].map(chapa).join("")}</span><small>${x.itens[0].data}</small></button>`).join("") || '<p class="nota" style="border:0;padding:20px 32px">Nenhum cliente encontrado.</p>';
    $("cliente").innerHTML = ver ? `<button type="button" class="so-celular" data-acao="voltar-clientes" style="margin-bottom:14px">Voltar</button><h2>${esc(ver.nome)}</h2><p>${ver.fone}</p><ul>${ver.itens.map((i) => `<li><b>${esc(i.servico)}</b><span>${[i.veiculo && esc(i.veiculo), i.placa && chapa(i.placa)].filter(Boolean).join(" ")}</span><small>${i.data}. ${esc(i.situacao)}.${i.apagado ? ` Documentos apagados em ${i.apagado}, pelo prazo de guarda.` : ""}</small>${i.id ? `<button type="button" data-acao="abrir" data-id="${i.id}">Abrir conversa</button>` : ""}</li>`).join("")}</ul>` : "";
  }

  // ---------- regras ----------
  const lerPreco = (t) => parseFloat(t.replace(/[^\d,.]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."));
  const dataCurta = (s) => s.split("-").reverse().join("/");
  function regras() {
    const pode = !!eu().editaRegras, nomes = [...P.GRUPOS.map(([n]) => n), "Feriados"], trava = pode ? "" : "disabled";
    $("quem-edita").textContent = pode ? "O assistente usa o que está aqui. Salvou, já vale na próxima mensagem." : "Só o responsável muda as regras. Você pode consultar.";
    $("grupos").innerHTML = nomes.map((n, i) => `<button type="button" role="tab" data-acao="grupo" data-i="${i}" aria-selected="${i === S.grupo}">${n}</button>`).join("");
    const registro = S.registro.length ? `<div class="mudancas"><h3>Últimas mudanças</h3><ul>${S.registro.slice(0, 6).map((r) => `<li>${esc(r)}</li>`).join("")}</ul></div>` : "";
    if (S.grupo === P.GRUPOS.length) $("regras").innerHTML = `<div class="feriados"><p class="vazio" style="padding:12px 0">Nestes dias, o assistente atende e avisa quando a equipe volta.</p><ul>${S.feriados.map(([a, b, n], i) => `<li><b>${b ? `${dataCurta(a).slice(0, 5)} a ${dataCurta(b)}` : dataCurta(a)}</b><span>${esc(n)}</span>${pode ? `<button type="button" data-acao="tirar-feriado" data-i="${i}">Tirar</button>` : ""}</li>`).join("")}</ul></div>
      ${pode ? '<form id="novo-feriado"><label>Dia<input type="date" id="feriado-dia" required></label><label>Nome<input id="feriado-nome" required maxlength="60" autocomplete="off"></label><button class="b">Incluir</button></form>' : ""}${registro}`;
    else $("regras").innerHTML = P.GRUPOS[S.grupo][1].map((id) => {
      const r = S.regras.find((x) => x.id === id), v = S.mudancas[id] ?? (r.tipo === "valor" ? A.moeda(r.valor) : r.valor), classe = id in S.mudancas ? "mudou" : "";
      return `<div class="regra"><label for="r-${id}">${esc(r.rotulo)}${r.nota && r.situacao !== "escopo" ? `<small>${esc(r.nota)}</small>` : ""}</label>${r.tipo === "valor" ? `<input id="r-${id}" data-regra="${id}" class="preco ${classe}" inputmode="decimal" value="${esc(v)}" ${trava}>` : `<textarea id="r-${id}" data-regra="${id}" class="${classe}" rows="2" ${trava}>${esc(v)}</textarea>`}</div>`;
    }).join("") + registro;
    barra();
  }
  function barra() {
    const n = Object.keys(S.mudancas).length;
    $("salvar").hidden = !n || !eu().editaRegras; $("salvar-texto").textContent = n === 1 ? "1 mudança para salvar" : `${n} mudanças para salvar`;
    $("conta-regras").hidden = !n; $("conta-regras").textContent = n;
  }
  const registrar = (t) => S.registro.unshift(`${hora(agora())}, ${eu().nome}. ${t}`);

  // ---------- telas ----------
  function rota() {
    const [tela, resto] = decodeURIComponent(location.hash.slice(1)).split("/");
    S.tela = ["atendimentos", "clientes", "regras"].includes(tela) ? tela : "atendimentos";
    for (const t of ["atendimentos", "clientes", "regras"]) { $("t-" + t).hidden = t !== S.tela; document.querySelector(`[data-tela=${t}]`).toggleAttribute("aria-current", t === S.tela); }
    document.body.classList.remove("dentro");
    if (S.tela === "atendimentos") abrir(resto || (innerWidth > 760 ? S.aberto || fila()[0]?.id || atendimentos[0].id : null));
    if (S.tela === "clientes") { S.cliente = resto || null; clientes(); }
    if (S.tela === "regras") regras();
  }
  const fila = () => atendimentos.filter((a) => a.situacao === "fila").sort((x, y) => x.desde - y.desde);
  const ir = (h) => { if (location.hash === "#" + h) rota(); else location.hash = h; };
  function trilho() {
    $("som").innerHTML = `${S.som ? I.som : I.mudo}${S.som ? "Som ligado" : "Som desligado"}`; $("som").setAttribute("aria-pressed", S.som);
    $("eu").innerHTML = `<span class="pessoa">${eu().nome[0]}</span>${eu().nome}`;
    $("menu-eu").innerHTML = `<p>${eu().nome}, ${eu().papel.toLowerCase()}</p><button type="button" data-acao="sair">Sair ou trocar de pessoa</button>`;
  }

  // ---------- ações ----------
  function assumir(a, quem) {
    const antes = a.com; a.situacao = "equipe"; a.com = quem.id; a.desde = agora();
    mostrar(a, [P.falar(a, { de: "aviso", texto: `${quem.nome} assumiu a conversa.${antes ? "" : " O assistente parou de responder."}`, t: agora() })]);
    if (quem.id === S.eu && !a.rascunho && !a.msgs.some((m) => m.quem === quem.nome)) a.rascunho = `Oi, ${primeiro(a)}! Aqui é ${quem.artigo} ${quem.nome}, do HS Despachante. Já li a conversa e continuo daqui.`;
    atualizar(a);
  }
  const trocarDoc = (n) => { docAtual = (docAtual + n + docsAbertos.length) % docsAbertos.length; documento(); };
  async function copiar(b, texto) { const antes = b.textContent; try { await navigator.clipboard.writeText(texto); b.textContent = "Copiado"; } catch { b.textContent = "Não copiou"; } setTimeout(() => { b.textContent = antes; }, 1600); }
  const ACOES = {
    menu: (b) => { const m = $(b.dataset.menu), abre = m.hidden; fecharMenus(); m.hidden = !abre; },
    som: () => { S.som = !S.som; trilho(); tocar(); },
    sair: () => { $("entrar").hidden = false; $("pessoas").querySelector("button").focus(); },
    entrar: (b) => { S.eu = b.dataset.id; $("entrar").hidden = true; trilho(); S.aberto = null; ir("atendimentos"); },
    abrir: (b) => ir("atendimentos/" + b.dataset.id), voltar: () => ir("atendimentos"), aba: (b) => aba(b.dataset.aba),
    concluidos: () => { S.mostrarConcluidos = !S.mostrarConcluidos; lista(); },
    assumir: () => { assumir(atual(), eu()); if (innerWidth > 760) $("texto")?.focus({ preventScroll: true }); },
    passar: (b) => { const a = atual(), p = pessoa(b.dataset.para); assumir(a, p); avisar(`${P.nomeDe(a)} agora está com ${p.nome}.`); },
    devolver: () => { const a = atual(); a.situacao = "assistente"; a.com = null; a.desde = agora(); mostrar(a, [P.falar(a, { de: "aviso", texto: "O assistente voltou a atender.", t: agora() })]); atualizar(a); seguir(a); },
    concluir: () => { const a = atual(), { com, desde } = a; a.situacao = "concluido"; a.desde = agora(); const m = P.falar(a, { de: "aviso", texto: `${eu().nome} concluiu o atendimento.`, t: agora() }); mostrar(a, [m]); atualizar(a);
      avisar(`Atendimento de ${primeiro(a)} concluído.`, "Desfazer", () => { a.situacao = "equipe"; a.com = com; a.desde = desde; a.msgs.splice(a.msgs.indexOf(m), 1); S.tela === "atendimentos" && a.id === S.aberto ? abrir(a.id) : lista(); }); },
    reabrir: () => assumir(atual(), eu()),
    pronta: (b) => escrever(atual(), prontas(atual())[b.dataset.i][1]),
    anexar: (b) => enviar(atual(), "Segue o arquivo.", ARQUIVOS[b.dataset.i]),
    pedir: (b) => { aba("conversa"); escrever(atual(), `${primeiro(atual())}, você consegue me mandar: ${minuscula(b.dataset.nome)}? Pode ser foto ou PDF.`); },
    copiar: (b) => copiar(b, b.dataset.texto), "copiar-resumo": (b) => copiar(b, A.resumoParaEquipe(atual().estado)),
    documento: (b) => { docsAbertos = atual().msgs.flatMap((m) => m.docs || []); docAtual = docsAbertos.indexOf(b.dataset.doc); documento(); $("doc").showModal(); },
    "outro-doc": (b) => { trocarDoc(+b.dataset.passo); $("doc").querySelector(`[data-passo="${b.dataset.passo}"]`).focus(); }, "fechar-doc": () => $("doc").close(),
    cliente: (b) => ir("clientes/" + encodeURIComponent(b.dataset.nome)), "voltar-clientes": () => ir("clientes"),
    grupo: (b) => { S.grupo = +b.dataset.i; regras(); $("regras").scrollTop = 0; $("grupos").children[S.grupo].focus(); },
    descartar: () => { S.mudancas = {}; regras(); },
    salvar: () => {
      for (const [id, v] of Object.entries(S.mudancas)) { const r = S.regras.find((x) => x.id === id);
        if (r.tipo === "valor") { const n = lerPreco(v); registrar(`${r.rotulo.replace(/, a partir de$/, "")}: de ${A.moeda(r.valor)} para ${A.moeda(n)}`); r.valor = n; } else { registrar(`${r.rotulo}: texto novo`); r.valor = v.trim(); } }
      S.mudancas = {}; regras(); avisar("Salvo. O assistente já usa as regras novas.");
    },
    "tirar-feriado": (b) => { const [f] = S.feriados.splice(b.dataset.i, 1); registrar(`Feriado retirado: ${f[2]}`); regras(); avisar(`"${f[2]}" saiu da lista.`, "Desfazer", () => { S.feriados.push(f); S.feriados.sort(); S.registro.shift(); if (S.tela === "regras") regras(); }); },
  };
  const fecharMenus = () => document.querySelectorAll(".menu:not([hidden])").forEach((m) => { m.hidden = true; });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-acao]");
    if (b?.dataset.acao !== "menu" && !e.target.closest(".menu p")) fecharMenus();
    if (b) ACOES[b.dataset.acao](b);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") fecharMenus();
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing && (e.target.id === "texto" || e.target.id === "texto-nota")) { e.preventDefault(); e.target.form.requestSubmit(); }
    if ($("doc").open && docsAbertos.length > 1 && (e.key === "ArrowLeft" || e.key === "ArrowRight")) trocarDoc(e.key === "ArrowLeft" ? -1 : 1);
  });
  $("doc").addEventListener("click", (e) => { if (e.target === $("doc")) $("doc").close(); });
  document.addEventListener("submit", (e) => {
    e.preventDefault(); const a = atual();
    if (e.target.id === "escrever") { const t = $("texto").value.trim(); if (!t) return; $("texto").value = a.rascunho = ""; enviar(a, t); }
    if (e.target.id === "nota") { const t = $("texto-nota").value.trim(); if (!t) return; a.notas.push({ quem: eu().nome, texto: t, t: agora() }); notas(a); $("texto-nota").focus(); }
    if (e.target.id === "novo-feriado") { const d = $("feriado-dia").value, n = $("feriado-nome").value.trim(); if (!d || !n) return; S.feriados.push([d, "", n]); S.feriados.sort(); registrar(`Feriado incluído: ${n}, ${dataCurta(d)}`); regras(); avisar("Feriado incluído."); }
  });
  document.addEventListener("input", (e) => {
    const t = e.target;
    if (t.id === "texto") atual().rascunho = t.value;
    if (t.id === "busca") lista();
    if (t.id === "busca-clientes") clientes();
    if (t.dataset.regra) { const r = S.regras.find((x) => x.id === t.dataset.regra), igual = r.tipo === "valor" ? lerPreco(t.value) === r.valor : t.value.trim() === r.valor; if (igual || !t.value.trim()) delete S.mudancas[r.id]; else S.mudancas[r.id] = t.value; t.classList.toggle("mudou", !igual); barra(); }
  });
  document.addEventListener("change", (e) => {
    const t = e.target;
    if (t.dataset.tarefa) { const a = atual(), i = +t.dataset.tarefa; if (t.checked) a.feitas.add(i); else a.feitas.delete(i); ficha(a); document.querySelector(`[data-tarefa="${i}"]`).focus(); }
    // Preço vazio ou zerado volta ao valor anterior
    if (t.dataset.regra) { const r = S.regras.find((x) => x.id === t.dataset.regra), n = lerPreco(t.value); if (r.tipo === "valor") { if (!(n > 0)) { delete S.mudancas[r.id]; t.classList.remove("mudou"); } else if (r.id in S.mudancas) S.mudancas[r.id] = A.moeda(n); t.value = A.moeda(n > 0 ? n : r.valor); } else if (!t.value.trim()) { t.value = r.valor; t.classList.remove("mudou"); } barra(); }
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
    const a = P.montar({ ...P.FICHAS.find((f) => f.id === "fabio") }, S.regras);
    a.estado = { ...a.estado }; P.clienteFala(a, agora()); atendimentos.push(a); lista(); seguir(a);
  }

  $("pessoas").innerHTML = EQUIPE.map((p) => `<button type="button" data-acao="entrar" data-id="${p.id}"><span class="pessoa">${p.nome[0]}</span><span>${p.nome}<small>${p.papel}</small></span></button>`).join("");
  trilho(); addEventListener("hashchange", rota); rota(); barra(); aoVivo();
  setInterval(() => { if (document.hidden) return; lista(); if (S.tela === "atendimentos" && atual()?.situacao === "fila") { const s = document.querySelector("#topo-conversa small"); if (s) s.textContent = estadoDe(atual()); } }, 20000);
  // Os documentos são desenhados com a fonte da página: refaz quando ela chegar
  document.fonts?.ready.then(() => { D.limpar(); if (S.tela === "atendimentos" && atual()) { const v = atual().rascunho; abrir(S.aberto); atual().rascunho = v; } });
})(globalThis);
