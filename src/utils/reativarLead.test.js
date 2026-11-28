// `node --test src/utils/reativarLead.test.js` — botão "Reativar lead" só para o editor; janela com origem pré-selecionada e motivo obrigatório.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const ler = (f) => readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', f), 'utf8').replace(/\r\n/g, '\n');

test('Descartados: o botão só aparece para o editor', () => {
  const t = ler('pages/LeadsDescartados.jsx');
  assert.match(t, /const ehEditor = usuario\?\.perfil === 'editor';/);
  assert.match(t, /\{ehEditor && \(\n\s+<button[^>]*data-reativar/);
});
test('janela: origem pré-selecionada, motivo obrigatório, chama a rota de reativar', () => {
  const m = ler('components/ReativarLeadModal.jsx');
  assert.match(m, /useState\(lead\.corretorId \|\| ''\)/);
  assert.match(m, /Devolver ao corretor de origem/);
  assert.match(m, /disabled=\{ocupado \|\| !motivo\.trim\(\) \|\| !corretorId\}/);
  assert.match(m, /api\.post\(`\/leads\/\$\{lead\.id\}\/reativar`, \{ corretorId, motivo: motivo\.trim\(\) \}\)/);
});
