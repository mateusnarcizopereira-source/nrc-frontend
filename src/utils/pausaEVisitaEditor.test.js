// `node --test src/utils/pausaEVisitaEditor.test.js` — pausa no recebimento e visita cadastrada pelo editor.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..');
const ler = (f) => readFileSync(join(SRC, f), 'utf8').replace(/\r\n/g, '\n');

test('botão de pausa: só para corretor, no topo (desktop e celular) e na tela da Fila', () => {
  const b = ler('components/PausaRecebimento.jsx');
  assert.match(b, /const ehCorretor = usuario\?\.perfil === 'corretor';/);
  assert.match(b, /if \(!ehCorretor\) return null;/);
  assert.match(b, /api\.delete\('\/pausa-recebimento'\)/);
  assert.match(b, /api\.post\('\/pausa-recebimento'\)/);
  const l = ler('components/Layout.jsx');
  assert.match(l, /<PausaRecebimento \/>/);
  assert.match(l, /<PausaRecebimento compacto \/>/);
  assert.match(ler('pages/OperadorFila.jsx'), /<PausaRecebimento \/>/);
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
