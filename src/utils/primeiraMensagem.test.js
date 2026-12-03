// `node --test src/utils/primeiraMensagem.test.js` — pré-visualização da primeira mensagem: mesmas regras de variáveis do backend.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { primeiroNome, aplicarVariaveis, tipoDaMidia } from './primeiraMensagem.js';

const AQUI = dirname(fileURLToPath(import.meta.url));
const ler = (f) => readFileSync(join(AQUI, '..', f), 'utf8').replace(/\r\n/g, '\n');
const casos = JSON.parse(readFileSync(join(AQUI, 'primeiraMensagem.casos.json'), 'utf8'));

test('primeiro nome: mesmos casos do backend', () => {
  for (const [entrada, esperado] of casos.primeiroNome) assert.equal(primeiroNome(entrada), esperado, JSON.stringify(entrada));
});
test('frase final: a variável some sem deixar a frase estranha', () => {
  for (const [texto, nome, esperado] of casos.frases) assert.equal(aplicarVariaveis(texto, { nomeLead: nome, corretor: 'Narcizo Teste', empreendimento: 'Inside Brooklin' }), esperado, texto);
});
test('tipo de mídia', () => {
  assert.equal(tipoDaMidia('image/png'), 'imagem'); assert.equal(tipoDaMidia('video/mp4'), 'video'); assert.equal(tipoDaMidia('application/pdf'), 'documento');
});
test('pré-visualização: balões, legenda com variáveis, só mostra (não chama a API)', () => {
  const p = ler('components/PreviaWhatsapp.jsx');
  assert.match(p, /aplicarVariaveis\(m\.texto, dados\)/);
  assert.match(p, /aplicarVariaveis\(m\.legenda, dados\)/);
  assert.doesNotMatch(p, /api\.|fetch\(/);
});
test('telas só aparecem para quem está liberado; a tela de conexão mostra a privacidade antes do botão', () => {
  assert.match(ler('components/Layout.jsx'), /if \(primeiraMensagem && \['corretor', 'editor'\]\.includes\(perfil\)\)/);
  const t = ler('pages/MeuWhatsapp.jsx');
  assert.ok(t.indexOf('data-privacidade') < t.indexOf('Conectar meu WhatsApp'));
  assert.match(t, /nunca lê, recebe, guarda ou consulta/);
});

// ── Aba Primeira mensagem (redesenho) ──
test('botões bloqueados mostram o motivo', async () => {
  const { motivosDosBotoes } = await import('./primeiraMensagemTela.js');
  const ok = { conectado: true, numeroTeste: '5511900000001' };
  const salvos = [{ tipo: 'texto', texto: 'Olá' }];
  assert.deepEqual(motivosDosBotoes({ itens: [{ tipo: 'texto', texto: '' }], salvos: [], whatsapp: ok }), { salvar: 'Escreva pelo menos uma mensagem.', teste: 'Salve a mensagem antes do teste.', mudou: false });
  assert.equal(motivosDosBotoes({ itens: salvos, salvos, whatsapp: ok }).salvar, 'Nada novo para salvar.');
  assert.equal(motivosDosBotoes({ itens: salvos, salvos, whatsapp: ok }).teste, null);
  assert.equal(motivosDosBotoes({ itens: [{ tipo: 'texto', texto: 'Oi' }], salvos, whatsapp: ok }).teste, 'Salve as mudanças antes do teste.');
  assert.equal(motivosDosBotoes({ itens: salvos, salvos, whatsapp: { conectado: true, numeroTeste: '' } }).teste, 'Salve o número de teste em Meu WhatsApp.');
  assert.equal(motivosDosBotoes({ itens: salvos, salvos, whatsapp: { conectado: false } }).teste, 'Conecte o seu WhatsApp em Meu WhatsApp.');
  // cartão vazio a mais não conta como mudança
  assert.equal(motivosDosBotoes({ itens: [...salvos, { tipo: 'texto', texto: '  ' }], salvos, whatsapp: ok }).mudou, false);
});
test('número conectado na faixa', async () => {
  const { formatarNumero } = await import('./primeiraMensagemTela.js');
  assert.equal(formatarNumero('5511957110677'), '(11) 95711-0677');
  assert.equal(formatarNumero('551133334444'), '(11) 3333-4444');
});
test('tela: faixa do WhatsApp, lista com Configurada/Falta configurar, cartões sem o checkbox, celular simulado e rodapé fixo', () => {
  const t = ler('pages/PrimeiraMensagem.jsx');
  for (const marca of ['data-faixa-whatsapp', 'data-lista-empreendimentos', 'data-cartao-mensagem', 'data-ajuda-variaveis', 'data-celular-simulado', 'data-rodape-primeira-mensagem']) assert.match(t, new RegExp(marca));
  assert.match(t, /'Configurada' : 'Falta configurar'/);
  assert.doesNotMatch(t, /Uso mais de uma mensagem/);
  assert.match(t, /Ver como fica/);
  assert.match(t, /el\.setSelectionRange\(ini \+ v\.length, ini \+ v\.length\)/); // variável no ponto do cursor
});

test('interruptor WhatsApp ON/OFF: OFF cinza, ON conectado verde, ON desconectado pede reconectar', async () => {
  const { estadoDoInterruptor } = await import('./primeiraMensagemTela.js');
  assert.equal(estadoDoInterruptor({ envioAtivo: false, conectado: true }), 'off');
  assert.equal(estadoDoInterruptor({ envioAtivo: true, conectado: true }), 'on');
  assert.equal(estadoDoInterruptor({ envioAtivo: true, conectado: false }), 'reconectar');
  const c = ler('components/IndicadorWhatsapp.jsx');
  assert.match(c, /api\.put\('\/meu-whatsapp\/envio', \{ ativo: !info\.envioAtivo \}\)/);
  assert.match(c, /Desconectado — reconectar/);
});

test('telas para todo corretor; o interruptor do Dashboard só para quem tem envio liberado', () => {
  const c = ler('components/IndicadorWhatsapp.jsx');
  assert.match(c, /setLiberado\(Boolean\(v\[campo\]\)\)/);
  assert.match(c, /useAcessoPrimeiraMensagem\(usuarioId, 'envioLiberado'\)/);
});

test('sequência (2ª a 7ª): mudar só ela libera o Salvar; campos só com o acompanhamento ligado', async () => {
  const { motivosDosBotoes } = await import('./primeiraMensagemTela.js');
  const s = [{ tipo: 'texto', texto: 'Olá' }];
  const ok = { conectado: true, numeroTeste: '5511900000001' };
  assert.equal(motivosDosBotoes({ itens: s, salvos: s, whatsapp: ok, sequencia: ['a', '', '', ''], sequenciaSalva: ['', '', '', ''] }).salvar, null);
  assert.equal(motivosDosBotoes({ itens: s, salvos: s, whatsapp: ok, sequencia: ['a', '', '', ''], sequenciaSalva: ['a', '', '', ''] }).salvar, 'Nada novo para salvar.');
  assert.match(ler('pages/PrimeiraMensagem.jsx'), /\{whatsapp\?\.leituraAtiva && \(\n\s+<div className="card p-3 space-y-3" data-sequencia>/);
});

test('variáveis do empreendimento ({tipologia}, {condicao}, {localizacao}, {lazer}) e sequência de 6 itens (2ª a 7ª)', async () => {
  const { seq6, itemSeq } = await import('./primeiraMensagemTela.js');
  const extras = { tipologia: 'os studios possuem 23m²', condicao: 'Partem de R$ 380.000,00', localizacao: 'A 2 minutos do metrô', lazer: 'Academia' };
  assert.equal(aplicarVariaveis('No {empreendimento}, {tipologia}.\n\n{condicao}.', { empreendimento: 'Urbany Brooklin', extras }), 'No Urbany Brooklin, os studios possuem 23m².\n\nPartem de R$ 380.000,00.');
  assert.equal(aplicarVariaveis('{localizacao} | {lazer}', { extras: {} }), ' | ');
  assert.equal(seq6(['a']).length, 6);
  assert.deepEqual(itemSeq('a'), { texto: 'a' });
  assert.deepEqual(itemSeq({ texto: 'b', midiaCaminho: 'p/x.jpg', mimetype: 'image/jpeg', nomeArquivo: 'mapa.jpg', textoSemImagem: 'c' }), { texto: 'b', midiaCaminho: 'p/x.jpg', mimetype: 'image/jpeg', nomeArquivo: 'mapa.jpg', textoSemImagem: 'c' });
});
