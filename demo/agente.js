/* Lógica do pré-atendente, sem tela: regras editáveis, travas e ficha. As instruções da IA ficam em prompt.js.
   Funciona no navegador (globalThis.Agente) e no Node (teste.mjs). */
(function (g) {
  "use strict";

  const MENSAGEM_ENCAMINHAMENTO =
    "Entendi! 😊 Para garantir que você receba a orientação correta, vou encaminhar sua solicitação para nossa equipe. Um de nossos atendentes dará continuidade à conversa, esclarecendo suas dúvidas e alinhando os detalhes do serviço.";

  const MENSAGEM_SEGURA =
    "Essa parte eu preciso confirmar com a nossa equipe antes de te passar, para não te informar nada errado. Já deixei anotado aqui.";

  // situacao: "fonte" = conferido em fonte oficial; "escopo" = veio do escopo do cliente; "confirmar" = depende da resposta dele
  const REGRAS_INICIAIS = [
    { id: "valor_transferencia", tipo: "valor", valor: 550, situacao: "confirmar",
      rotulo: "Transferência de veículo do Paraná sem financiamento",
      nota: "Falta saber se inclui taxas do Detran e vistoria." },
    { id: "prazo", tipo: "texto", valor: "60 dias a partir do preenchimento do recibo, para veículo do Paraná", situacao: "confirmar",
      rotulo: "Prazo para transferir",
      nota: "Os 60 dias conferem com o site do Detran-PR. Falta saber quando a contagem começa." },
    { id: "assinatura", tipo: "texto", situacao: "fonte",
      valor: "A ATPV-e precisa de assinatura eletrônica desde 26/11/2026. Firma em cartório vale para o recibo antigo de papel e para ATPV-e com firma reconhecida até 25/11/2026",
      rotulo: "Assinatura da ATPV-e", nota: "Portaria 1913/2026 do Detran-PR." },
    { id: "cnd_limite", tipo: "valor", valor: 87493.73, situacao: "fonte",
      rotulo: "CND quando a vendedora é empresa e a venda passa de",
      nota: "Portaria MPS/MF 13/2026. O escopo citava R$ 85 mil." },
    { id: "docs_pf", tipo: "texto", valor: "Documento pessoal com foto e comprovante de endereço", situacao: "fonte",
      rotulo: "Documentos do comprador pessoa física", nota: "Site do Detran-PR." },
    { id: "docs_pj", tipo: "texto", valor: "Contrato social", situacao: "confirmar",
      rotulo: "Documentos quando há empresa",
      nota: "O Detran-PR pede também CNPJ, documento do representante e comprovante de poderes." },
    { id: "debitos", tipo: "texto", valor: "Débitos impeditivos precisam estar quitados para transferir", situacao: "fonte",
      rotulo: "Débitos", nota: "Site do Detran-PR." },
    { id: "docs_0km", tipo: "texto", valor: "Nota fiscal, documento pessoal e comprovante de endereço. Para empresa, nota fiscal e contrato social", situacao: "escopo",
      rotulo: "Documentos do primeiro emplacamento", nota: "Do seu escopo." },
    { id: "vistoria_0km", tipo: "texto", valor: "Carros e motos não precisam. Caminhões, reboques e carretas: a equipe confirma", situacao: "confirmar",
      rotulo: "Vistoria no primeiro emplacamento", nota: "Carro e moto conferem com o Detran-PR. Falta confirmar os demais." },
    { id: "valor_0km", tipo: "texto", valor: "Sem valor cadastrado. A equipe faz o orçamento", situacao: "confirmar",
      rotulo: "Preço do primeiro emplacamento", nota: "Depende de placas, instalação e escolha da combinação." },
    { id: "escolha_placa", tipo: "valor", valor: 150, situacao: "confirmar",
      rotulo: "Escolha da combinação da placa", nota: "Falta saber se é taxa, honorário ou a soma." },
    { id: "consulta_debitos", tipo: "texto", valor: "Sem custo para veículo do Paraná. Outros estados vão direto para a equipe", situacao: "escopo",
      rotulo: "Consulta de débitos", nota: "Do seu escopo." },
    { id: "guia", tipo: "valor", valor: 10, situacao: "confirmar",
      rotulo: "Emissão de guias, a partir de", nota: "Falta saber como o preço muda com a quantidade." },
    { id: "docs_crv", tipo: "texto", valor: "Placa, documento pessoal do proprietário, declaração assinada e vistoria. Terceiro apresenta procuração", situacao: "confirmar",
      rotulo: "Documentos da 2ª via de CRV", nota: "O Detran-PR lista também endereço e débitos quitados." },
    { id: "valor_crv", tipo: "texto", valor: "Sem preço fechado. Depende de financiamento, município de registro e onde o proprietário mora", situacao: "escopo",
      rotulo: "Preço da 2ª via de CRV", nota: "Do seu escopo." },
  ];

  const CAMPOS = [
    ["nome_cliente", "Cliente"],
    ["servico", "Serviço"],
    ["papel_cliente", "Cliente é"],
    ["veiculo", "Veículo"],
    ["placa", "Placa"],
    ["renavam", "Renavam"],
    ["estado_registro", "Registrado em"],
    ["documento_transferencia", "Documento de transferência"],
    ["assinatura", "Assinatura"],
    ["vendedor", "Vendedor"],
    ["comprador", "Comprador"],
    ["valor_venda", "Valor da venda"],
    ["proprietario", "Proprietário"],
    ["procuracao", "Procuração"],
    ["nota_fiscal", "Nota fiscal"],
    ["escolha_placa", "Escolha de placa"],
    ["placas", "Placas e instalação"],
    ["guias", "Guias"],
    ["financiamento", "Financiamento"],
    ["vistoria", "Vistoria"],
  ];

  const estadoInicial = () => ({
    status: "agente", ficha: {}, documentos: [], particularidades: [], duvidas: [], motivo: "", resumo: "", travas: [],
  });

  // ---------- formatos ----------
  const so = (s) => String(s ?? "").replace(/\D/g, "");
  const moeda = (n) => "R$ " + Number(n).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  function conferirPlaca(s) {
    const p = String(s ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (/^[A-Z]{3}\d[A-Z]\d{2}$/.test(p)) return { ok: true, placa: p, padrao: "Mercosul" };
    if (/^[A-Z]{3}\d{4}$/.test(p)) return { ok: true, placa: p, padrao: "antigo" };
    return { ok: false, placa: p };
  }

  function conferirRenavam(s) {
    const d = so(s).padStart(11, "0");
    if (!so(s) || d.length !== 11 || /^(\d)\1+$/.test(d)) return false;
    const pesos = [3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const r = (pesos.reduce((t, p, i) => t + p * +d[i], 0) * 10) % 11;
    return (r === 10 ? 0 : r) === +d[10];
  }

  // Valores escritos com R$ (inclui "R$ 85 mil")
  function valoresEmReais(texto) {
    return [...String(texto ?? "").matchAll(/R\$\s*(\d[\d.]*(?:,\d{1,2})?)\s*(mil\b)?/gi)].map((m) => {
      const n = parseFloat(m[1].replace(/\.(?=\d{3}\b)/g, "").replace(/\.$/, "").replace(",", "."));
      return m[2] ? n * 1000 : n;
    });
  }

  // Qualquer número que o cliente ou um documento tenha trazido
  function numerosDoTexto(texto) {
    return [...String(texto ?? "").matchAll(/(\d[\d.]*(?:,\d{1,2})?)\s*(mil\b)?/gi)].map((m) => {
      const n = parseFloat(m[1].replace(/\.(?=\d{3}\b)/g, "").replace(/\.$/, "").replace(",", "."));
      return m[2] ? n * 1000 : n;
    });
  }

  // ---------- travas ----------
  // Conferem o texto da IA antes de ele chegar ao cliente. Devolve o motivo do bloqueio ou null.
  function motivoDeBloqueio(mensagem, permitidos) {
    const fora = valoresEmReais(mensagem).filter((v) => !permitidos.some((p) => Math.abs(p - v) < 0.01));
    if (fora.length) return `Valor fora da tabela: ${fora.map(moeda).join(", ")}`;
    if (/\b(consultei|acabei de consultar|já consultamos|consultamos no detran|verifiquei no detran)\b/i.test(mensagem) && !/\bnão\s+(consultei|consultamos|verifiquei)/i.test(mensagem))
      return "Afirmou ter feito uma consulta que não aconteceu";
    if (/(documentos?|documentação|cnh|atpv-e|contrato|certidão|comprovante|recibo)[^.!?]{0,40}(?<!não )\b(está|estão|foi|foram)\s+(validad|aprovad)/i.test(mensagem))
      return "Afirmou que um documento foi validado";
    return null;
  }

  // ---------- aplicar resposta ----------
  const txt = (v, max = 600) => (typeof v === "string" || typeof v === "number" ? String(v).trim().slice(0, max) : "");
  const lista = (v) => (Array.isArray(v) ? v.map((x) => txt(x, 300)).filter(Boolean).slice(0, 12) : []);

  function valoresPermitidos(regras, conversa, documentos) {
    return [
      ...regras.filter((r) => r.tipo === "valor").map((r) => Number(r.valor)),
      ...conversa.filter((m) => m.de !== "agente").flatMap((m) => numerosDoTexto(m.texto)),
      ...documentos.flatMap((d) => numerosDoTexto(d.dados)),
    ];
  }

  function aplicarResposta(estado, r, { regras, conversa }) {
    if (!r || typeof r !== "object" || Array.isArray(r)) throw new Error("Resposta fora do formato");
    const novo = { ...estado, ficha: { ...estado.ficha }, travas: [...estado.travas] };

    for (const [k] of CAMPOS) {
      const v = txt(r.ficha?.[k], 160);
      if (v) novo.ficha[k] = v;
    }

    // Vale a lista mais nova; um documento já recebido não some se a IA esquecer de repeti-lo.
    const antes = estado.documentos.filter((d) => d.situacao === "recebido");
    const docs = (Array.isArray(r.documentos) ? r.documentos.slice(0, 20) : [])
      .map((d) => ({ nome: txt(d?.nome, 80), situacao: d?.situacao === "recebido" ? "recebido" : "pendente", dados: txt(d?.dados, 500) }))
      .filter((d) => d.nome);
    const igual = (x, y) => x.nome.toLowerCase() === y.nome.toLowerCase();
    if (docs.filter((d) => d.situacao === "recebido").length < antes.length)
      for (const d of antes) {
        const achado = docs.find((x) => igual(x, d));
        if (achado) { achado.situacao = "recebido"; achado.dados ||= d.dados; } else docs.push({ ...d });
      }
    // Só conta como recebido se o cliente enviou imagens suficientes para isso.
    let sobra = conversa.filter((m) => m.de === "cliente").reduce((t, m) => t + (m.docs || []).length, 0);
    for (const d of docs) {
      if (d.situacao !== "recebido" || sobra-- > 0) continue;
      d.situacao = "pendente";
      novo.travas.push(`"${d.nome}" constava como recebido, mas o cliente não enviou`);
    }
    novo.documentos = docs;

    const part = lista(r.particularidades), duv = lista(r.duvidas);
    if (part.length) novo.particularidades = part;
    if (duv.length) novo.duvidas = duv;
    if (txt(r.resumo)) novo.resumo = txt(r.resumo, 900);

    const permitidos = valoresPermitidos(regras, conversa, novo.documentos);
    let mensagens = (Array.isArray(r.mensagens) ? r.mensagens : [r.mensagens]).map((m) => txt(m, 900)).filter(Boolean).slice(0, 3);
    if (!mensagens.length) throw new Error("Resposta sem mensagem");
    mensagens = mensagens.map((m) => {
      const motivo = m === MENSAGEM_ENCAMINHAMENTO ? null : motivoDeBloqueio(m, permitidos);
      if (!motivo) return m;
      novo.travas.push(motivo);
      return MENSAGEM_SEGURA;
    });
    mensagens = mensagens.filter((m, i) => mensagens.indexOf(m) === i);

    if (r.encaminhar === true && estado.status === "agente") {
      novo.status = "aguardando";
      novo.motivo = txt(r.motivo, 300) || "Atendimento pronto para a equipe";
      if (!mensagens.includes(MENSAGEM_ENCAMINHAMENTO)) mensagens.push(MENSAGEM_ENCAMINHAMENTO);
    }
    return { estado: novo, mensagens };
  }

  // ---------- resumo ----------
  function resumoParaEquipe(estado) {
    const { ficha, documentos, particularidades, duvidas, motivo, resumo } = estado;
    const bloco = (t, itens) => (itens.length ? `\n${t}\n${itens.map((i) => "- " + i).join("\n")}` : "");
    return [
      "RESUMO DO ATENDIMENTO",
      ...CAMPOS.filter(([k]) => ficha[k]).map(([k, r]) => `${r}: ${ficha[k]}`),
      resumo && `\n${resumo}`,
      bloco("Documentos recebidos", documentos.filter((d) => d.situacao === "recebido").map((d) => d.nome)),
      bloco("Documentos pendentes", documentos.filter((d) => d.situacao !== "recebido").map((d) => d.nome)),
      bloco("Particularidades", particularidades),
      bloco("Para a equipe analisar", duvidas),
      motivo && `\nMotivo do encaminhamento: ${motivo}`,
    ].filter(Boolean).join("\n");
  }

  g.Agente = {
    MENSAGEM_ENCAMINHAMENTO, MENSAGEM_SEGURA, REGRAS_INICIAIS, CAMPOS, estadoInicial, moeda,
    conferirPlaca, conferirRenavam, valoresEmReais, motivoDeBloqueio, aplicarResposta, resumoParaEquipe,
  };
})(globalThis);
