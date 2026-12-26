/* Tela da demonstração. Três momentos, um de cada vez: escolher o pedido, acompanhar a conversa, ver o que a equipe recebe. */
(function (g) {
  "use strict";
  const { CONVERSAS } = g.Roteiro, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const CLIPE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11.500 12.500 20a5.500 5.500 0 0 1-8-8L13 3.700a3.700 3.700 0 0 1 5.300 5.300L10 17.300a1.800 1.800 0 0 1-2.600-2.600L15 7"/></svg>';
  const FOLHA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h8l5 5v13H6zM14 3v5h5M9.500 13h6M9.500 17h6"/></svg>';
  const ENVIAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 5l7 7-7 7"/></svg>';
  const FEITO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.500l5.500 5.500L20 6.500"/></svg>';
  let corrida = 0, ultima = -1, conversa = null, passo = 0, empilhou = false;
  const extras = []; // outras opções do começo (ia.js)

  function tela(nome) {
    document.body.dataset.tela = nome;
    $("equipe").hidden = nome !== "equipe"; $("celular").hidden = nome === "equipe";
    [...$("etapas").children].forEach((li, i) => { if (i === ["inicio", "conversa", "equipe"].indexOf(nome)) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current"); });
  }
  const descer = () => { $("msgs").scrollTop = $("msgs").scrollHeight; };

  // ---------- começo ----------
  function inicio() {
    corrida++; conversa = null; tela("inicio");
    $("msgs").innerHTML = '<p class="pergunta">O que o cliente quer?</p>' +
      CONVERSAS.map((c, i) => `<button type="button" class="escolha" data-i="${i}">${esc(c.chamada)}<small>${esc(c.servico)}</small></button>`).join("") +
      extras.map((x, i) => `<button type="button" class="escolha" data-extra="${i}">${esc(x.chamada)}<small>${esc(x.nota)}</small></button>`).join("");
    $("acao").innerHTML = "<p>Exemplos com pessoas e documentos fictícios. No sistema, quem responde é a IA.</p>";
    $("msgs").scrollTop = 0;
  }
  // O botão de voltar do celular também leva ao começo
  function empilhar() { if (empilhou) return; try { history.pushState({ demo: 1 }, ""); empilhou = true; } catch {} }
  function voltar() { if (empilhou) history.back(); else inicio(); }
  addEventListener("popstate", () => { empilhou = false; inicio(); });

  // ---------- conversa ----------
  function falar(de, texto, docs = []) {
    document.querySelector(".pontos")?.remove();
    const arquivos = docs.map((nome) => `<span class="arquivo">${FOLHA}${esc(nome)}</span>`).join("");
    $("msgs").insertAdjacentHTML("beforeend", `<div class="m ${de} surge">${arquivos}${esc(texto)}</div>`);
    descer(); setTimeout(descer, 120);
  }
  function digitando(texto = "O assistente está escrevendo…") {
    document.querySelector(".pontos")?.remove();
    $("msgs").insertAdjacentHTML("beforeend", '<div class="pontos" aria-hidden="true"><i></i><i></i><i></i></div>');
    $("acao").innerHTML = `<p>${esc(texto)}</p>`; descer();
  }
  function abrir() { corrida++; tela("conversa"); $("msgs").innerHTML = ""; empilhar(); return corrida; }

  function comecar(i) { abrir(); ultima = i; conversa = CONVERSAS[i]; passo = 0; responder(); }
  async function responder() {
    const minha = corrida, p = conversa.passos[passo];
    $("acao").className = ""; $("acao").innerHTML = ""; // evita toque duplo
    falar("cliente", p.cliente, p.docs);
    for (const [i, texto] of p.agente.entries()) {
      await espera(i ? 500 : 450); if (minha !== corrida) return;
      digitando(p.docs && !i ? "O assistente está lendo o que chegou…" : undefined);
      await espera(p.docs && !i ? 1700 : 1100); if (minha !== corrida) return;
      falar("agente", texto);
    }
    passo++;
    const prox = conversa.passos[passo];
    $("acao").className = passo === 1 ? "primeira" : "";
    $("acao").innerHTML = prox
      ? `<p>Toque para responder como o cliente</p><button type="button" class="b verde" id="proxima"><span>${esc(prox.cliente)}</span>${prox.docs ? CLIPE : ENVIAR}</button>`
      : '<p>O cliente já foi atendido. Agora é com a equipe.</p><button type="button" class="b" id="ver-equipe">Ver o que a equipe recebe</button>';
    $("acao").querySelector("button").focus({ preventScroll: true });
    descer();
  }

  // ---------- equipe ----------
  function entrega({ nome, servico, veiculo, placa, chegou, falta }, outro = "Ver outro cliente") {
    const antiga = /^[A-Z]{3}\d{4}$/.test(placa || ""), numero = antiga ? placa.slice(0, 3) + "-" + placa.slice(3) : placa;
    tela("equipe");
    $("equipe").innerHTML = `<div class="barra"><b>Painel da equipe</b><span>1 cliente esperando</span></div>
      <div class="ficha"><h2 tabindex="-1">${esc(nome)}</h2><p>${esc(servico)}</p>
      ${placa || veiculo ? `<div class="carro">${placa ? `<div class="placa ${antiga ? "antiga" : ""}"><i>BRASIL</i><strong>${esc(numero)}</strong></div>` : ""}<span>${esc(veiculo)}</span></div>` : ""}
      <h3>O assistente já recolheu</h3><ul>${chegou.map((t) => `<li>${FEITO}${esc(t)}</li>`).join("")}</ul>
      <h3>Falta a equipe fazer</h3><ul class="falta">${falta.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div>
      <div class="fim"><button type="button" class="b" id="outro">${esc(outro)}</button></div>`;
    $("equipe").querySelector("h2").focus({ preventScroll: true });
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.i) comecar(+b.dataset.i);
    else if (b.dataset.extra) extras[+b.dataset.extra].abrir();
    else if (b.id === "proxima") responder();
    else if (b.id === "ver-equipe") entrega(conversa.entrega && { ...conversa, ...conversa.entrega });
    else if (b.id === "outro" || b.id === "voltar") voltar();
  });

  g.Demo = { extras, inicio, abrir, falar, digitando, entrega, espera, esc, CLIPE, ENVIAR, vale: (n) => n === corrida, naTela: () => document.body.dataset.tela };
  inicio();
})(globalThis);
