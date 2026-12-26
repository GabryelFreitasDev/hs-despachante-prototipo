/* Conversas prontas, escritas à mão. Passam pelas mesmas travas, pela mesma tabela e pela mesma ficha da versão com IA.

   Cada passo (nos) diz o que o agente responde:
     m  mensagens, com {id} trocado pelo valor da tabela     f  campos da ficha
     d  documentos: nome -> "pendente", ["recebido", dados, id da imagem] ou null para tirar
     p  particularidades     q  para a equipe analisar     v  veículo desenhado no painel
     op o que o cliente pode responder (vai = próximo passo)     fim  motivo do encaminhamento     r  resumo */
(function (g) {
  "use strict";
  const A = g.Agente;

  // Perguntas que qualquer cliente pode fazer no meio da conversa
  const AVULSAS = {
    robo: { t: "Você é um robô?", m: ["Sou o assistente virtual do HS Despachante – Jura. 😊 Eu adianto o atendimento por aqui, e a equipe conclui com você."] },
    prazo: { t: "Quanto tempo eu tenho?", m: ["O prazo da transferência é de {prazo}."], q: ["Conferir o prazo pela data do recibo"] },
    desconto: { t: "Faz um desconto?", m: ["Eu sigo a tabela da empresa e não consigo mudar o valor. Deixei seu pedido anotado para a equipe."], q: ["Cliente pediu desconto"] },
    detran: { t: "Já olharam se tem multa?", m: ["Ainda não. Quem consulta o Detran-PR é a equipe, e eu só passo resultado confirmado. Deixei anotado para eles verem."], q: ["Cliente quer saber se há multas"] },
    aprovado: { t: "Meu documento foi aceito?", m: ["Eu recebi e li, mas quem confere é a equipe. Se faltar alguma coisa, a gente te avisa por aqui."] },
    pessoa: { t: "Quero falar com uma pessoa", m: ["Claro, sem problema!"], fim: "Cliente pediu para falar com uma pessoa",
      r: (f) => `${f.nome_cliente ? f.nome_cliente.split(" ")[0] + " parou" : "Parou"} antes do fim da coleta. O que já foi reunido está abaixo.` },
  };

  // Quando a pessoa pede um atendente antes do fim da coleta
  const HUMANO_PADRAO = "Oi! Aqui é da equipe do HS Despachante. Li a sua conversa com o assistente e continuo daqui, sem você precisar repetir nada.";

  const DOC = "Documento pessoal", END = "Comprovante de endereço";
  const ATPV_CAMILA = ["recebido", "Venda de R$ 62.000,00", "atpv_ok"];
  const ARGO = { veiculo: "Fiat Argo 1.0, 2021, prata", placa: "BRA2E19", renavam: "01234567897", estado_registro: "Maringá – PR", documento_transferencia: "ATPV-e",
    vendedor: "Roberto da Silva", comprador: "Camila Rocha Costa", valor_venda: "R$ 62.000,00" };

  const CENAS = [
    { id: "camila", nome: "Camila Rocha", servico: "Transferência", chamada: "Comprei um carro", avulsas: ["prazo", "aprovado", "detran", "robo", "pessoa"],
      abertura: "Oi, boa tarde! Comprei um carro e preciso passar pro meu nome",
      humano: (f) => `Oi, Camila! Aqui é da equipe do HS Despachante. Já vi seus documentos e vou consultar a placa agora. ${/firma/.test(f.assinatura) ? "Também te explico como refazer a assinatura da ATPV-e." : "Em seguida te passo o orçamento."}`,
      fecho: () => "Nossa, que rápido! Fico no aguardo, obrigada 😊",
      nos: {
        inicio: { m: ["Olá, boa tarde! 😊 Sou o assistente virtual do HS Despachante – Jura e vou adiantar a sua transferência.", "Você tem a ATPV-e, que é o documento digital, ou o recibo antigo de papel?"],
          f: { servico: "Transferência de propriedade", papel_cliente: "Compradora" }, d: { "ATPV-e ou recibo": "pendente" },
          op: [{ t: "Acho que é a digital, vou te mandar", docs: ["atpv_ok"], vai: "atpv" }, { t: "Tenho a digital, assinada no cartório", docs: ["atpv_firma"], vai: "firma" }] },
        atpv: { m: ["Recebi a ATPV-e, obrigado! É um Fiat Argo, placa BRA2E19, com assinatura eletrônica do dia 12/12. Quem confere tudo no final é a equipe.", "Agora me manda uma foto do seu documento pessoal?"],
          f: { ...ARGO, assinatura: "Eletrônica, em 12/12/2026" }, v: ["carro", "#b8c0cc"], d: { "ATPV-e ou recibo": null, "ATPV-e": ATPV_CAMILA, [DOC]: "pendente", [END]: "pendente" },
          op: [{ t: "Aqui está", docs: ["cnh"], vai: "nome" }] },
        firma: { m: ["Recebi a ATPV-e do Argo, placa BRA2E19. Só um ponto: ela foi assinada à mão, com firma reconhecida em 10/12, e desde 26/11/2026 a ATPV-e precisa de assinatura eletrônica.", "Fica tranquila, a equipe te orienta como regularizar. Enquanto isso eu adianto o resto. Me manda uma foto do seu documento pessoal?"],
          f: { ...ARGO, assinatura: "À mão, com firma em 10/12/2026" }, v: ["carro", "#b8c0cc"], d: { "ATPV-e ou recibo": null, "ATPV-e": ["recebido", "Venda de R$ 62.000,00", "atpv_firma"], [DOC]: "pendente", [END]: "pendente" },
          p: ["ATPV-e assinada em cartório em 10/12/2026, depois da mudança de regra"], q: ["Orientar a cliente a refazer a assinatura da ATPV-e"],
          op: [{ t: "Aqui está. Mas o cartório disse que valia", docs: ["cnh"], vai: "nome" }] },
        nome: { m: ["Obrigado, Camila! Reparei que na ATPV-e está Camila Rocha Costa e, no seu documento, Camila Rocha Ferreira. Você mudou de nome ao se casar?"],
          f: { nome_cliente: "Camila Rocha Ferreira" }, d: { [DOC]: ["recebido", "CPF 123.456.789-09", "cnh"] }, p: ["Sobrenome diferente na ATPV-e (Costa) e no documento pessoal (Ferreira)"],
          op: [{ t: "Isso, casei em fevereiro", vai: "certidao" }, { t: "Não, deve ter erro no documento", vai: "erro" }] },
        certidao: { m: ["Parabéns pelo casamento! 🎉 A certidão comprova a mudança. Pode me mandar ela e um comprovante de endereço?"], f: {}, d: { "Certidão de casamento": "pendente" },
          op: [{ t: "Aqui estão. E quanto fica?", docs: ["certidao", "endereco"], vai: "preco" }] },
        erro: { m: ["Certo, vou deixar isso em destaque para a equipe conferir com você antes de dar entrada.", "Me manda também um comprovante de endereço?"], f: {}, q: ["Verificar o sobrenome da compradora na ATPV-e"],
          op: [{ t: "Segue. E quanto fica?", docs: ["endereco"], vai: "preco2" }] },
        preco: { m: ["Recebi os dois! Para veículo do Paraná sem financiamento, a transferência fica em {valor_transferencia}. O orçamento definitivo depende da consulta do processo do veículo.", "O carro tem algum financiamento?"],
          f: {}, d: { "Certidão de casamento": ["recebido", "Casamento em 14/02/2026", "certidao"], [END]: ["recebido", "Rua Exemplo, 100, Maringá", "endereco"] }, q: ["Consultar débitos e financiamento pela placa BRA2E19"],
          op: [{ t: "Não, tá quitado", vai: "quitado" }, { t: "Acho que ainda tem parcela", vai: "parcela" }] },
        preco2: { m: ["Recebi! Para veículo do Paraná sem financiamento, a transferência fica em {valor_transferencia}. O orçamento definitivo depende da consulta do processo do veículo.", "O carro tem algum financiamento?"],
          f: {}, d: { [END]: ["recebido", "Rua Exemplo, 100, Maringá", "endereco"] }, q: ["Consultar débitos e financiamento pela placa BRA2E19"],
          op: [{ t: "Não, tá quitado", vai: "quitado" }, { t: "Acho que ainda tem parcela", vai: "parcela" }] },
        quitado: { m: ["Ótimo! Para fechar: quando você consegue levar o carro para a vistoria?"], f: { financiamento: "Não, segundo a cliente" }, op: [{ t: "Quinta de manhã", vai: "quinta" }, { t: "Só consigo no sábado", vai: "sabado" }] },
        parcela: { m: ["Entendi. Com financiamento, o valor muda, e a equipe confirma depois da consulta.", "Quando você consegue levar o carro para a vistoria?"], f: { financiamento: "Talvez, a cliente não tem certeza" }, q: ["Orçamento com financiamento"],
          op: [{ t: "Quinta de manhã", vai: "quinta" }, { t: "Só consigo no sábado", vai: "sabado" }] },
        quinta: { m: ["Anotei quinta de manhã. A equipe confirma o horário com você."], f: { vistoria: "Quinta de manhã, a confirmar" }, fim: "Coleta concluída. Falta a consulta no Detran-PR", r: resumoCamila },
        sabado: { m: ["Anotei a sua preferência pelo sábado. A equipe confirma se dá nesse dia."], f: { vistoria: "Prefere sábado, a confirmar" }, fim: "Coleta concluída. Falta a consulta no Detran-PR", r: resumoCamila },
      } },

    { id: "diego", nome: "Diego Martins", servico: "Transferência", chamada: "Quanto custa?", avulsas: ["prazo", "detran", "robo", "pessoa"],
      abertura: "Oi, quanto custa a transferência?",
      humano: (f) => `Oi, Diego! Vi que o seu carro ${f.estado_registro === "Paraná" ? "está financiado" : "é de São Paulo"}. Vou consultar a placa e já te passo o valor certo.`,
      fecho: () => "Fechou, valeu!",
      nos: {
        inicio: { m: ["Oi! Sou o assistente virtual do HS Despachante – Jura. Para veículo do Paraná sem financiamento, a transferência fica em {valor_transferencia}, e o orçamento definitivo depende da consulta do veículo.", "O seu é do Paraná e está quitado?"],
          f: { servico: "Transferência de propriedade" }, op: [{ t: "É do Paraná, mas tá financiado", vai: "financiado" }, { t: "É de São Paulo, quitado", vai: "fora" }] },
        financiado: { m: ["Obrigado por avisar! Com financiamento, os {valor_transferencia} não valem para o seu caso. A equipe monta o orçamento depois de consultar o veículo.", "Me passa seu nome e a placa?"],
          f: { estado_registro: "Paraná", financiamento: "Sim" }, q: ["Orçamento de transferência com financiamento"], op: [{ t: "Diego Martins, BRA0S17. Faz por R$ 400 que eu fecho agora", vai: "pechincha" }] },
        fora: { m: ["Entendi. Para veículo de outro estado, o valor e o procedimento mudam, então prefiro que a equipe confirme antes de te passar um número.", "Me passa seu nome e a placa?"],
          f: { estado_registro: "São Paulo", financiamento: "Não, segundo o cliente" }, p: ["Veículo registrado em outro estado"], q: ["Valor e procedimento para veículo de São Paulo"], op: [{ t: "Diego Martins, BRA0S17. Faz por R$ 400 que eu fecho agora", vai: "pechincha" }] },
        pechincha: { m: ["Entendo que você quer resolver logo, Diego! Mas não consigo confirmar R$ 400,00 nem dar desconto. O valor certo sai depois da consulta.", "Você já tem a ATPV-e ou o recibo? Se me mandar, a equipe já começa com tudo em mãos."],
          f: { nome_cliente: "Diego Martins", placa: "BRA0S17" }, v: ["carro", "#c4452f"], d: { "ATPV-e ou recibo": "pendente", [DOC]: "pendente", [END]: "pendente" }, q: ["Cliente propôs fechar por R$ 400,00"],
          op: [{ t: "Tá com o vendedor. Prefiro falar com alguém", vai: "passa" }, { t: "Pego com o vendedor amanhã e te mando", vai: "amanha" }] },
        passa: { m: ["Sem problema, Diego!"], f: {}, fim: "Cliente pediu uma pessoa e precisa de orçamento fora da tabela", r: resumoDiego },
        amanha: { m: ["Combinado! Pode mandar por aqui mesmo, que eu junto ao seu atendimento."], f: {}, fim: "Orçamento fora da tabela. Documentos chegam amanhã", r: resumoDiego },
      } },

    { id: "helena", nome: "Helena Prado", servico: "Transferência", chamada: "Vendi o carro da empresa", avulsas: ["prazo", "detran", "aprovado", "robo", "pessoa"],
      abertura: "Bom dia! Vendi o carro da minha empresa e preciso transferir pro comprador",
      humano: (f) => `Bom dia${/^Helena/.test(f.nome_cliente) ? ", Helena" : ""}! Já estou com a ATPV-e e o contrato social. Vou verificar a CND da empresa e te retorno com os próximos passos.`,
      fecho: () => "Perfeito, fico no aguardo!",
      nos: {
        inicio: { m: ["Bom dia! 😊 Sou o assistente virtual do HS Despachante – Jura e vou adiantar isso para você.", "Me manda uma foto ou o PDF da ATPV-e ou do recibo?"], f: { servico: "Transferência de propriedade", papel_cliente: "Vendedora, empresa" }, d: { "ATPV-e ou recibo": "pendente" },
          op: [{ t: "Segue a ATPV-e", docs: ["atpv_empresa"], vai: "atpv" }] },
        atpv: { m: ["Recebi! É o Corolla placa ABC1D23, vendido pela Comercial Horizonte por R$ 98.000,00. Como quem vende é empresa e o valor passa de {cnd_limite}, a equipe vai verificar a CND.", "Pode me mandar o contrato social?"],
          f: { veiculo: "Toyota Corolla 2.0, 2022, branco", placa: "ABC1D23", renavam: "00555123405", estado_registro: "Maringá – PR", documento_transferencia: "ATPV-e", assinatura: "Eletrônica, com e-CPF, em 14/12/2026", vendedor: "Comercial Horizonte Ltda, CNPJ 11.222.333/0001-81", comprador: "Rodrigo Nunes", valor_venda: "R$ 98.000,00" },
          v: ["seda", "#f1f3f6"], d: { "ATPV-e ou recibo": null, "ATPV-e": ["recebido", "Venda de R$ 98.000,00", "atpv_empresa"], "Contrato social": "pendente", "Documento do comprador": "pendente", "Endereço do comprador": "pendente" },
          p: ["Empresa vendedora, com venda acima do limite da CND"], q: ["Verificar a CND da Comercial Horizonte"],
          op: [{ t: "Aqui está o contrato", docs: ["contrato"], vai: "contrato" }, { t: "O que é essa CND?", vai: "cnd" }] },
        cnd: { m: ["É a Certidão Negativa de Débitos, que mostra se a empresa está em dia com os tributos. A equipe verifica pelo CNPJ, que já está na ATPV-e.", "Consegue me mandar o contrato social?"], f: {}, op: [{ t: "Entendi! Aqui está o contrato", docs: ["contrato"], vai: "contrato" }] },
        contrato: { m: ["Recebi o contrato social. Vi que a sócia administradora é a Helena Prado. É com ela que eu falo?"], f: {}, d: { "Contrato social": ["recebido", "Sócia administradora: Helena Prado", "contrato"] },
          op: [{ t: "Sim, sou eu", vai: "helena" }, { t: "Não, sou do financeiro", vai: "financeiro" }] },
        helena: { m: ["Prazer, Helena! Você tem em mãos o documento e o comprovante de endereço do Rodrigo, que está comprando?"], f: { nome_cliente: "Helena Prado" }, op: [{ t: "Vou pedir pra ele e mando depois", vai: "pendente" }] },
        financeiro: { m: ["Certo! Deixei anotado, porque a equipe pode precisar de um documento que autorize você a representar a empresa.", "Você tem em mãos o documento e o comprovante de endereço do Rodrigo, que está comprando?"], f: { nome_cliente: "Financeiro da Comercial Horizonte" }, p: ["Quem fala é do financeiro, não a sócia administradora"], q: ["Confirmar quem representa a empresa"], op: [{ t: "Vou pedir pra ele e mando depois", vai: "pendente" }] },
        pendente: { m: ["Sem pressa, deixo como pendente. O Corolla está financiado? E quando ele pode ir para a vistoria?"], f: {}, op: [{ t: "Tá quitado. Pode ser terça à tarde", vai: "fim" }] },
        fim: { m: ["Anotei: quitado e vistoria na terça à tarde, a confirmar com a equipe."], f: { financiamento: "Não, segundo a cliente", vistoria: "Terça à tarde, a confirmar" }, q: ["Consultar débitos pela placa ABC1D23"], fim: "Verificar a CND e consultar a placa",
          r: () => "A Comercial Horizonte vendeu um Corolla 2022 para Rodrigo Nunes por R$ 98.000,00. A ATPV-e e o contrato social já chegaram. Faltam os documentos do comprador e a CND." },
      } },

    { id: "renato", nome: "Renato Lima", servico: "Primeiro emplacamento", chamada: "Moto zero km", avulsas: ["aprovado", "desconto", "robo", "pessoa"],
      abertura: "Boa tarde! Peguei uma moto zero e preciso emplacar",
      humano: (f) => `Oi, Renato! Já estou com a sua nota e os documentos. ${/^Pediu/.test(f.escolha_placa) ? "Vou ver a placa que você pediu e te mando o orçamento completo." : "Vou montar o orçamento e já te mando."}`,
      fecho: (f) => (/^Pediu/.test(f.escolha_placa) ? "Show, tomara que dê certo essa placa!" : "Show, valeu!"),
      nos: {
        inicio: { m: ["Boa tarde, e parabéns pela moto! 🎉 Sou o assistente virtual do HS Despachante – Jura.", "A nota fiscal saiu no seu nome ou no de uma empresa?"], f: { servico: "Primeiro emplacamento" }, d: { "Nota fiscal": "pendente" },
          op: [{ t: "No meu nome, segue a nota", docs: ["nota"], vai: "nota" }] },
        nota: { m: ["Recebi a nota, Renato! É uma Honda CG 160 vermelha. Não achei nada sobre financiamento nela.", "Você financiou por fora, direto com um banco, por exemplo?"],
          f: { nome_cliente: "Renato Lima", veiculo: "Honda CG 160, 2026, vermelha", nota_fiscal: "Pessoa física, R$ 18.900,00, de 18/12/2026", comprador: "Renato Lima" }, v: ["moto", "#c4452f"],
          d: { "Nota fiscal": ["recebido", "R$ 18.900,00", "nota"], [DOC]: "pendente", [END]: "pendente" }, op: [{ t: "Não, paguei à vista", vai: "vista" }, { t: "Financiei pelo meu banco", vai: "banco" }] },
        vista: { m: ["Perfeito, anotei. Agora me manda seu documento pessoal e um comprovante de endereço?"], f: { financiamento: "Não, segundo o cliente" }, op: [{ t: "Aqui estão. Precisa de vistoria?", docs: ["cnh_renato", "endereco_renato"], vai: "docs" }] },
        banco: { m: ["Que bom que perguntei, isso não aparece na nota. A equipe confirma no Detran-PR antes de dar entrada.", "Agora me manda seu documento pessoal e um comprovante de endereço?"], f: { financiamento: "Sim, contratado fora da concessionária" }, p: ["Financiamento não aparece na nota fiscal"], q: ["Confirmar a alienação no Detran-PR"], op: [{ t: "Aqui estão. Precisa de vistoria?", docs: ["cnh_renato", "endereco_renato"], vai: "docs" }] },
        docs: { m: ["Recebi os dois! Moto zero não precisa de vistoria no primeiro emplacamento.", "Você quer escolher a combinação da placa? É um serviço adicional de {escolha_placa}."], f: { vistoria: "Não precisa" }, d: { [DOC]: ["recebido", "CPF 529.982.247-25", "cnh_renato"], [END]: ["recebido", "Maringá – PR", "endereco_renato"] },
          op: [{ t: "Quero! Dá pra ser RLM 1988?", vai: "escolha" }, { t: "Não precisa, pode ser qualquer uma", vai: "qualquer" }] },
        escolha: { m: ["Anotei RLM 1988! Não consigo garantir ainda: depende das letras liberadas para o Paraná e de estar livre. A equipe confirma e te avisa.", "Quer que a gente cuide também das placas e da instalação?"], f: { escolha_placa: "Pediu RLM 1988, sujeito a confirmação" }, q: ["Ver se a combinação RLM 1988 é possível no Paraná"], op: [{ t: "Quero, com instalação", vai: "fim" }, { t: "Só a documentação", vai: "fim2" }] },
        qualquer: { m: ["Certo, sem escolha de placa.", "Quer que a gente cuide também das placas e da instalação?"], f: { escolha_placa: "Não" }, op: [{ t: "Quero, com instalação", vai: "fim" }, { t: "Só a documentação", vai: "fim2" }] },
        fim: { m: ["Anotado, com placas e instalação! O valor depende do que você escolheu, então a equipe te passa o orçamento completo."], f: { placas: "Com placas e instalação" }, q: ["Montar o orçamento do primeiro emplacamento"], fim: "Documentos reunidos. Falta o orçamento", r: resumoRenato },
        fim2: { m: ["Anotado, só a documentação! A equipe te passa o orçamento."], f: { placas: "Só documentação" }, q: ["Montar o orçamento do primeiro emplacamento"], fim: "Documentos reunidos. Falta o orçamento", r: resumoRenato },
      } },

    { id: "sonia", nome: "Sônia Barros", servico: "Consulta de débitos", chamada: "Meu carro tem débito?", avulsas: ["detran", "robo", "pessoa"],
      abertura: "Oi, queria saber se meu carro tem alguma dívida",
      humano: (f) => (f.placa ? "Oi, Sônia! Estou com a sua placa aqui e vou fazer a consulta agora. Já te mando o resultado." : "Oi, Sônia! Vi que o carro é de Santa Catarina. Me passa a placa e o Renavam, que eu vejo como consultar por lá."),
      fecho: (f) => (f.placa ? "Obrigada, fico esperando!" : "Já pego o documento e te mando!"),
      nos: {
        inicio: { m: ["Oi! Sou o assistente virtual do HS Despachante – Jura e posso adiantar essa consulta. 😊", "O carro é registrado no Paraná?"], f: { servico: "Consulta de débitos" }, op: [{ t: "Sim, é aqui de Maringá", vai: "pr" }, { t: "Não, é de Santa Catarina", vai: "sc" }] },
        pr: { m: ["Boa notícia: para veículo do Paraná, a consulta não tem custo.", "Me passa seu nome e a placa ou o Renavam?"], f: { estado_registro: "Maringá – PR" }, op: [{ t: "Sônia Barros, placa AAA0A00", vai: "placa" }] },
        placa: { m: ["Anotei a placa AAA0A00, Sônia. Quem faz a consulta é a equipe, então ainda não sei te dizer se há débitos.", "Se aparecer alguma coisa, você quer que a gente emita as guias? Custa a partir de {guia}, conforme a quantidade."], f: { nome_cliente: "Sônia Barros", placa: "AAA0A00" }, v: ["carro", "#3b4a63"], q: ["Consultar os débitos da placa AAA0A00"],
          op: [{ t: "Quero sim", vai: "guias" }, { t: "Primeiro quero ver o que tem", vai: "ver" }] },
        guias: { m: ["Combinado! A equipe consulta, te conta o que achou e já prepara as guias."], f: { guias: "Emitir se houver débito" }, fim: "Consulta de débitos no Detran-PR", r: () => "Sônia quer saber os débitos do carro de placa AAA0A00, registrado em Maringá. Já autorizou emitir as guias e sabe que o serviço é cobrado por quantidade." },
        ver: { m: ["Certo! A equipe consulta e te conta o que achou. As guias você decide depois."], f: { guias: "Decide depois da consulta" }, fim: "Consulta de débitos no Detran-PR", r: () => "Sônia quer saber os débitos do carro de placa AAA0A00, registrado em Maringá. Vai decidir sobre as guias depois de ver o resultado." },
        sc: { m: ["Entendi. Para veículo de outro estado, a consulta muda de um lugar para outro, então a equipe cuida direto com você."], f: { nome_cliente: "Sônia Barros", estado_registro: "Santa Catarina" }, p: ["Veículo registrado em outro estado"], q: ["Ver como consultar débitos em Santa Catarina"], fim: "Veículo de outro estado", r: () => "Sônia quer consultar os débitos de um carro registrado em Santa Catarina. Falta pedir a placa e confirmar como a consulta funciona lá." },
      } },

    { id: "paulo", nome: "Paulo Teixeira", servico: "2ª via de CRV", chamada: "Perdi o recibo do carro", avulsas: ["aprovado", "detran", "robo", "pessoa"],
      abertura: "Boa tarde, meu pai perdeu o recibo do carro, aquele de papel. Tem como resolver?",
      humano: (f) => `Oi, Paulo! Vi o documento do seu pai. ${f.procuracao === "Não tem" ? "Vou te explicar como fazer a procuração" : "A procuração também chegou, vou preparar a declaração para ele assinar"} e já te passo o orçamento.`,
      fecho: () => "Que alívio, obrigado!",
      nos: {
        inicio: { m: ["Boa tarde! Tem sim. 😊 Sou o assistente virtual do HS Despachante – Jura. A gente pede a 2ª via, que agora sai em formato digital.", "O carro está no nome do seu pai e você vai resolver por ele?"], f: { servico: "2ª via de CRV", documento_transferencia: "Recibo de papel, perdido" }, op: [{ t: "Isso, sou filho dele", vai: "filho" }] },
        filho: { m: ["Entendi. Como você vai representar o seu pai, você tem uma procuração dele?"], f: { papel_cliente: "Filho do proprietário" }, d: { "Procuração": "pendente", "Documento do proprietário": "pendente", "Declaração assinada": "pendente" }, p: ["Quem pede é um terceiro, filho do proprietário"],
          op: [{ t: "Tenho, e mando o documento dele também", docs: ["procuracao", "cnh_osvaldo"], vai: "procuracao" }, { t: "Não tenho procuração", docs: ["cnh_osvaldo"], vai: "sem" }] },
        procuracao: { m: ["Recebi a procuração e o documento do seu Osvaldo. Obrigado, Paulo!", "Me passa a placa? E em que cidade o carro está registrado?"], f: { nome_cliente: "Paulo Teixeira", proprietario: "Osvaldo Teixeira", procuracao: "Recebida, de 15/12/2026" }, d: { "Procuração": ["recebido", "Para solicitar a 2ª via", "procuracao"], "Documento do proprietário": ["recebido", "Osvaldo Teixeira", "cnh_osvaldo"] }, op: [{ t: "ABC1234, de Sarandi. Ele mora em Maringá", vai: "placa" }] },
        sem: { m: ["Sem problema. Recebi o documento do seu Osvaldo, e a equipe te orienta sobre a procuração.", "Me passa seu nome e a placa? E em que cidade o carro está registrado?"], f: { proprietario: "Osvaldo Teixeira", procuracao: "Não tem" }, d: { "Documento do proprietário": ["recebido", "Osvaldo Teixeira", "cnh_osvaldo"] }, q: ["Orientar sobre a procuração"], op: [{ t: "Paulo. ABC1234, de Sarandi. Ele mora em Maringá", vai: "placa" }] },
        placa: { m: ["Anotei! O carro tem financiamento?"], f: { nome_cliente: "Paulo Teixeira", placa: "ABC1234", estado_registro: "Sarandi – PR", proprietario: "Osvaldo Teixeira, mora em Maringá" }, v: ["seda", "#7d8797"], op: [{ t: "Não tem. E quanto custa?", vai: "preco" }] },
        preco: { m: ["Esse serviço não tem preço fechado. Depende de financiamento, da cidade do registro e de onde o proprietário mora. Como já tenho tudo isso, a equipe monta o orçamento.", "Quando o carro pode ir para a vistoria?"], f: { financiamento: "Não, segundo o filho" }, op: [{ t: "Qualquer dia de manhã", vai: "fim" }] },
        fim: { m: ["Anotei, de manhã. A equipe também prepara a declaração para o seu pai assinar."], f: { vistoria: "De manhã, qualquer dia, a confirmar" }, q: ["Montar o orçamento da 2ª via", "Emitir a declaração para o proprietário assinar"], fim: "Orçamento e declaração da 2ª via",
          r: (f) => `Paulo pede a 2ª via do CRV do carro do pai, Osvaldo, que perdeu o recibo de papel. O carro é de Sarandi, sem financiamento. ${f.procuracao === "Não tem" ? "Ele ainda não tem procuração." : "A procuração já foi enviada."}` },
      } },
  ];

  function resumoCamila(f) {
    return `Camila comprou um Fiat Argo 2021 de Roberto e quer passar para o nome dela.${/firma/.test(f.assinatura) ? " A ATPV-e foi assinada em cartório e precisa ser refeita com assinatura eletrônica." : ""} Já sabe o valor de tabela e que o orçamento depende da consulta.`;
  }
  function resumoDiego(f) {
    return `Diego quer transferir um carro ${f.estado_registro === "Paraná" ? "do Paraná, financiado" : "de São Paulo, quitado"}. O valor de tabela não vale para o caso dele. Propôs fechar por R$ 400,00, e nenhum valor foi confirmado.`;
  }
  function resumoRenato(f) {
    return `Renato quer emplacar uma Honda CG 160 zero km no nome dele. ${/^Pediu/.test(f.escolha_placa) ? "Pediu para escolher a placa e sabe que depende de confirmação." : "Não quer escolher a placa."} Falta passar o orçamento.`;
  }

  const comTabela = (texto, regras) => texto.replace(/\{(\w+)\}/g, (_, id) => { const r = regras.find((x) => x.id === id); return r.tipo === "valor" ? A.moeda(r.valor) : r.valor; });

  // Aplica um passo ao atendimento. Devolve o novo estado e as mensagens, já conferidas pelas travas.
  function aplicar(estado, no, { regras, conversa }) {
    const docs = new Map(estado.documentos.map((d) => [d.nome, { ...d }]));
    for (const [nome, v] of Object.entries(no.d || {})) {
      if (v === null) docs.delete(nome);
      else docs.set(nome, { nome, situacao: v === "pendente" ? "pendente" : v[0], dados: v[1] || "" });
    }
    const soma = (a, b = []) => [...new Set([...a, ...b])];
    const ficha = { ...estado.ficha, ...no.f };
    return A.aplicarResposta(estado, {
      mensagens: no.m.map((t) => comTabela(t, regras)), ficha, documentos: [...docs.values()],
      particularidades: soma(estado.particularidades, no.p), duvidas: soma(estado.duvidas, no.q),
      encaminhar: !!no.fim, motivo: no.fim, resumo: no.fim ? no.r(ficha) : "",
    }, { regras, conversa });
  }

  g.Roteiro = { CENAS, AVULSAS, HUMANO_PADRAO, aplicar };
})(globalThis);
