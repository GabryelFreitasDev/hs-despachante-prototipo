/* Conversas prontas da demonstração, escritas à mão. Uma para cada serviço do escopo.
   Cada passo é uma fala do cliente (o botão que a pessoa toca) e a resposta do assistente.
   "entrega" é o que a equipe vê no fim. teste.mjs confere os valores com a tabela de agente.js. */
(function (g) {
  "use strict";
  // Texto exato do escopo
  const ENCAMINHAR = "Entendi! 😊 Para garantir que você receba a orientação correta, vou encaminhar sua solicitação para nossa equipe. Um de nossos atendentes dará continuidade à conversa, esclarecendo suas dúvidas e alinhando os detalhes do serviço.";

  const CONVERSAS = [
    { id: "camila", nome: "Camila Rocha", servico: "Transferência", chamada: "Comprei um carro e quero passar para o meu nome",
      passos: [
        { cliente: "Oi! Comprei um carro e quero passar para o meu nome", agente: ["Olá! 😊 Sou o assistente virtual do HS Despachante – Jura. Me manda uma foto da ATPV-e ou do recibo do carro?"] },
        { cliente: "Aqui está", docs: ["ATPV-e"], agente: ["Recebi! É um Fiat Argo, placa BRA2E19. Agora me manda seu documento pessoal e um comprovante de endereço?"] },
        { cliente: "Prontinho. Quanto fica?", docs: ["Documento pessoal", "Comprovante de endereço"], agente: ["Para carro do Paraná sem financiamento, fica em R$ 550,00. A equipe confirma o valor final depois de consultar o veículo.", "O carro tem financiamento?"] },
        { cliente: "Não, está quitado", agente: ["Ótimo! Reparei que seu sobrenome é Costa na ATPV-e e Ferreira no documento. Você se casou?"] },
        { cliente: "Isso! Segue a certidão", docs: ["Certidão de casamento"], agente: ["Obrigado! Quando você pode levar o carro para a vistoria?"] },
        { cliente: "Quinta de manhã", agente: [ENCAMINHAR] },
      ],
      entrega: { veiculo: "Fiat Argo 2021, prata", placa: "BRA2E19",
        chegou: ["ATPV-e com assinatura eletrônica", "Documento pessoal", "Comprovante de endereço", "Certidão de casamento, porque o sobrenome mudou"],
        falta: ["Consultar a placa no Detran-PR", "Confirmar o valor com a cliente", "Marcar a vistoria. Ela pode quinta de manhã"] } },

    { id: "renato", nome: "Renato Lima", servico: "Primeiro emplacamento", chamada: "Comprei uma moto zero e preciso emplacar",
      passos: [
        { cliente: "Boa tarde! Comprei uma moto zero e preciso emplacar", agente: ["Boa tarde, e parabéns pela moto! 🎉 Sou o assistente virtual do HS Despachante – Jura. Me manda uma foto ou o PDF da nota fiscal?"] },
        { cliente: "Aqui está", docs: ["Nota fiscal"], agente: ["Recebi, Renato! É uma Honda CG 160. A nota não fala de financiamento. Você financiou por fora, direto com um banco?"] },
        { cliente: "Não, paguei à vista", agente: ["Certo! Agora me manda seu documento pessoal e um comprovante de endereço?"] },
        { cliente: "Segue", docs: ["Documento pessoal", "Comprovante de endereço"], agente: ["Recebi! Você quer escolher a combinação da placa? É um serviço adicional de R$ 150,00."] },
        { cliente: "Quero! Pode ser RLM 1988?", agente: ["Anotei! A equipe confirma se essa placa é possível e te passa o orçamento completo.", ENCAMINHAR] },
      ],
      entrega: { veiculo: "Honda CG 160 2026, vermelha", placa: "",
        chegou: ["Nota fiscal", "Documento pessoal", "Comprovante de endereço"],
        falta: ["Ver se a placa RLM 1988 é possível", "Passar o orçamento"] } },

    { id: "sonia", nome: "Sônia Barros", servico: "Consulta de débitos", chamada: "Quero saber se meu carro tem débito",
      passos: [
        { cliente: "Oi! Quero saber se meu carro tem débito", agente: ["Oi! 😊 Sou o assistente virtual do HS Despachante – Jura. O carro é registrado no Paraná?"] },
        { cliente: "É sim, de Maringá", agente: ["Então a consulta não tem custo. Me passa seu nome e a placa?"] },
        { cliente: "Sônia Barros, placa AAA0A00", agente: ["Anotado, Sônia! Se aparecer algum débito, quer que a equipe prepare as guias? Custa a partir de R$ 10,00, conforme a quantidade."] },
        { cliente: "Quero sim", agente: [ENCAMINHAR] },
      ],
      entrega: { veiculo: "Registrado em Maringá", placa: "AAA0A00",
        chegou: ["Nome e placa", "Autorização para preparar as guias"],
        falta: ["Consultar os débitos no Detran-PR", "Mandar o resultado e as guias"] } },

    { id: "paulo", nome: "Paulo Teixeira", servico: "2ª via de CRV", chamada: "Perdi o recibo do carro",
      passos: [
        { cliente: "Oi! Meu pai perdeu o recibo do carro, aquele de papel", agente: ["Oi! Sou o assistente virtual do HS Despachante – Jura. Dá para resolver com a 2ª via, que agora é digital. 😊 Você tem uma procuração do seu pai?"] },
        { cliente: "Tenho. Mando o documento dele também", docs: ["Procuração", "Documento do pai"], agente: ["Recebi os dois, Paulo! Me passa a placa, a cidade do registro e onde seu pai mora?"] },
        { cliente: "ABC1234, de Sarandi. Ele mora em Maringá", agente: ["Anotei! O carro tem financiamento?"] },
        { cliente: "Não tem. Quanto custa?", agente: ["Esse serviço não tem preço fechado, então a equipe monta o seu orçamento. Quando o carro pode ir para a vistoria?"] },
        { cliente: "Qualquer dia de manhã", agente: [ENCAMINHAR] },
      ],
      entrega: { veiculo: "Registrado em Sarandi", placa: "ABC1234",
        chegou: ["Procuração", "Documento do proprietário", "Placa, cidade e situação do financiamento"],
        falta: ["Montar o orçamento", "Preparar a declaração para o pai dele assinar", "Marcar a vistoria. Pode ser de manhã"] } },
  ];

  g.Roteiro = { ENCAMINHAR, CONVERSAS };
})(globalThis);
