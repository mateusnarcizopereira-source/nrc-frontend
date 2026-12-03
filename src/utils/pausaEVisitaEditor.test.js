// `node --test src/utils/pausaEVisitaEditor.test.js` — pausa no recebimento e visita cadastrada pelo editor.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..');
const ler = (f) => readFileSync(join(SRC, f), 'utf8').replace(/\r\n/g, '\n');

test('botão de pausa: só para corretor; fora do topo; ao lado do selo da fila no Dashboard e na linha do corretor na Fila', () => {
  const b = ler('components/PausaRecebimento.jsx');
  assert.match(b, /const ehCorretor = usuario\?\.perfil === 'corretor';/);
  assert.match(b, /if \(!ehCorretor\) return null;/);
  assert.match(b, /api\.delete\('\/pausa-recebimento'\)/);
  assert.match(b, /api\.post\('\/pausa-recebimento'\)/);
  assert.match(b, /'Entrar em pausa'/);
  assert.match(b, /`Pausado · \$\{minutosRestantes\(usuario\.pausaRecebimento\.ate\)\} min · Voltar a receber`/);
  assert.doesNotMatch(ler('components/Layout.jsx'), /PausaRecebimento/);
  // Dashboard: faixa larga (data-card-fila) com 3 blocos iguais, na ordem FILA (entrar + pausa embaixo) → WHATSAPP → CARTEIRA,
  // alinhada com o grid dos 4 cards (3 colunas no computador; empilhada no celular/tablet).
  const d = ler('pages/Dashboard.jsx');
  assert.match(d, /className="grid grid-cols-1 lg:grid-cols-3 gap-3" data-card-fila/);
  const ordem = ['data-bloco-fila', '<BotaoPresenca ', '<PausaRecebimento rotulo="Pausar" />', 'data-bloco-whatsapp', '<BlocoWhatsapp ', 'data-bloco-carteira', '<TaxaAtualizacao taxa={taxa} grande />'].map((x) => d.indexOf(x));
  assert.ok(ordem.every((p) => p >= 0), `faltando: ${ordem}`);
  assert.deepEqual([...ordem].sort((a, b) => a - b), ordem);
  assert.ok(d.indexOf('data-card-fila') < d.indexOf('{/* Métricas */}'), 'a faixa vem antes dos 4 cards');
  assert.match(ler('pages/OperadorFila.jsx'), /\{c\.corretorId === usuario\?\.id && <div className="mt-1\.5"><PausaRecebimento \/><\/div>\}/);
});

test('contagem regressiva da pausa: minutos que faltam, arredondando para cima', () => {
  const fonte = ler('components/PausaRecebimento.jsx').match(/export const minutosRestantes = (\(ate, agora = Date\.now\(\)\) => .*?);\n/);
  assert.ok(fonte, 'minutosRestantes exportada');
  const minutosRestantes = new Function(`return ${fonte[1]}`)(); // a mesma expressão do componente
  const agora = Date.parse('2026-11-28T13:00:00Z');
  assert.equal(minutosRestantes('2026-11-28T13:37:00Z', agora), 37);
  assert.equal(minutosRestantes('2026-11-28T13:00:30Z', agora), 1);
  assert.equal(minutosRestantes('2026-11-28T12:59:00Z', agora), 0);
});

test('tela da Fila marca "Em pausa" para todos que veem a fila', () => {
  assert.match(ler('pages/OperadorFila.jsx'), /\{c\.emPausa && \(\n\s+<span data-em-pausa[^>]*>[\s\S]*?Em pausa/);
});

test('GOD Painel tem o resumo das pausas do dia; o sino tem ícone para o fim da pausa', () => {
  assert.match(ler('pages/GodPainel.jsx'), /<PausasRecebimentoPainel \/>/);
  assert.match(ler('components/PausasRecebimentoPainel.jsx'), /api\.get\('\/god\/pausas', \{ params: \{ dia \} \}\)/);
  assert.match(ler('components/SinoNotificacoes.jsx'), /pausa_encerrada: 'player-play'/);
});

test('visita pelo editor: no detalhe de lead de outro corretor e pelo Painel de Visitas (busca e filtro por corretor)', () => {
  const d = ler('pages/LeadDetalhe.jsx');
  assert.match(d, /const editorAgendaVisita = usuario\?\.perfil === 'editor' && !isCorretorResponsavel;/);
  assert.match(d, /if \(!podeEscrever && !editorAgendaVisita\) return;/);
  assert.match(d, /searchParams\.get\('agendarVisita'\) === '1'/);
  assert.match(d, /Cadastrar visita para \{lead\.corretorNome\}/);
  const pv = ler('pages/PainelVisitas.jsx');
  assert.match(pv, /\{usuario\?\.perfil === 'editor' && <CadastrarVisitaEditor \/>\}/);
  const c = ler('components/CadastrarVisitaEditor.jsx');
  assert.match(c, /navigate\(`\/leads\/\$\{l\.id\}\?agendarVisita=1`\)/);
  assert.match(c, /Todos os corretores/);
});
