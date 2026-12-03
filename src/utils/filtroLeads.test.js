// `node --test src/utils/filtroLeads.test.js` — filtro da aba Leads: empreendimento e dias sem atualização (ultimaInteracaoEm).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FAIXAS_DIAS, aplicarFiltro, contagemPorDias, diasSemAtualizacao, FILTRO_VAZIO } from './filtroLeads.js';

const AGORA = Date.parse('2026-12-03T15:00:00Z');
const atras = (d) => new Date(AGORA - d * 86400000).toISOString();
const L = [
  { id: 'a', empreendimentoId: 'E1', empreendimento: 'Newtown SP', ultimaInteracaoEm: atras(3), atribuidoEm: atras(40) },
  { id: 'b', empreendimentoId: 'E1', empreendimento: 'Newtown SP', ultimaInteracaoEm: atras(7.5), atribuidoEm: atras(40) },
  { id: 'c', empreendimentoId: 'E2', empreendimento: 'Wave República', ultimaInteracaoEm: atras(20), atribuidoEm: atras(40) },
  { id: 'd', empreendimentoId: 'E2', empreendimento: 'Wave República', ultimaInteracaoEm: null, atribuidoEm: atras(10) }, // sem ação: conta da chegada
  { id: 'e', empreendimentoId: 'E1', empreendimento: 'Newtown SP', ultimaInteracaoEm: null, atribuidoEm: atras(2) },
];

test('faixas 5+, 7+, 15+, 30+', () => assert.deepEqual(FAIXAS_DIAS, [5, 7, 15, 30]));

test('7+ dias mostra só os leads sem ação há 7 dias ou mais (ultimaInteracaoEm; sem ela, desde que chegou)', () => {
  assert.deepEqual(aplicarFiltro(L, { ...FILTRO_VAZIO, diasMin: 7 }, AGORA).map((l) => l.id), ['b', 'c', 'd']);
  assert.equal(diasSemAtualizacao(L[3], AGORA), 10);
  assert.deepEqual(contagemPorDias(L, FILTRO_VAZIO, AGORA), { 5: 3, 7: 3, 15: 1, 30: 0 });
});

test('combina com o empreendimento', () => {
  assert.deepEqual(aplicarFiltro(L, { ...FILTRO_VAZIO, diasMin: 7, empreendimentos: ['E1'] }, AGORA).map((l) => l.id), ['b']);
});

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const ler = (f) => readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', f), 'utf8').replace(/\r\n/g, '\n');
test('bloqueio: com o bloqueio ligado e abaixo da meta, o botão de entrar na fila fica travado com a mensagem', () => {
  const d = ler('pages/Dashboard.jsx');
  assert.match(d, /travado=\{taxa\?\.bloqueio && taxa\.abaixoDaMeta \? taxa : null\}/);
  assert.match(d, /if \(!presente && podeClicar && travado\) \{/);
  assert.match(d, /Atualize sua carteira para entrar na fila — \{travado\.faltam === 1 \? 'falta 1 lead' : `faltam \$\{travado\.faltam\} leads`\}/);
});
