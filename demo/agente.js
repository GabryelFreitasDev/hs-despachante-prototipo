/* Lógica do pré-atendente, sem tela: regras editáveis, travas e ficha. As instruções da IA ficam em prompt.js.
   Funciona no navegador (globalThis.Agente) e no Node (teste.mjs). */
(function (g) {
  "use strict";

  const MENSAGEM_ENCAMINHAMENTO =
    "Entendi! 😊 Para garantir que você receba a orientação correta, vou encaminhar sua solicitação para nossa equipe. Um de nossos atendentes dará continuidade à conversa, esclarecendo suas dúvidas e alinhando os detalhes do serviço.";

  const MENSAGEM_SEGURA =
    "Essa parte eu preciso confirmar com a nossa equipe antes de te passar, para não te informar nada errado. Já deixei anotado aqui.";

  // situacao: "cliente" = respondido nos questionários de 26 e 30/12/2026; "fonte" = conferido em fonte oficial;
  // "escopo" = veio do escopo do cliente; "confirmar" = ainda falta resposta
  const REGRAS_INICIAIS = [
    { id: "valor_transferencia", tipo: "valor", valor: 550, situacao: "cliente",
      rotulo: "Transferência de veículo do Paraná sem financiamento, a partir de",
      nota: "Nos outros casos, a equipe faz o orçamento." },
    { id: "inclui_transferencia", tipo: "texto", valor: "Honorários, taxas do Detran e vistoria. Se precisar trocar as placas, elas são à parte", situacao: "cliente",
      rotulo: "O que o valor da transferência inclui", nota: "" },
    { id: "valor_final", tipo: "texto", valor: "O atendente sempre confirma o valor final do serviço", situacao: "cliente",
      rotulo: "Valor final", nota: "O assistente avisa isso quando fala de preço." },
    { id: "prazo", tipo: "texto", valor: "60 dias a partir da data da venda que está no documento, para veículo do Paraná", situacao: "cliente",
      rotulo: "Prazo para transferir", nota: "Os 60 dias conferem com o site do Detran-PR." },
    { id: "placas_carro", tipo: "valor", valor: 200, situacao: "cliente",
      rotulo: "Placas novas na transferência, par para carro", nota: "Só quando precisa trocar. Quem confirma é a equipe." },
    { id: "placa_moto", tipo: "valor", valor: 100, situacao: "cliente",
      rotulo: "Placa nova na transferência, moto", nota: "Só quando precisa trocar. Quem confirma é a equipe." },
    { id: "nome_divorcio", tipo: "texto", valor: "Casamento: certidão de casamento. Divórcio: certidão de casamento com o divórcio averbado", situacao: "cliente",
      rotulo: "Documento quando o nome mudou", nota: "" },
    { id: "assinatura", tipo: "texto", situacao: "cliente",
      valor: "Desde 26/11/2026 a ATPV-e precisa de assinatura eletrônica: aplicativo CNH do Brasil, certificado digital e-CPF, cartório ou e-Notariado, ou plataforma credenciada. Firma reconhecida em assinatura à mão só vale para o recibo antigo de papel e para ATPV-e com firma reconhecida até 25/11/2026",
      rotulo: "Assinatura da ATPV-e", nota: "Confere com a Portaria 1913/2026 do Detran-PR." },
    { id: "assinatura_digital", tipo: "valor", valor: 40, situacao: "cliente",
      rotulo: "Assinatura digital da ATPV-e feita com a equipe", nota: "" },
    { id: "cnd_limite", tipo: "valor", valor: 87493.73, situacao: "cliente",
      rotulo: "CND só quando a empresa é quem vende e a venda passa de",
      nota: "Limite de 2026, Portaria MPS/MF 13/2026. Conferir o novo valor em janeiro." },
    { id: "docs_pf", tipo: "texto", valor: "Documento pessoal com foto e comprovante de endereço", situacao: "fonte",
      rotulo: "Documentos do comprador pessoa física", nota: "Site do Detran-PR." },
    { id: "docs_pj", tipo: "texto", valor: "Contrato social, documento do representante e comprovante de poderes, que pode ser procuração ou cláusula do contrato", situacao: "cliente",
      rotulo: "Documentos quando há empresa", nota: "" },
    { id: "debitos", tipo: "texto", valor: "Débitos impeditivos precisam estar quitados. Débito parcelado precisa ser quitado antes. Com multa em recurso, dá para seguir enquanto o recurso é analisado", situacao: "cliente",
      rotulo: "Débitos na transferência", nota: "" },
    { id: "docs_0km", tipo: "texto", valor: "Nota fiscal, documento pessoal e comprovante de endereço. Para empresa, nota fiscal e os documentos de empresa", situacao: "cliente",
      rotulo: "Documentos do primeiro emplacamento", nota: "" },
    { id: "vistoria_0km", tipo: "texto", valor: "Carros e motos não precisam. Reboques e carretas precisam. Caminhões: a equipe confirma caso a caso", situacao: "cliente",
      rotulo: "Vistoria no primeiro emplacamento", nota: "" },
    { id: "local_vistoria", tipo: "texto", valor: "A equipe combina com cada cliente", situacao: "cliente",
      rotulo: "Local da vistoria", nota: "" },
    { id: "prazo_0km", tipo: "texto", valor: "15 dias. O assistente só informa se o cliente perguntar", situacao: "cliente",
      rotulo: "Prazo para emplacar o zero km", nota: "Prazo do site do Detran-PR." },
    { id: "valor_0km", tipo: "texto", valor: "Sempre orçamento da equipe", situacao: "cliente",
      rotulo: "Preço do primeiro emplacamento", nota: "" },
    { id: "escolha_placa", tipo: "valor", valor: 150, situacao: "cliente",
      rotulo: "Escolha da combinação da placa, só a taxa do Detran", nota: "O orçamento do emplacamento é à parte." },
    { id: "formato_placa", tipo: "texto", valor: "Padrão Mercosul, como ABC1D23. As letras liberadas mudam, e a equipe confere cada pedido", situacao: "cliente",
      rotulo: "Formato da placa escolhida", nota: "" },
    { id: "consulta_debitos", tipo: "texto", valor: "Sem custo para veículo do Paraná, com a placa ou o Renavam. Outros estados vão direto para a equipe", situacao: "cliente",
      rotulo: "Consulta de débitos", nota: "" },
    { id: "guia", tipo: "valor", valor: 15, situacao: "cliente",
      rotulo: "Emissão de guias, valor fixo para uma ou mais", nota: "É o total, não por guia." },
    { id: "tempo_servicos", tipo: "texto", valor: "Em média, transferência de 2 a 3 dias úteis. Primeiro emplacamento e 2ª via de CRV, de 1 a 3 dias úteis", situacao: "cliente",
      rotulo: "Tempo de cada serviço", nota: "" },
    { id: "pagamento", tipo: "texto", valor: "Pix, dinheiro, boleto, cartão de débito e cartão de crédito, também parcelado. A equipe confirma o número de parcelas", situacao: "cliente",
      rotulo: "Formas de pagamento", nota: "" },
    { id: "docs_crv", tipo: "texto", valor: "Placa, documento pessoal e comprovante de endereço do proprietário, declaração assinada (sempre) e vistoria. Os débitos precisam estar quitados, e não pode haver comunicado de venda ativo. Terceiro apresenta procuração", situacao: "cliente",
      rotulo: "Documentos e condições da 2ª via de CRV", nota: "" },
    { id: "valor_crv", tipo: "texto", valor: "Sem preço fechado. Depende de financiamento, município de registro e onde o proprietário mora", situacao: "escopo",
      rotulo: "Preço da 2ª via de CRV", nota: "Do seu escopo." },
    { id: "horario", tipo: "texto", valor: "Segunda a sexta, das 8h às 11h30 e das 13h às 17h. Não atende em feriados nacionais, do Paraná e de Maringá, no Carnaval, em Corpus Christi e entre o Natal e o Ano-Novo. Fora disso, o assistente atende e avisa quando a equipe volta", situacao: "cliente",
      rotulo: "Horário da equipe", nota: "" },
    { id: "endereco", tipo: "texto", valor: "Rua Neo Alves Martins, 2734, em Maringá, quase esquina com a Avenida Duque de Caxias, no estacionamento ao lado do Bar do Zé", situacao: "cliente",
      rotulo: "Endereço do escritório", nota: "" },
    { id: "outros_servicos", tipo: "texto", valor: "Licenciamento, multas e recursos, CNH, comunicado de venda e o cancelamento dele, baixa definitiva de veículo, liberação de sinistro, placa preta para veículo de coleção, inclusão ou baixa de gravame financeiro e assinatura digital por plataforma credenciada", situacao: "cliente",
      rotulo: "Outros serviços, que vão direto para a equipe", nota: "" },
  ];

  // Dias em que a equipe não atende: feriados nacionais, 10/05 (Maringá), 19/12 (Paraná) e os que dependem da Páscoa.
  // Novo feriado municipal entra em FERIADOS, no formato mês-dia.
  const FERIADOS = ["01-01", "04-21", "05-01", "05-10", "09-07", "10-12", "11-02", "11-15", "11-20", "12-19", "12-25"];
  const doisDigitos = (n) => String(n).padStart(2, "0"), DIA = 864e5;
  function pascoa(ano) {
    const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), h = (19 * a + b - d - Math.floor((b - f + 1) / 3) + 15) % 30;
    const l = (32 + 2 * e + 2 * Math.floor(c / 4) - h - (c % 4)) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
    return Date.UTC(ano, Math.floor(n / 31) - 1, (n % 31) + 1);
  }
  // Recebe o dia em UTC e devolve por que está fechado, ou ""
  function motivoFechado(t) {
    const d = new Date(t), md = `${doisDigitos(d.getUTCMonth() + 1)}-${doisDigitos(d.getUTCDate())}`;
    if (md > "12-25") return "recesso de fim de ano";
    const p = Math.round((t - pascoa(d.getUTCFullYear())) / DIA);
    if (p === -48 || p === -47) return "Carnaval";
    return FERIADOS.includes(md) || p === -2 || p === 60 ? "feriado" : "";
  }

  // Horário da equipe, em minutos do dia
  const EXPEDIENTE = { dias: [1, 2, 3, 4, 5], faixas: [[8 * 60, 11 * 60 + 30], [13 * 60, 17 * 60]] };
  const DIAS = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];

  // Diz se a equipe está atendendo e, se não estiver, por que e quando volta
  function situacaoDaEquipe(agora = new Date()) {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/Sao_Paulo", year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(agora).map((x) => [x.type, x.value]));
    const hoje = Date.UTC(+p.year, p.month - 1, +p.day), minuto = +p.hour * 60 + +p.minute, hora = `${p.hour}:${p.minute}`, { dias, faixas } = EXPEDIENTE;
    const util = (t) => dias.includes(new Date(t).getUTCDay()) && !motivoFechado(t), as = (m) => `às ${Math.floor(m / 60)}h${m % 60 || ""}`;
    if (util(hoje) && faixas.some(([a, b]) => minuto >= a && minuto < b)) return { aberta: true, hora };
    const motivo = motivoFechado(hoje), faixa = util(hoje) && faixas.find(([a]) => a > minuto);
    if (faixa) return { aberta: false, hora, motivo, volta: `hoje ${as(faixa[0])}` };
    let n = 1; while (!util(hoje + n * DIA)) n++;
    const v = new Date(hoje + n * DIA), dia = DIAS[v.getUTCDay()] + (n > 6 || motivo || motivoFechado(hoje + DIA) ? `, dia ${doisDigitos(v.getUTCDate())}/${doisDigitos(v.getUTCMonth() + 1)},` : "");
    return { aberta: false, hora, motivo, volta: `${n === 1 ? "amanhã" : dia} ${as(faixas[0][0])}` };
  }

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
    ["debitos", "Débitos"],
    ["comunicado_venda", "Comunicado de venda"],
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
    MENSAGEM_ENCAMINHAMENTO, MENSAGEM_SEGURA, REGRAS_INICIAIS, CAMPOS, estadoInicial, moeda, situacaoDaEquipe,
    conferirPlaca, conferirRenavam, valoresEmReais, motivoDeBloqueio, aplicarResposta, resumoParaEquipe,
  };
})(globalThis);
