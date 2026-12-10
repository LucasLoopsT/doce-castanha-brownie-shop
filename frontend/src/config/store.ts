// Configurações da loja. Troque os valores aqui quando tiver os dados oficiais.
export const STORE_CONFIG = {
  // Número da Doce Castanha (DDI + DDD + número, só dígitos). PROVISÓRIO — substituir pelo número real.
  whatsappNumber: "5513900000000",
  /**
   * Endpoint do serviço que envia o pedido automaticamente ao WhatsApp da responsável.
   * Deixe vazio enquanto a infraestrutura não existir: o envio é simulado (ver orderService).
   */
  orderNotifyEndpoint: "",
};
