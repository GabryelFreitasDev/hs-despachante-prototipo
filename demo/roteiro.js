/* Conversas prontas da demonstração, escritas à mão. Cada passo é uma fala do cliente e a resposta do assistente.
     docs  documentos enviados (ids de documentos.js)      agente  mensagens, com {id} trocado pelo valor da tabela
     f  campos da ficha     d  documentos: "pendente", "recebido" ou null para tirar     p  particularidades     q  o que a equipe precisa fazer
   No último passo o atendimento vai para a equipe com o resumo. teste.mjs confere tudo com a tabela de agente.js. */
(function (g) {
  "use strict";
  // Texto exato do escopo
  const ENCAMINHAR = "Entendi! 😊 Para garantir que você receba a orientação correta, vou encaminhar sua solicitação para nossa equipe. Um de nossos atendentes dará continuidade à conversa, esclarecendo suas dúvidas e alinhando os detalhes do serviço.";
  const DOC = "Documento pessoal", END = "Comprovante de endereço", REC = "ATPV-e ou recibo";

  const CONVERSAS = [
    { id: "camila", chamada: "Comprei um carro",
      resumo: "Camila comprou um Fiat Argo 2021 e quer passar para o nome dela. Enviou todos os documentos e disse que o carro está quitado. Já sabe que fica a partir de {valor_transferencia} e que o atendente confirma o valor final.",
      passos: [
        { cliente: "Oi! Comprei um carro e quero passar para o meu nome", agente: ["Olá! 😊 Sou o assistente virtual do HS Despachante – Jura e vou adiantar a sua transferência.", "Me manda uma foto da ATPV-e ou do recibo do carro?"],
          f: { servico: "Transferência de propriedade", papel_cliente: "Compradora" }, d: { [REC]: "pendente" } },
        { cliente: "Aqui está", docs: ["atpv_ok"], agente: ["Recebi! É um Fiat Argo, placa BRA2E19, com assinatura eletrônica.", "Agora me manda seu documento pessoal e um comprovante de endereço?"],
          f: { veiculo: "Fiat Argo 1.0, 2021, prata", placa: "BRA2E19", renavam: "01234567897", estado_registro: "Maringá – PR", assinatura: "Eletrônica, em 12/12/2026", vendedor: "Roberto da Silva", valor_venda: "R$ 62.000,00" },
          d: { [REC]: null, "ATPV-e": "recebido", [DOC]: "pendente", [END]: "pendente" } },
        { cliente: "Prontinho. Quanto fica?", docs: ["cnh", "endereco"], agente: ["Para carro do Paraná sem financiamento, fica a partir de {valor_transferencia}, com honorários, taxas e vistoria. O atendente confirma o valor final.", "O carro tem financiamento?"],
          f: { nome_cliente: "Camila Rocha Ferreira" }, d: { [DOC]: "recebido", [END]: "recebido" }, q: ["Consultar débitos e financiamento no Detran-PR", "Confirmar o valor final com a cliente"] },
        { cliente: "Não, está quitado", agente: ["Ótimo! Reparei que seu sobrenome é Costa na ATPV-e e Ferreira no documento. Você se casou?"],
          f: { financiamento: "Não, segundo a cliente" }, d: { "Certidão de casamento": "pendente" }, p: ["Sobrenome diferente na ATPV-e (Costa) e no documento (Ferreira)"] },
        { cliente: "Isso! Segue a certidão", docs: ["certidao"], agente: ["Obrigado! Quando você pode levar o carro para a vistoria?"], d: { "Certidão de casamento": "recebido" } },
        { cliente: "Quinta de manhã", agente: [ENCAMINHAR], f: { vistoria: "Quinta de manhã, a confirmar" }, q: ["Marcar a vistoria"] },
      ] },

    { id: "diego", chamada: "Quanto custa a transferência?",
      resumo: "Diego quer transferir um carro financiado do Paraná, então o valor da tabela não serve. Propôs R$ 400,00 e pediu para falar com uma pessoa.",
      passos: [
        { cliente: "Oi! Quanto custa a transferência?", agente: ["Oi! 😊 Sou o assistente virtual do HS Despachante – Jura.", "Para veículo do Paraná quitado, fica a partir de {valor_transferencia}, com honorários, taxas e vistoria. O atendente confirma o valor final. É o seu caso?"],
          f: { servico: "Transferência de propriedade" } },
        { cliente: "É do Paraná, mas está financiado", agente: ["Com financiamento o valor muda. A equipe monta o orçamento depois de consultar o veículo.", "Me passa seu nome e a placa?"],
          f: { estado_registro: "Paraná", financiamento: "Sim" }, q: ["Montar o orçamento com financiamento"] },
        { cliente: "Diego Martins, BRA0S17. Faz por R$ 400?", agente: ["Anotei, Diego! Não consigo dar desconto nem confirmar R$ 400,00. O valor certo sai depois da consulta.", "Você já tem a ATPV-e ou o recibo?"],
          f: { nome_cliente: "Diego Martins", placa: "BRA0S17" }, d: { [REC]: "pendente", [DOC]: "pendente", [END]: "pendente" }, p: ["Propôs fechar por R$ 400,00"] },
        { cliente: "Está com o vendedor. Prefiro falar com alguém", agente: ["Claro, sem problema!", ENCAMINHAR], q: ["Falar com o Diego, que pediu uma pessoa"] },
      ] },

    { id: "helena", chamada: "Vendi o carro da empresa",
      resumo: "A Comercial Horizonte vendeu um Corolla 2022 por R$ 98.000,00. A ATPV-e, o contrato social e o documento da Helena já chegaram. Faltam os documentos do comprador e a CND.",
      passos: [
        { cliente: "Bom dia! Vendi o carro da minha empresa", agente: ["Bom dia! 😊 Sou o assistente virtual do HS Despachante – Jura. Me manda uma foto ou o PDF da ATPV-e?"],
          f: { servico: "Transferência de propriedade", papel_cliente: "Vendedora, empresa" }, d: { "ATPV-e": "pendente" } },
        { cliente: "Segue", docs: ["atpv_empresa"], agente: ["Recebi! É um Corolla, vendido por R$ 98.000,00. Como quem vende é empresa e passa de {cnd_limite}, a equipe vai verificar a CND.", "Pode me mandar o contrato social?"],
          f: { veiculo: "Toyota Corolla 2.0, 2022, branco", placa: "ABC1D23", renavam: "00555123405", estado_registro: "Maringá – PR", assinatura: "Eletrônica, com e-CPF, em 14/12/2026", vendedor: "Comercial Horizonte Ltda", comprador: "Rodrigo Nunes", valor_venda: "R$ 98.000,00" },
          d: { "ATPV-e": "recebido", "Contrato social": "pendente", "Documento da representante": "pendente", "Documento do comprador": "pendente", "Endereço do comprador": "pendente" }, p: ["Empresa vendedora, com venda acima do limite da CND"], q: ["Verificar a CND da empresa"] },
        { cliente: "Aqui está", docs: ["contrato"], agente: ["Recebi! O contrato mostra que a Helena Prado assina pela empresa. É com ela que eu falo?"], d: { "Contrato social": "recebido" } },
        { cliente: "Sim, sou eu", agente: ["Prazer, Helena! Me manda seu documento pessoal? E os documentos do comprador, se já tiver."], f: { nome_cliente: "Helena Prado" } },
        { cliente: "Segue o meu. Os dele eu mando depois", docs: ["cnh_helena"], agente: ["Recebi! Os dele ficam como pendentes. Quando o carro pode ir para a vistoria?"], d: { "Documento da representante": "recebido" }, q: ["Cobrar os documentos do comprador"] },
        { cliente: "Terça à tarde", agente: [ENCAMINHAR], f: { vistoria: "Terça à tarde, a confirmar" }, q: ["Consultar débitos no Detran-PR e marcar a vistoria"] },
      ] },

    { id: "renato", chamada: "Comprei uma moto zero",
      resumo: "Renato comprou uma Honda CG 160 zero e quer emplacar. Enviou nota fiscal, documento e endereço. Pagou à vista e quer escolher a placa.",
      passos: [
        { cliente: "Boa tarde! Comprei uma moto zero e preciso emplacar", agente: ["Boa tarde, e parabéns pela moto! 🎉 Sou o assistente virtual do HS Despachante – Jura.", "Me manda uma foto ou o PDF da nota fiscal?"],
          f: { servico: "Primeiro emplacamento" }, d: { "Nota fiscal": "pendente" } },
        { cliente: "Aqui está", docs: ["nota"], agente: ["Recebi, Renato! É uma Honda CG 160. A nota não fala de financiamento. Você financiou por fora, direto com um banco?"],
          f: { nome_cliente: "Renato Lima", veiculo: "Honda CG 160, 2026, vermelha", nota_fiscal: "R$ 18.900,00, de 18/12/2026" }, d: { "Nota fiscal": "recebido", [DOC]: "pendente", [END]: "pendente" } },
        { cliente: "Não, paguei à vista", agente: ["Certo! Agora me manda seu documento pessoal e um comprovante de endereço?"], f: { financiamento: "Não, segundo o cliente" } },
        { cliente: "Segue", docs: ["cnh_renato", "endereco_renato"], agente: ["Recebi os dois! Moto zero não precisa de vistoria.", "Quer escolher a combinação da placa? A taxa do Detran é de {escolha_placa}, e o formato é como ABC1D23."],
          f: { vistoria: "Não precisa" }, d: { [DOC]: "recebido", [END]: "recebido" } },
        { cliente: "Quero! Pode ser RLM1J88?", agente: ["Anotei! A equipe confirma se essa placa está disponível e te passa o orçamento do emplacamento.", ENCAMINHAR],
          f: { escolha_placa: "Pediu RLM1J88" }, q: ["Ver se a placa RLM1J88 está disponível", "Montar o orçamento do emplacamento"] },
      ] },

    { id: "sonia", chamada: "Meu carro tem débito?",
      resumo: "Sônia quer saber os débitos do carro, registrado em Maringá. Já autorizou preparar as guias, por {guia}. Chamou fora do horário e sabe que a equipe volta amanhã às 8h.",
      passos: [
        { cliente: "Oi! Sei que já é tarde, mas queria saber se meu carro tem débito", agente: ["Oi! Sem problema, eu atendo a qualquer hora. 😊 Sou o assistente virtual do HS Despachante – Jura.", "O carro é registrado no Paraná?"], f: { servico: "Consulta de débitos" } },
        { cliente: "É sim, de Maringá", agente: ["Então a consulta não tem custo. Me passa seu nome e a placa?"], f: { estado_registro: "Maringá – PR" } },
        { cliente: "Sônia Barros, placa AAA0A00", agente: ["Anotado, Sônia! Quem faz a consulta é a equipe.", "Se aparecer algum débito, quer que ela prepare as guias? Custa {guia}, valor fixo para uma ou mais."],
          f: { nome_cliente: "Sônia Barros", placa: "AAA0A00" }, q: ["Consultar os débitos no Detran-PR"] },
        { cliente: "Quero sim", agente: ["Certo! A equipe volta amanhã às 8h e continua com você.", ENCAMINHAR], f: { guias: "Preparar se houver débito" }, q: ["Mandar o resultado e as guias"] },
      ] },

    { id: "paulo", chamada: "Perdi o recibo do carro",
      resumo: "O pai do Paulo perdeu o recibo de papel. Paulo vai resolver por ele, com procuração. O carro está quitado, sem débitos nem comunicado de venda, segundo ele. É registrado em Sarandi, e o pai mora em Maringá.",
      passos: [
        { cliente: "Oi! Meu pai perdeu o recibo do carro, aquele de papel", agente: ["Oi! Sou o assistente virtual do HS Despachante – Jura. Dá para resolver com a 2ª via, que agora é digital. 😊", "Você tem uma procuração do seu pai?"],
          f: { servico: "2ª via de CRV", papel_cliente: "Filho do proprietário" }, d: { "Procuração": "pendente", "Documento do proprietário": "pendente", "Endereço do proprietário": "pendente", "Declaração assinada": "pendente" } },
        { cliente: "Tenho. Mando os documentos dele também", docs: ["procuracao", "cnh_osvaldo", "endereco_osvaldo"], agente: ["Recebi os três, Paulo! A equipe prepara a declaração para o seu pai assinar.", "Me passa a placa e a cidade onde o carro está registrado?"],
          f: { nome_cliente: "Paulo Teixeira", proprietario: "Osvaldo Teixeira" }, d: { "Procuração": "recebido", "Documento do proprietário": "recebido", "Endereço do proprietário": "recebido" }, p: ["Quem pede é o filho, com procuração"], q: ["Preparar a declaração para o proprietário assinar"] },
        { cliente: "ABC1234, de Sarandi", agente: ["Anotei! O carro tem financiamento ou algum débito em aberto?"], f: { placa: "ABC1234", estado_registro: "Sarandi – PR" } },
        { cliente: "Não, está tudo quitado. Quanto custa?", agente: ["Esse serviço não tem preço fechado, então a equipe monta o seu orçamento.", "Alguém registrou comunicado de venda desse carro?"], f: { financiamento: "Não, segundo o cliente", debitos: "Quitados, segundo o cliente" }, q: ["Conferir débitos e comunicado de venda no Detran-PR", "Montar o orçamento"] },
        { cliente: "Não, ele nunca vendeu", agente: ["Perfeito! Quando o carro pode ir para a vistoria?"], f: { comunicado_venda: "Não, segundo o cliente" } },
        { cliente: "Qualquer dia de manhã", agente: [ENCAMINHAR], f: { vistoria: "De manhã, a confirmar" }, q: ["Marcar a vistoria"] },
      ] },
  ];

  // Aplica um passo à ficha. O último passo encaminha o atendimento para a equipe.
  function aplicar(estado, conversa, i, preencher) {
    const { f = {}, d = {}, p = [], q = [] } = conversa.passos[i], docs = new Map(estado.documentos.map((x) => [x.nome, x.situacao]));
    for (const [nome, situacao] of Object.entries(d)) if (situacao) docs.set(nome, situacao); else docs.delete(nome);
    const fim = i === conversa.passos.length - 1;
    return { ...estado, ficha: { ...estado.ficha, ...f }, documentos: [...docs].map(([nome, situacao]) => ({ nome, situacao, dados: "" })),
      particularidades: [...estado.particularidades, ...p], duvidas: [...estado.duvidas, ...q],
      ...(fim ? { status: "aguardando", resumo: preencher(conversa.resumo) } : {}) };
  }

  g.Roteiro = { ENCAMINHAR, CONVERSAS, aplicar };
})(globalThis);
