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
