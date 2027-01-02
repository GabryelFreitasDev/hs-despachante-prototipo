/* Dados fictícios do protótipo do painel: equipe, atendimentos, clientes, grupos de regras, feriados e números da tela Hoje.
   Também monta o resumo visual (resumoDe): pedido em uma frase, situação de cada ponto e de onde veio cada informação.
   Seis conversas vêm de demo/roteiro.js. As outras estão em EXTRAS, no mesmo formato. Sem tela aqui: teste.mjs confere tudo no Node. */
(function (g) {
  "use strict";
  const A = g.Agente, { CONVERSAS, ENCAMINHAR, aplicar } = g.Roteiro;

  const EQUIPE = [
    { id: "marcos", nome: "Marcos", artigo: "o", papel: "Responsável", editaRegras: true },
    { id: "bruna", nome: "Bruna", artigo: "a", papel: "Atendente" },
    { id: "rafael", nome: "Rafael", artigo: "o", papel: "Atendente" },
  ];

  // O protótipo se passa em uma segunda-feira, 21/12/2026, a partir das 10h24
  const INICIO = new Date(2026, 11, 21, 10, 24).getTime(), MIN = 60000;

  const OLA = "Sou o assistente virtual do HS Despachante – Jura";
  const EXTRAS = [
    { id: "gustavo", passos: [
      { cliente: "Bom dia! Minha CNH venceu mês passado, queria renovar. Vocês fazem isso?", audio: "0:11", agente: [`Bom dia! 😊 ${OLA} e ouvi seu áudio. Quem cuida de CNH é a nossa equipe, e eu já adianto o seu pedido.`, "Me passa seu nome completo?"],
        f: { servico: "CNH" }, q: ["Ver a renovação da CNH vencida"] },
      { cliente: "", agente: [ENCAMINHAR] } ] },
    { id: "vanessa", resumo: "Vanessa quer fazer o licenciamento do carro. É um serviço da equipe, então o assistente só anotou o nome e a placa.", passos: [
      { cliente: "Oi, preciso fazer o licenciamento do meu carro", agente: [`Oi! 😊 ${OLA}. Quem cuida do licenciamento é a nossa equipe. Me passa seu nome e a placa?`], f: { servico: "Licenciamento" } },
      { cliente: "Vanessa Moura, BRA4F52", agente: [ENCAMINHAR], f: { nome_cliente: "Vanessa Moura", placa: "BRA4F52" }, q: ["Consultar o licenciamento"] } ] },
    { id: "claudio", resumo: "Cláudio pediu os débitos do carro, registrado em Maringá, e autorizou as guias por {guia}.", passos: [
      { cliente: "Bom dia, queria ver os débitos do meu carro. É de Maringá, placa BRA9J14. Meu nome é Cláudio Reis", agente: [`Bom dia, Cláudio! 😊 ${OLA}. A consulta não tem custo, e quem faz é a equipe.`, "Se aparecer algum débito, quer que ela prepare as guias? Custa {guia}, valor fixo para uma ou mais."],
        f: { servico: "Consulta de débitos", nome_cliente: "Cláudio Reis", placa: "BRA9J14", estado_registro: "Maringá – PR" }, q: ["Consultar os débitos no Detran-PR"] },
      { cliente: "Pode preparar", agente: [ENCAMINHAR], f: { guias: "Preparar se houver débito" }, q: ["Mandar o resultado e as guias"] } ] },
    { id: "fabio", resumo: "Fábio comprou um carro registrado em Santa Catarina, então o valor da tabela não serve. Tem a ATPV-e e vai mandar mais tarde.", passos: [
      { cliente: "Bom dia! Comprei um carro em Santa Catarina. Vocês transferem?", agente: [`Bom dia! 😊 ${OLA}. Como o carro é de outro estado, a equipe monta o orçamento para você.`, "Me passa seu nome e a placa?"],
        f: { servico: "Transferência de propriedade", papel_cliente: "Comprador", estado_registro: "Santa Catarina" }, q: ["Montar o orçamento para carro de Santa Catarina"] },
      { cliente: "Fábio Nogueira, BRA7C31", agente: ["Anotado, Fábio! Você já tem a ATPV-e ou o recibo?"], f: { nome_cliente: "Fábio Nogueira", placa: "BRA7C31" }, d: { "ATPV-e ou recibo": "pendente", "Documento pessoal": "pendente", "Comprovante de endereço": "pendente" } },
      { cliente: "Tenho a ATPV-e, mando mais tarde", agente: [ENCAMINHAR], q: ["Cobrar a ATPV-e"] } ] },
  ];
  const conversa = (id) => [...CONVERSAS, ...EXTRAS].find((c) => c.id === id);

  // perfil: nome que aparece no WhatsApp antes de o cliente se apresentar. quando: minutos antes do início, um por passo já feito.
  // equipe: o que veio depois do assistente. Mensagem mandada pelo celular não diz quem foi, porque o número é um só.
  const FICHAS = [
    { id: "renato", perfil: "Renato Lima", fone: "(44) 95555-0118", quando: [41, 38, 35, 31, 27] },
    { id: "helena", perfil: "Helena Prado", fone: "(44) 95555-0164", quando: [29, 27, 22, 20, 14, 10] },
    { id: "diego", perfil: "Diego", fone: "(44) 95555-0137", quando: [11, 9, 6, 3] },
    { id: "camila", perfil: "Camila Rocha", fone: "(44) 95555-0102", quando: [5, 3] },
    { id: "gustavo", perfil: "Gustavo Pires", fone: "(44) 95555-0175", quando: [139],
      lembrete: { ha: 19, texto: "Oi, Gustavo! Ainda quer renovar a CNH? É só me passar seu nome completo, e eu encaminho para a equipe. 😊" } },
    { id: "paulo", perfil: "Paulo Teixeira", fone: "(44) 95555-0149", quando: [58, 55, 50, 47, 44, 42], com: "marcos", assumiu: 32, feitas: [0], novas: 1,
      equipe: [{ ha: 31, de: "equipe", quem: "Marcos", texto: "Oi, Paulo! Aqui é o Marcos. A declaração está pronta, segue para o seu pai assinar.", arquivo: "Declaração para assinar.pdf" }, { ha: 12, de: "cliente", texto: "Ele assinou! Posso levar o carro amanhã às 8h?" }],
      notas: [{ quem: "Marcos", ha: 30, texto: "Prefere mensagem. De manhã não consegue atender ligação." }] },
    { id: "sonia", perfil: "Sônia Barros", fone: "(44) 95555-0121", quando: [850, 848, 846, 844], com: "bruna", assumiu: 140, feitas: [0, 1],
      equipe: [{ ha: 128, de: "equipe", quem: "Bruna", texto: "Bom dia, Sônia! Aqui é a Bruna. Só o licenciamento de 2026 está em aberto. Segue a guia, e o nosso serviço fica em {guia}.", arquivo: "Guia de licenciamento.pdf" }, { ha: 95, de: "cliente", texto: "Obrigada! Pago hoje à tarde e te mando o comprovante" }] },
    { id: "vanessa", perfil: "Vanessa", fone: "(44) 95555-0190", quando: [74, 71], com: "celular", assumiu: 66,
      equipe: [{ ha: 66, de: "equipe", quem: "celular", texto: "Oi, Vanessa! Já estou vendo o licenciamento para você." }] },
    { id: "claudio", perfil: "Cláudio Reis", fone: "(44) 95555-0156", quando: [136, 134], com: "rafael", assumiu: 130, feitas: [0, 1], concluiu: 74,
      equipe: [{ ha: 118, de: "equipe", quem: "Rafael", texto: "Oi, Cláudio! Aqui é o Rafael. Consultei aqui e não há débitos no seu carro, então não precisa de guia." }, { ha: 110, de: "cliente", texto: "Que bom! Obrigado 👍" }] },
    { id: "fabio", perfil: "Fábio", fone: "(47) 95555-0183", quando: [] },
  ];

  // Serviços já terminados, de antes do protótipo
  const HISTORICO = [
    { nome: "Helena Prado", fone: "(44) 95555-0164", servico: "Transferência", veiculo: "Fiat Strada", placa: "BRA5D20", data: "14/08/2026", quem: "Bruna" },
    { nome: "Sônia Barros", fone: "(44) 95555-0121", servico: "Licenciamento", veiculo: "Renault Kwid", placa: "AAA0A00", data: "09/10/2025", quem: "Rafael", apagado: "09/04/2026" },
    { nome: "Eduardo Pacheco", fone: "(44) 95555-0112", servico: "2ª via de CRV", veiculo: "VW Gol", placa: "ABC4321", data: "03/11/2026", quem: "Marcos" },
    { nome: "Lívia Campos", fone: "(44) 95555-0143", servico: "Transferência", veiculo: "Jeep Compass", placa: "BRA3G77", data: "27/10/2026", quem: "Bruna" },
    { nome: "Lívia Campos", fone: "(44) 95555-0143", servico: "Consulta de débitos", veiculo: "Jeep Compass", placa: "BRA3G77", data: "21/10/2026", quem: "Rafael" },
    { nome: "Transportes Vale Verde Ltda", fone: "(44) 95555-0109", servico: "Primeiro emplacamento", veiculo: "Reboque Randon", placa: "BRA6H08", data: "05/05/2026", quem: "Marcos", apagado: "05/11/2026" },
  ];

  const GRUPOS = [
    ["Preços", ["valor_transferencia", "placas_carro", "placa_moto", "assinatura_digital", "escolha_placa", "guia"]],
    ["Transferência", ["inclui_transferencia", "valor_final", "prazo", "docs_pf", "docs_pj", "nome_divorcio", "assinatura", "cnd_limite", "debitos"]],
    ["Primeiro emplacamento", ["docs_0km", "vistoria_0km", "prazo_0km", "valor_0km", "formato_placa"]],
    ["Débitos e 2ª via", ["consulta_debitos", "docs_crv", "valor_crv"]],
    ["Atendimento", ["horario", "endereco", "local_vistoria", "tempo_servicos", "pagamento", "outros_servicos"]],
  ];
  const FERIADOS = [["2026-12-25", "2027-01-01", "Natal, recesso e Ano-Novo"], ["2027-02-08", "2027-02-09", "Carnaval"], ["2027-03-26", "", "Sexta-feira Santa"], ["2027-04-21", "", "Tiradentes"], ["2027-05-01", "", "Dia do Trabalho"], ["2027-05-10", "", "Aniversário de Maringá"], ["2027-05-27", "", "Corpus Christi"]];

  // Como o assistente fala cada valor. A tela de regras mostra a frase com o preço que está sendo digitado.
  const EXEMPLOS = {
    valor_transferencia: "Para veículo do Paraná sem financiamento, fica a partir de {valor_transferencia}, com honorários, taxas e vistoria. O atendente confirma o valor final.",
    placas_carro: "Se precisar trocar as placas do carro, o par fica em {placas_carro}.",
    placa_moto: "Se precisar trocar a placa da moto, ela fica em {placa_moto}.",
    assinatura_digital: "A equipe também faz a assinatura digital da ATPV-e, por {assinatura_digital}.",
    escolha_placa: "Para escolher a combinação da placa, a taxa do Detran é de {escolha_placa}.",
    guia: "A emissão das guias custa {guia}, valor fixo para uma ou mais.",
    cnd_limite: "Como quem vende é empresa e a venda passa de {cnd_limite}, a equipe vai verificar a CND.",
  };

  // Números inventados para a tela Hoje. Conversas dos últimos 30 dias, por hora: com a equipe atendendo e com a equipe fora (inclui fim de semana).
  const NUMEROS = {
    dentro: [0, 0, 0, 0, 0, 0, 0, 0, 15, 22, 20, 9, 0, 15, 17, 14, 12, 0, 0, 0, 0, 0, 0, 0],
    fora: [1, 0, 0, 0, 0, 0, 2, 8, 3, 3, 4, 6, 9, 2, 2, 2, 2, 8, 9, 10, 8, 5, 3, 1],
    servicos: [["Transferência", 96], ["Consulta de débitos", 38], ["Primeiro emplacamento", 27], ["Licenciamento", 16], ["2ª via de CRV", 14], ["CNH", 12], ["Outros", 9]],
    minutosParaAssumir: 9,
  };

  // ---------- resumo visual ----------
  // O pedido em uma frase. No sistema, a IA escreve junto com o resumo.
  const PEDIDOS = {
    renato: "Comprou uma moto zero e quer emplacar, escolhendo a placa.", helena: "Vendeu um carro da empresa e quer fazer a transferência.",
    diego: "Quer transferir um carro financiado e pediu para falar com uma pessoa.", camila: "Comprou um carro e quer passar para o nome dela.",
    gustavo: "Quer renovar a CNH, que venceu no mês passado.", paulo: "O pai perdeu o recibo do carro e precisa da 2ª via.",
    sonia: "Quer saber se o carro tem débito e já autorizou as guias.", vanessa: "Quer fazer o licenciamento do carro.",
    claudio: "Quer saber se o carro tem débito e já autorizou as guias.", fabio: "Comprou um carro em Santa Catarina e quer transferir.",
  };
  // O que a equipe precisa saber em cada serviço. "feito" liga o ponto à tarefa: marcou a tarefa, o ponto fica conferido.
  const PONTO = {
    estado_registro: { rotulo: "Registrado em" },
    financiamento: { rotulo: "Financiamento", feito: /^consultar.*financiamento/i },
    debitos: { rotulo: "Débitos", feito: /^(consultar|conferir).*débitos/i, falta: "Falta consultar", pronto: "Consulta feita" },
    comunicado_venda: { rotulo: "Comunicado de venda", feito: /^conferir.*comunicado/i },
    assinatura: { rotulo: "Assinatura" },
    nota_fiscal: { rotulo: "Nota fiscal" },
    escolha_placa: { rotulo: "Placa escolhida", feito: /placa .*disponível/i },
    guias: { rotulo: "Guias", feito: /guias$/i },
    vistoria: { rotulo: "Vistoria", feito: /marcar a vistoria/i, falta: "Falta marcar" },
  };
  const PONTOS = {
    "Transferência de propriedade": ["estado_registro", "financiamento", "debitos", "assinatura", "vistoria"],
    "Primeiro emplacamento": ["nota_fiscal", "financiamento", "escolha_placa", "vistoria"],
    "Consulta de débitos": ["estado_registro", "debitos", "guias"],
    "2ª via de CRV": ["estado_registro", "financiamento", "debitos", "comunicado_venda", "vistoria"],
  };
  const PRECO = { valor_transferencia: "Transferência, a partir de", guia: "Guias, por", escolha_placa: "Escolha da placa, por" };
  const limpar = (v) => String(v).replace(/, (segundo [oa] cliente|a confirmar)$/, "");
  // estado: documento (lido de um documento), cliente (só o cliente disse), confirmar, regra, equipe (conferido) ou falta
  function pontosDe(a) {
    const f = a.estado.ficha, feitas = a.estado.duvidas.filter((_, i) => a.feitas.has(i));
    const pontos = (PONTOS[f.servico] || []).map((k) => {
      const p = PONTO[k], v = f[k], conferido = p.feito && feitas.some((t) => p.feito.test(t));
      const estado = conferido ? "equipe" : !v ? "falta" : a.origem[k]?.de === "documento" ? "documento" : /a confirmar$/.test(v) ? "confirmar" : k === "vistoria" ? "regra" : "cliente";
      return { k, rotulo: p.rotulo, estado, doc: a.origem[k]?.doc, valor: v ? limpar(v).replace(/^Pediu /, "") : conferido ? p.pronto || "Feito" : p.falta || "Falta saber" };
    });
    for (const [id, valor] of a.informados) if (PRECO[id]) pontos.push({ k: id, rotulo: "Preço já informado", estado: "dito", valor: `${PRECO[id]} ${A.moeda(valor)}` });
    return pontos;
  }
  function veiculoDe(a) {
    const [modelo = "", ano = "", cor = ""] = (a.estado.ficha.veiculo || "").split(", "), t = (modelo + " " + a.conversa.passos.map((p) => p.cliente).join(" ")).toLowerCase();
    return { modelo, ano, cor, tipo: /\bmoto\b|honda cg/.test(t) ? "moto" : "carro" };
  }
  function resumoDe(a) {
    const docs = a.estado.documentos, pedida = /^Pediu (\w+)/.exec(a.estado.ficha.escolha_placa || "");
    return { pedido: a.estado.ficha.servico ? PEDIDOS[a.id] : "", pontos: pontosDe(a), veiculo: veiculoDe(a), placaPedida: pedida ? pedida[1] : "", recebidos: docs.filter((d) => d.situacao === "recebido").length, total: docs.length,
      tarefas: a.estado.duvidas.map((texto, i) => ({ i, texto, feita: a.feitas.has(i) })) };
  }

  const CURTO = { "Transferência de propriedade": "Transferência" };
  const nomeDe = (a) => a.estado.ficha.nome_cliente || a.perfil;
  const servicoDe = (a) => { const s = a.estado.ficha.servico || ""; return CURTO[s] || s || "Ainda sem serviço"; };
  const preencher = (regras) => (t) => t.replace(/\{(\w+)\}/g, (_, id) => A.moeda(regras.find((r) => r.id === id).valor)).replace(/R\$ /g, "R$\u00a0");

  // ---------- andamento ----------
  function falar(a, m) { a.msgs.push(m); return m; }
  const passoAtual = (a) => a.conversa.passos[a.passo];
  function clienteFala(a, t) { const p = passoAtual(a); a.falou = a.passo; return falar(a, { de: "cliente", texto: p.cliente, docs: p.docs || [], audio: p.audio, t }); }
  const SO_CLIENTE = new Set(["servico", "papel_cliente", "financiamento", "vistoria"]); // nunca vêm de documento
  // Aplica o passo e devolve as mensagens do assistente. No último, o atendimento entra na fila.
  function assistenteFala(a, t, regras) {
    const p = passoAtual(a), fim = a.passo === a.conversa.passos.length - 1, pr = preencher(regras);
    a.estado = aplicar(a.estado, { ...a.conversa, resumo: a.conversa.resumo || "" }, a.passo, pr);
    // Liga cada documento recebido à imagem enviada, na mesma ordem do roteiro
    Object.entries(p.d || {}).filter(([, s]) => s === "recebido").forEach(([nome], i) => { if (p.docs?.[i]) a.imagens[nome] = p.docs[i]; });
    Object.entries(p.d || {}).forEach(([nome, s]) => { if (s === "recebido") a.chegou[nome] = t; });
    // Guarda de onde veio cada informação e quais preços o cliente já ouviu
    for (const k of Object.keys(p.f || {})) a.origem[k] = p.docs && !SO_CLIENTE.has(k) ? { de: "documento", doc: p.docs[0] } : { de: "cliente" };
    for (const [, id] of p.agente.join(" ").matchAll(/\{(\w+)\}/g)) a.informados.set(id, regras.find((r) => r.id === id).valor);
    const novas = p.agente.map((texto) => falar(a, { de: "assistente", texto: pr(texto), docs: [], t }));
    a.passo++;
    if (fim) { a.situacao = "fila"; a.desde = t; novas.push(falar(a, { de: "aviso", texto: "O assistente passou o atendimento para a equipe.", t })); }
    return novas;
  }
  function montar(f, regras) {
    const a = { id: f.id, perfil: f.perfil, fone: f.fone, conversa: conversa(f.id), passo: 0, situacao: "assistente", com: null, desde: INICIO, msgs: [], estado: A.estadoInicial(), imagens: {}, chegou: {}, origem: {}, informados: new Map(), feitas: new Set(f.feitas), novas: f.novas || 0, notas: (f.notas || []).map((n) => ({ ...n, t: INICIO - n.ha * MIN })), rascunho: "", vistos: null };
    for (const ha of f.quando) { clienteFala(a, INICIO - ha * MIN); assistenteFala(a, INICIO - ha * MIN + MIN / 2, regras); }
    if (f.lembrete) { falar(a, { de: "aviso", texto: "Sem resposta há 2 horas. O assistente lembra uma vez, no mesmo dia.", t: INICIO - f.lembrete.ha * MIN }); falar(a, { de: "assistente", texto: f.lembrete.texto, docs: [], t: INICIO - f.lembrete.ha * MIN }); }
    if (f.com) {
      const quem = EQUIPE.find((p) => p.id === f.com);
      a.situacao = "equipe"; a.com = f.com; a.desde = INICIO - f.assumiu * MIN;
      const pr = preencher(regras), aviso = { de: "aviso", texto: quem ? `${quem.nome} assumiu a conversa.` : "Alguém da equipe respondeu pelo celular. O assistente parou de responder aqui.", t: a.desde };
      if (quem) falar(a, aviso);
      for (const m of f.equipe) falar(a, { docs: [], ...m, texto: pr(m.texto), t: INICIO - m.ha * MIN });
      if (!quem) falar(a, aviso);
    }
    if (f.concluiu) { a.situacao = "concluido"; a.desde = INICIO - f.concluiu * MIN; falar(a, { de: "aviso", texto: `${EQUIPE.find((p) => p.id === f.com).nome} concluiu o atendimento.`, t: a.desde }); }
    return a;
  }

  g.Painel = { EQUIPE, INICIO, MIN, EXTRAS, FICHAS, HISTORICO, GRUPOS, FERIADOS, EXEMPLOS, NUMEROS, PEDIDOS, nomeDe, servicoDe, falar, clienteFala, assistenteFala, montar, conversa, resumoDe, pontosDe };
})(globalThis);
