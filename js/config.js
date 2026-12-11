/* =========================================================
   CONFIGURAÇÕES DA LOJA — edite aqui os dados da Pant Joias
   ========================================================= */
window.LOJA = {
  nome: "Pant Joias",
  slogan: "Aço inoxidável e folheados com brilho que permanece.",

  // WhatsApp: só números, com código do país (55) e DDD.
  // Exemplo: 55 + 85 + 999999999  ->  "5585999999999"
  whatsapp: "558192116537",

  instagram: "https://www.instagram.com/pantjoias",   // link do seu perfil
  email: "contato@pantjoias.com.br",

  // Parcelamento exibido nos produtos (0 = não mostrar)
  parcelasSemJuros: 0,

  // Frete: texto exibido no carrinho (o valor é combinado no WhatsApp)
  textoFrete: "Frete calculado e combinado pelo WhatsApp.",
  freteGratisAcimaDe: 299, // 0 = não exibir aviso de frete grátis

  formasPagamento: ["Pix", "Cartão de crédito", "Cartão de débito", "Dinheiro"],
  // Aviso mostrado quando a cliente escolhe cartão
  avisoCartao: "Cartão: enviamos o link de pagamento pelo WhatsApp ou você passa na maquininha na retirada. Parcelamento a combinar.",

  // Local de retirada (aparece na sacola quando a cliente escolhe "Retirada")
  retirada: {
    endereco: "Rua Joaquim Gomes de Melo, 166 – Cajá",
    referencia: "Na rua do Alex Moto Táxi",
    cidade: "Carpina – PE",
    cep: "55813-210",
    horario: "",          // ex.: "Seg a sex, 9h às 18h"
    observacao: "Avise pelo WhatsApp antes de vir buscar.",
  },
};
