/* Documentos fictícios da demonstração, desenhados na hora. Não imitam o visual dos documentos oficiais. */
(function (g) {
  "use strict";
  const ARGO = [["Placa", "BRA2E19"], ["Renavam", "01234567897"], ["Veículo", "Fiat Argo 1.0, 2021, prata"], ["Registrado em", "Maringá – PR"]];
  const ROBERTO = [["Vendedor", "Roberto da Silva"], ["CPF do vendedor", "111.444.777-35"]];
  const CAMILA = [["Compradora", "Camila Rocha Costa"], ["CPF da compradora", "123.456.789-09"]];

  // tipo escolhe a cor e o desenho; os campos são o que o agente lê
  const DOCS = [
    { id: "atpv_ok", tipo: "atpv", rotulo: "ATPV-e com assinatura eletrônica", titulo: "Autorização para transferência (ATPV-e)",
      campos: [...ARGO, ...ROBERTO, ...CAMILA, ["Valor da venda", "R$ 62.000,00"], ["Data da venda", "12/12/2026"], ["Assinaturas", "Eletrônicas, pelo app CNH do Brasil, em 12/12/2026"]] },
    { id: "atpv_firma", tipo: "atpv", rotulo: "ATPV-e com firma em cartório", titulo: "Autorização para transferência (ATPV-e)",
      campos: [...ARGO, ...ROBERTO, ...CAMILA, ["Valor da venda", "R$ 62.000,00"], ["Data da venda", "10/12/2026"], ["Assinaturas", "Manuscritas, com firma reconhecida em 10/12/2026"]] },
    { id: "cnh", tipo: "pessoal", rotulo: "Documento pessoal", titulo: "Documento pessoal com foto",
      campos: [["Nome", "Camila Rocha Ferreira"], ["CPF", "123.456.789-09"], ["Nascimento", "08/03/1994"], ["Validade", "20/04/2036"]] },
    { id: "endereco", tipo: "endereco", rotulo: "Comprovante de endereço", titulo: "Conta de energia",
      campos: [["Nome", "Camila Rocha Ferreira"], ["Endereço", "Rua Exemplo, 100, Zona 7"], ["Cidade", "Maringá – PR"], ["Emissão", "05/12/2026"]] },
    { id: "certidao", tipo: "certidao", rotulo: "Certidão de casamento", titulo: "Certidão de casamento",
      campos: [["Nome antes do casamento", "Camila Rocha Costa"], ["Nome após o casamento", "Camila Rocha Ferreira"], ["Cônjuge", "Lucas Ferreira"], ["Data do casamento", "14/02/2026"]] },
    { id: "atpv_empresa", tipo: "atpv", rotulo: "ATPV-e com empresa vendedora", titulo: "Autorização para transferência (ATPV-e)",
      campos: [["Placa", "ABC1D23"], ["Renavam", "00555123405"], ["Veículo", "Toyota Corolla 2.0, 2022, branco"], ["Registrado em", "Maringá – PR"],
        ["Vendedora", "Comercial Horizonte Ltda"], ["CNPJ da vendedora", "11.222.333/0001-81"], ["Comprador", "Rodrigo Nunes"], ["CPF do comprador", "529.982.247-25"],
        ["Valor da venda", "R$ 98.000,00"], ["Data da venda", "14/12/2026"], ["Assinaturas", "Eletrônicas, com e-CPF, em 14/12/2026"]] },
    { id: "contrato", tipo: "papel", rotulo: "Contrato social", titulo: "Contrato social",
      campos: [["Empresa", "Comercial Horizonte Ltda"], ["CNPJ", "11.222.333/0001-81"], ["Sócia administradora", "Helena Prado, assina sozinha"], ["Sede", "Maringá – PR"]] },
    { id: "cnh_helena", tipo: "pessoal", rotulo: "Documento da representante", titulo: "Documento pessoal com foto",
      campos: [["Nome", "Helena Prado"], ["CPF", "987.654.321-00"], ["Nascimento", "17/06/1981"], ["Validade", "02/10/2033"]] },
    { id: "nota", tipo: "nota", rotulo: "Nota fiscal da moto", titulo: "Nota fiscal de veículo novo",
      campos: [["Comprador", "Renato Lima"], ["CPF", "529.982.247-25"], ["Veículo", "Honda CG 160, 2026, vermelha"], ["Chassi", "9C2EXEMPL0R000001"],
        ["Valor", "R$ 18.900,00"], ["Emissão", "18/12/2026"], ["Alienação", "Não informada"], ["Benefício tributário", "Nenhum"]] },
    { id: "cnh_renato", tipo: "pessoal", rotulo: "Documento pessoal", titulo: "Documento pessoal com foto",
      campos: [["Nome", "Renato Lima"], ["CPF", "529.982.247-25"], ["Nascimento", "22/09/1988"], ["Validade", "11/07/2031"]] },
    { id: "endereco_renato", tipo: "endereco", rotulo: "Comprovante de endereço", titulo: "Conta de energia",
      campos: [["Nome", "Renato Lima"], ["Endereço", "Avenida Modelo, 250, Jardim Alvorada"], ["Cidade", "Maringá – PR"], ["Emissão", "02/12/2026"]] },
    { id: "procuracao", tipo: "papel", rotulo: "Procuração", titulo: "Procuração",
      campos: [["Quem autoriza", "Osvaldo Teixeira"], ["Quem representa", "Paulo Teixeira"], ["Poderes", "Solicitar a 2ª via do CRV e assinar documentos"], ["Data", "15/12/2026"]] },
    { id: "cnh_osvaldo", tipo: "pessoal", rotulo: "Documento do proprietário", titulo: "Documento pessoal com foto",
      campos: [["Nome", "Osvaldo Teixeira"], ["CPF", "111.444.777-35"], ["Nascimento", "30/01/1952"], ["Validade", "09/05/2028"]] },
    { id: "endereco_osvaldo", tipo: "endereco", rotulo: "Endereço do proprietário", titulo: "Conta de energia",
      campos: [["Nome", "Osvaldo Teixeira"], ["Endereço", "Rua Modelo, 45, Vila Operária"], ["Cidade", "Maringá – PR"], ["Emissão", "04/12/2026"]] },
    { id: "crv_papel", tipo: "atpv", rotulo: "Recibo antigo de papel", titulo: "Recibo de transferência em papel (CRV)",
      campos: [...ARGO, ...ROBERTO, ...CAMILA, ["Valor da venda", "R$ 62.000,00"], ["Data da venda", "11/12/2026"], ["Assinaturas", "Manuscritas, com firma reconhecida em 11/12/2026"]] },
  ];
  const COR = { atpv: "#0b45b5", pessoal: "#1c6b57", endereco: "#a34a00", certidao: "#7a2f52", nota: "#33405c", papel: "#4b4a45" };
  const LARG = 1100;

  // Desenho que ajuda a reconhecer o tipo de documento, à direita do cabeçalho ou da folha
  function enfeite(x, d, alt) {
    x.save();
    if (d.tipo === "pessoal") {
      x.fillStyle = "#dfe7e3"; x.fillRect(840, 160, 210, 250);
      x.fillStyle = "#8fa69d"; x.beginPath(); x.arc(945, 250, 48, 0, 7); x.fill();
      x.beginPath(); x.ellipse(945, 410, 88, 96, 0, Math.PI, 0); x.fill();
    } else if (d.tipo === "nota") {
      x.fillStyle = "#fff"; let p = 760; for (const w of "3141526535897932384626433832795".split("")) { x.fillRect(p, 26, +w, 62); p += +w + 5; }
    } else if (d.tipo === "endereco") {
      [40, 62, 48, 80, 70, 96, 84].forEach((h, i) => { x.fillStyle = i === 6 ? "#a34a00" : "#ecd3bd"; x.fillRect(806 + i * 36, 400 - h * 1.6, 24, h * 1.6); });
    } else if (d.tipo === "certidao") {
      x.strokeStyle = "#d9bfca"; x.lineWidth = 3; x.strokeRect(18, 130, LARG - 36, alt - 148); x.strokeRect(27, 139, LARG - 54, alt - 166);
      x.fillStyle = "#e9d5de"; x.beginPath(); for (let i = 0; i < 32; i++) { const r = i % 2 ? 62 : 74, a = (i * Math.PI) / 16; x.lineTo(950 + r * Math.cos(a), 290 + r * Math.sin(a)); } x.fill();
      x.strokeStyle = "#7a2f52"; x.beginPath(); x.arc(950, 290, 44, 0, 7); x.stroke();
    } else if (d.tipo === "papel") {
      x.fillStyle = "#e3e1da"; for (let i = 0; i < 9; i++) x.fillRect(800, 160 + i * 26, i % 4 === 3 ? 150 : 250, 9);
    }
    x.restore();
  }

  const emDupla = (d) => d.campos.length > 4;
  const alturaDe = (d) => Math.max(470, 160 + (emDupla(d) ? Math.ceil(d.campos.length / 2) * 92 : d.campos.length * 78));
  function desenhar(d, lido) {
    const dupla = emDupla(d), c = document.createElement("canvas");
    c.width = LARG; c.height = alturaDe(d);
    const x = c.getContext("2d"), f = (p, t) => (x.font = `${p} ${t}px Overpass, Arial, sans-serif`);
    x.fillStyle = "#fcfbf7"; x.fillRect(0, 0, LARG, c.height);
    x.fillStyle = COR[d.tipo]; x.fillRect(0, 0, LARG, 114);
    enfeite(x, d, c.height);
    x.fillStyle = "#fff"; f(700, 40); x.fillText(d.titulo, 40, 56);
    f(400, 25); x.fillText("Documento fictício para demonstração", 40, 93);
    d.campos.forEach(([r, v], i) => {
      const cx = dupla ? 40 + (i % 2) * 530 : 48, cy = 164 + (dupla ? Math.floor(i / 2) * 92 : i * 78), max = dupla ? 480 : 700;
      x.fillStyle = "#5b6373"; f(400, 23); x.fillText(r, cx, cy);
      f(700, 31);
      const partes = [""]; for (const p of v.split(" ")) { const k = partes.length - 1; if (partes[k] && x.measureText(partes[k] + " " + p).width > max) partes.push(p); else partes[k] += (partes[k] ? " " : "") + p; }
      partes.forEach((l, k) => {
        const y = cy + 36 + k * 33;
        if (lido) { x.fillStyle = "#ffd84a"; x.fillRect(cx - 6, y - 27, x.measureText(l).width + 12, 36); }
        x.fillStyle = "#10151f"; x.fillText(l, cx, y);
      });
    });
    x.save(); x.translate(LARG / 2, c.height / 2 + 60); x.rotate(-0.2); x.textAlign = "center"; x.fillStyle = "rgba(20,30,50,.075)"; f(800, 100); x.fillText("EXEMPLO SEM VALOR", 0, 0); x.restore();
    return c;
  }
  const achar = (id) => DOCS.find((d) => d.id === id), cache = new Map();
  function miniatura(id, lido = false) {
    const k = id + lido;
    if (!cache.has(k)) cache.set(k, desenhar(achar(id), lido).toDataURL("image/jpeg", 0.86));
    return cache.get(k);
  }
  const imagem = (id) => new Promise((ok) => desenhar(achar(id)).toBlob(ok, "image/png"));
  const comoTexto = (id) => { const d = achar(id); return `${d.titulo}\n${d.campos.map((c) => c.join(": ")).join("\n")}`; };
  // Medidas para a página reservar o espaço antes de a imagem abrir
  const medidas = (id) => `width="${LARG}" height="${alturaDe(achar(id))}"`;
  // As miniaturas usam a fonte da página: refazer quando ela terminar de carregar.
  const limpar = () => cache.clear();

  g.Documentos = { DOCS, achar, medidas, miniatura, imagem, comoTexto, limpar };
})(globalThis);
