// Regras puras da aba Primeira mensagem (testadas em primeiraMensagem.test.js).
export function formatarNumero(n) {
  const d = String(n || '').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return d;
}
// Só o que vai para o servidor (sem campos da tela), para comparar com o que está salvo.
export const limpo = (itens) => itens.map((i) => (i.tipo === 'midia'
  ? { tipo: 'midia', midiaCaminho: i.midiaCaminho, mimetype: i.mimetype, nomeArquivo: i.nomeArquivo || '', legenda: i.legenda || '' }
  : { tipo: 'texto', texto: i.texto || '' }));
export const preenchidos = (itens) => itens.filter((i) => i.tipo === 'midia' || String(i.texto || '').trim());

// Motivos dos botões bloqueados (puro).
// sequencia/sequenciaSalva: 2ª a 5ª mensagem (só conta para o Salvar; o teste usa só a primeira mensagem).
export const seq4 = (s) => [0, 1, 2, 3].map((k) => String((s || [])[k] || ''));
export function motivosDosBotoes({ itens, salvos, whatsapp, ocupado, sequencia = null, sequenciaSalva = null }) {
  const mudouItens = JSON.stringify(limpo(preenchidos(itens))) !== JSON.stringify(limpo(salvos || []));
  const mudouSeq = sequencia !== null && JSON.stringify(seq4(sequencia)) !== JSON.stringify(seq4(sequenciaSalva));
  const mudou = mudouItens;
  const vazio = preenchidos(itens).length === 0;
  let salvar = null;
  if (ocupado) salvar = 'Aguarde…';
  else if (vazio && !(salvos || []).length) salvar = 'Escreva pelo menos uma mensagem.';
  else if (!mudouItens && !mudouSeq) salvar = 'Nada novo para salvar.';
  let teste = null;
  if (ocupado) teste = 'Aguarde…';
  else if (!whatsapp?.conectado) teste = 'Conecte o seu WhatsApp em Meu WhatsApp.';
  else if (!whatsapp?.numeroTeste) teste = 'Salve o número de teste em Meu WhatsApp.';
  else if (!(salvos || []).length) teste = 'Salve a mensagem antes do teste.';
  else if (mudou) teste = 'Salve as mudanças antes do teste.';
  return { salvar, teste, mudou: mudouItens || mudouSeq };
}


// Estado do interruptor (puro): 'off' (cinza), 'on' (verde, conectado) ou 'reconectar' (vermelho: ON, mas desconectado).
export function estadoDoInterruptor({ envioAtivo, conectado }) {
  if (!envioAtivo) return 'off';
  return conectado ? 'on' : 'reconectar';
}
