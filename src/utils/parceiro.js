// Conta de parceiro externo (perfil "parceiro", ex.: Teixeira Duarte): só leitura, só a lista de leads e o detalhe do lead.
// O corte de verdade é no backend (lista fechada de rotas); aqui só não se chama nem se mostra o que daria 403.
export const ehParceiro = (usuario) => usuario?.perfil === 'parceiro';

// Telas que a conta parceira pode abrir.
export function rotaDoParceiro(caminho) {
  return caminho === '/leads' || /^\/leads\/[^/]+$/.test(caminho || '');
}
