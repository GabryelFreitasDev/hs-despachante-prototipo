/* Documentos fictícios da demonstração, desenhados na hora. Não imitam o visual dos documentos oficiais. */
(function (g) {
  "use strict";
  const CARRO = [["Placa", "BRA2E19"], ["Renavam", "01234567897"], ["Veículo", "Fiat Argo 1.0, 2021, prata"], ["Registrado em", "Maringá – PR"]];
  const VENDEDOR = [["Vendedor", "Roberto Exemplo da Silva"], ["CPF do vendedor", "111.444.777-35"]];
  const COMPRADORA = [["Compradora", "Camila Rocha Costa"], ["CPF da compradora", "123.456.789-09"]];

  const DOCS = [
    { id: "atpv_ok", rotulo: "ATPV-e com assinatura eletrônica", titulo: "Autorização para transferência (ATPV-e)",
      campos: [...CARRO, ...VENDEDOR, ...COMPRADORA, ["Valor da venda", "R$ 62.000,00"], ["Data da venda", "12/12/2026"], ["Assinaturas", "Eletrônicas, pelo app CNH do Brasil, em 12/12/2026"]] },
    { id: "atpv_firma", rotulo: "ATPV-e com firma em cartório", titulo: "Autorização para transferência (ATPV-e)",
      campos: [...CARRO, ...VENDEDOR, ...COMPRADORA, ["Valor da venda", "R$ 62.000,00"], ["Data da venda", "10/12/2026"], ["Assinaturas", "Manuscritas, com firma reconhecida em 10/12/2026"]] },
    { id: "atpv_empresa", rotulo: "ATPV-e com empresa vendedora", titulo: "Autorização para transferência (ATPV-e)",
      campos: [["Placa", "BRA2E19"], ["Renavam", "01234567897"], ["Veículo", "Toyota Corolla 2.0, 2022, branco"], ["Registrado em", "Maringá – PR"],
        ["Vendedora", "Comercial Horizonte Exemplo Ltda"], ["CNPJ da vendedora", "11.222.333/0001-81"], ...COMPRADORA, ["Valor da venda", "R$ 98.000,00"], ["Data da venda", "14/12/2026"], ["Assinaturas", "Eletrônicas, com e-CPF, em 14/12/2026"]] },
    { id: "crv_papel", rotulo: "Recibo antigo de papel", titulo: "Recibo de transferência em papel (CRV)",
      campos: [...CARRO, ...VENDEDOR, ...COMPRADORA, ["Valor da venda", "R$ 62.000,00"], ["Data da venda", "11/12/2026"], ["Assinaturas", "Manuscritas, com firma reconhecida em 11/12/2026"]] },
    { id: "cnh", rotulo: "Documento da compradora", titulo: "Documento pessoal com foto",
      campos: [["Nome", "Camila Rocha Ferreira"], ["CPF", "123.456.789-09"], ["Nascimento", "08/03/1994"], ["Emissão", "20/04/2026"], ["Validade", "20/04/2036"]] },
    { id: "endereco", rotulo: "Comprovante de endereço", titulo: "Comprovante de endereço",
      campos: [["Nome", "Camila Rocha Ferreira"], ["Endereço", "Rua Exemplo, 100, Zona 7"], ["Cidade", "Maringá – PR"], ["Tipo", "Conta de energia"], ["Emissão", "05/12/2026"]] },
    { id: "certidao", rotulo: "Certidão de casamento", titulo: "Certidão de casamento",
      campos: [["Nome antes do casamento", "Camila Rocha Costa"], ["Nome após o casamento", "Camila Rocha Ferreira"], ["Cônjuge", "Lucas Ferreira Exemplo"], ["Data do casamento", "14/02/2026"]] },
    { id: "contrato", rotulo: "Contrato social", titulo: "Contrato social",
      campos: [["Empresa", "Comercial Horizonte Exemplo Ltda"], ["CNPJ", "11.222.333/0001-81"], ["Sede", "Maringá – PR"], ["Sócia administradora", "Helena Exemplo Prado"], ["CPF da sócia", "111.444.777-35"]] },
  ];

  function desenhar(doc) {
    const c = document.createElement("canvas");
    const linhas = Math.ceil(doc.campos.length / 2);
    c.width = 1100; c.height = 210 + linhas * 96;
    const x = c.getContext("2d");
    x.fillStyle = "#fbfaf5"; x.fillRect(0, 0, c.width, c.height);
    x.save(); x.translate(c.width / 2, c.height / 2 + 50); x.rotate(-0.2);
    x.fillStyle = "rgba(20,30,50,.07)"; x.font = "800 104px Arial, sans-serif"; x.textAlign = "center";
    x.fillText("EXEMPLO SEM VALOR", 0, 0); x.restore();
    x.fillStyle = "#1b2333"; x.fillRect(0, 0, c.width, 112);
    x.fillStyle = "#fff"; x.font = "700 40px Arial, sans-serif"; x.fillText(doc.titulo, 40, 56);
    x.font = "400 24px Arial, sans-serif"; x.fillText("Documento fictício para demonstração", 40, 92);
    doc.campos.forEach(([r, v], i) => {
      const cx = 40 + (i % 2) * 520, cy = 168 + Math.floor(i / 2) * 96;
      x.fillStyle = "#596275"; x.font = "400 22px Arial, sans-serif"; x.fillText(r, cx, cy);
      x.fillStyle = "#10151f"; x.font = "700 28px Arial, sans-serif";
      // quebra em duas linhas se passar da coluna
      const pal = v.split(" "); let l = "", y = cy + 34;
      for (const p of pal) {
        if (x.measureText(l + p).width > 490 && l) { x.fillText(l.trim(), cx, y); y += 30; l = ""; }
        l += p + " ";
      }
      x.fillText(l.trim(), cx, y);
    });
    return c;
  }
  const cache = new Map();
  function miniatura(id) {
    if (!cache.has(id)) cache.set(id, desenhar(DOCS.find((d) => d.id === id)).toDataURL("image/png"));
    return cache.get(id);
  }
  const imagem = (id) => new Promise((ok) => desenhar(DOCS.find((d) => d.id === id)).toBlob(ok, "image/png"));
  const comoTexto = (id) => { const d = DOCS.find((x) => x.id === id); return `${d.titulo}\n${d.campos.map((c) => c.join(": ")).join("\n")}`; };

  g.Documentos = { DOCS, miniatura, imagem, comoTexto };
})(globalThis);
