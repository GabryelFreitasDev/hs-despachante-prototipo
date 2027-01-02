/* Tela Hoje: situação de agora, quem espera, equipe e números dos últimos 30 dias. Só monta o HTML: quem chama é painel.js. */
(function (g) {
  "use strict";
  const P = g.Painel, TOPO = 25, soma = (v) => v.reduce((t, n) => t + n, 0), num = (n) => n.toLocaleString("pt-BR");

  function horas() {
    const { dentro, fora } = P.NUMEROS;
    const coluna = (h) => `<div class="hora" data-dica="${h}h às ${h + 1}h|${dentro[h]} com a equipe atendendo|${fora[h]} com a equipe fora">${fora[h] ? `<i class="fora" style="height:${(fora[h] / TOPO) * 100}%"></i>` : ""}${dentro[h] ? `<i class="dentro" style="height:${(dentro[h] / TOPO) * 100}%"></i>` : ""}</div>`;
    return `<figure class="grafico"><figcaption><h3>A que horas os clientes chamam</h3><p class="legenda"><span><i class="dentro"></i>Equipe atendendo</span><span><i class="fora"></i>Equipe fora, só o assistente</span></p></figcaption>
      <div class="plano" role="img" aria-label="Conversas por hora do dia. O pico é entre 9h e 11h, e há conversas à noite, das 17h às 21h, com a equipe fora."><div class="eixo">${[20, 10, 0].map((n) => `<span style="bottom:${(n / TOPO) * 100}%">${n}</span>`).join("")}</div><div class="horas">${dentro.map((_, h) => coluna(h)).join("")}</div>
        <div class="eixo-x">${[0, 6, 12, 18].map((h) => `<span style="left:${(h / 24) * 100}%">${h}h</span>`).join("")}</div></div>
      <details><summary>Ver em tabela</summary><table><thead><tr><th>Hora</th><th>Equipe atendendo</th><th>Equipe fora</th></tr></thead><tbody>${dentro.map((n, h) => (n + fora[h] ? `<tr><td>${h}h</td><td>${n}</td><td>${fora[h]}</td></tr>` : "")).join("")}</tbody></table></details></figure>`;
  }
  function servicos() {
    const maior = P.NUMEROS.servicos[0][1];
    return `<figure class="grafico"><figcaption><h3>O que mais pedem</h3></figcaption><ul class="barras">${P.NUMEROS.servicos.map(([n, v]) => `<li><span>${n}</span><div><i style="width:${(v / maior) * 100}%"></i><b>${v}</b></div></li>`).join("")}</ul></figure>`;
  }

  // agora: [[rótulo, número, detalhe, filtro]], espera e equipe já vêm em HTML de painel.js
  function hoje({ data, situacao, aberta, agora, espera, equipe }) {
    const { dentro, fora, minutosParaAssumir } = P.NUMEROS, total = soma(dentro) + soma(fora), semEquipe = soma(fora);
    return `<div class="cabeca lado"><div><h1>Hoje</h1><p>${data}</p></div><p class="selo ${aberta ? "ok" : "espera"}">${situacao}</p></div>
      <div class="rola"><dl class="agora">${agora.map(([r, n, d]) => `<div><dt>${r}</dt><dd><b>${n}</b><span>${d}</span></dd></div>`).join("")}</dl>
      <div class="par"><section><h2>Quem está esperando</h2>${espera}</section><section><h2>Equipe</h2>${equipe}</section></div>
      <section class="mes"><header><h2>Últimos 30 dias</h2><p>Números inventados, só para mostrar como fica.</p></header>
        <p class="frase">De <b>${num(total)}</b> conversas, <b>${num(semEquipe)}</b> chegaram com a equipe fora e foram atendidas na hora pelo assistente. No expediente, alguém da equipe assume em <b>${minutosParaAssumir} min</b>, em média.</p>
        <div class="par graficos">${horas()}${servicos()}</div></section></div>`;
  }
  P.hoje = hoje;
})(globalThis);
