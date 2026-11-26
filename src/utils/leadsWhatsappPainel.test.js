// `node --test src/utils/leadsWhatsappPainel.test.js` — painel dos leads do grupo de WhatsApp no GOD Painel.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..');
const painel = readFileSync(join(SRC, 'components/LeadsWhatsappPainel.jsx'), 'utf8');
const god = readFileSync(join(SRC, 'pages/GodPainel.jsx'), 'utf8');

test('está no GOD Painel (só editor) e só carrega ao clicar', () => {
  assert.match(god, /<LeadsWhatsappPainel \/>/);
  assert.doesNotMatch(painel, /useEffect/);
});
test('usa só as rotas do editor e o empreendimento é escolhido entre os da integração', () => {
  const rotas = [...painel.matchAll(/api\.(get|post)\(`?'?([^'`,)]+)/g)].map((m) => m[2].replace(/\$\{[^}]+\}/g, ':id')).sort();
  assert.deepEqual(rotas, ['/empreendimentos', '/leads-whatsapp/estado', '/leads-whatsapp/revisao', '/leads-whatsapp/revisao/:id/criar', '/leads-whatsapp/revisao/:id/descartar']);
  assert.match(painel, /config\.empreendimentos/);
});
