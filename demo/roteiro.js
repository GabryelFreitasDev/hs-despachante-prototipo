/* Exemplo pronto: conversa escrita à mão, que passa pelas mesmas travas e pela mesma ficha da IA. */
(function (g) {
  "use strict";
  const doc = (nome, situacao, dados = "") => ({ nome, situacao, dados });
  const ATPV = doc("ATPV-e", "recebido", "Placa BRA2E19, Renavam 01234567897, venda de R$ 62.000,00 em 12/12/2026");
  const carro = { veiculo: "Fiat Argo 1.0, 2021, prata", placa: "BRA2E19", renavam: "01234567897", estado_registro: "Paraná (Maringá)",
    documento_transferencia: "ATPV-e", assinatura: "Eletrônica, em 12/12/2026", vendedor: "Roberto Exemplo da Silva (pessoa física)",
    comprador: "Camila Rocha Costa (pessoa física)", valor_venda: "R$ 62.000,00" };
  const NOME = "Compradora consta como Camila Rocha Costa na ATPV-e e Camila Rocha Ferreira no documento pessoal";

  g.Roteiro = [
    { cliente: "Oi, boa tarde! Comprei um carro e preciso passar pro meu nome" },
    { agente: { mensagens: ["Olá, boa tarde! 😊 Sou o assistente virtual do HS Despachante – Jura e vou adiantar a sua transferência.", "Você tem a ATPV-e, que é o documento digital, ou o recibo antigo de papel?"],
      ficha: { servico: "Transferência de propriedade", papel_cliente: "comprador" }, documentos: [doc("ATPV-e ou recibo", "pendente")] } },
    { cliente: "acho que é a digital, vou te mandar", docs: ["atpv_ok"] },
    { agente: { mensagens: ["Recebi a ATPV-e, obrigado! Vi que é um Fiat Argo, placa BRA2E19, com assinatura eletrônica do dia 12/12. A conferência final é feita pela nossa equipe.", "Agora me manda uma foto do seu documento pessoal?"],
      ficha: carro, documentos: [ATPV, doc("Documento pessoal", "pendente"), doc("Comprovante de endereço", "pendente")] } },
    { cliente: "", docs: ["cnh"] },
    { agente: { mensagens: ["Obrigado, Camila! Reparei que na ATPV-e está Camila Rocha Costa e, no seu documento, Camila Rocha Ferreira. Você mudou de nome ao se casar?"],
      ficha: { nome_cliente: "Camila Rocha Ferreira" }, documentos: [ATPV, doc("Documento pessoal", "recebido", "CPF 123.456.789-09"), doc("Comprovante de endereço", "pendente"), doc("Certidão de casamento", "pendente")],
      particularidades: [NOME] } },
    { cliente: "isso, casei em fevereiro" },
    { agente: { mensagens: ["Que notícia boa, parabéns! 🎉 Nesse caso, a certidão de casamento comprova a mudança. Pode me mandar ela e um comprovante de endereço?"], ficha: {},
      documentos: [ATPV, doc("Documento pessoal", "recebido", "CPF 123.456.789-09"), doc("Comprovante de endereço", "pendente"), doc("Certidão de casamento", "pendente")] } },
    { cliente: "aqui. e quanto fica?", docs: ["certidao", "endereco"] },
    { agente: (moeda, v) => ({ mensagens: [`Recebi os dois! Para veículo do Paraná sem financiamento, a transferência fica em ${moeda(v)}. O orçamento definitivo depende da consulta do processo do veículo.`, "O carro tem algum financiamento?"],
      ficha: {}, documentos: [ATPV, doc("Documento pessoal", "recebido", "CPF 123.456.789-09"), doc("Certidão de casamento", "recebido", "Casamento em 14/02/2026"), doc("Comprovante de endereço", "recebido", "Rua Exemplo, 100, Maringá – PR")],
      particularidades: [NOME + ". Certidão de casamento enviada"], duvidas: ["Consultar débitos e financiamento pela placa e confirmar o orçamento"] }) },
    { cliente: "não, tá quitado. consigo levar na vistoria quinta de manhã" },
    { agente: (moeda, v) => ({ mensagens: ["Anotei: sem financiamento e vistoria na quinta de manhã, a confirmar com a equipe."],
      ficha: { financiamento: "Não, segundo a cliente", vistoria: "Quinta-feira de manhã, a confirmar" },
      documentos: [ATPV, doc("Documento pessoal", "recebido"), doc("Certidão de casamento", "recebido"), doc("Comprovante de endereço", "recebido")],
      particularidades: [NOME + ". Certidão de casamento enviada"],
      duvidas: ["Consultar débitos e financiamento pela placa BRA2E19", "Confirmar o orçamento e o horário da vistoria"], encaminhar: true,
      motivo: "Dados e documentos reunidos. Falta a consulta no Detran-PR",
      resumo: `Camila comprou um Fiat Argo 2021 de Roberto e quer transferir para o nome dela. Enviou os quatro documentos e informou que o carro está quitado. Foi avisada do valor de ${moeda(v)}, sujeito à consulta.` }) },
  ];
})(globalThis);
