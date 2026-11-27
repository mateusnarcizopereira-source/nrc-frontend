// `node --test src/utils/parceiro.test.js` — conta de parceiro externo (só a lista de leads e o detalhe, só leitura).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { ehParceiro, rotaDoParceiro } from './parceiro.js';

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..');
const ler = (f) => readFileSync(join(SRC, f), 'utf8').replace(/\r\n/g, '\n');

test('só a lista de leads e o detalhe do lead', () => {
  assert.equal(ehParceiro({ perfil: 'parceiro' }), true);
  assert.equal(ehParceiro({ perfil: 'diretor' }), false);
  for (const ok of ['/leads', '/leads/abc123']) assert.equal(rotaDoParceiro(ok), true, ok);
  for (const nao of ['/', '/tarefas', '/operador', '/agenda', '/god', '/relatorios', '/leads/abc/x', '/notificacoes', '/empreendimentos']) assert.equal(rotaDoParceiro(nao), false, nao);
});

test('o app manda a conta parceira para /leads em qualquer outra tela', () => {
  assert.match(ler('App.jsx'), /ehParceiro\(usuario\) && !rotaDoParceiro\(location\.pathname\)\) return <Navigate to="\/leads" replace \/>/);
});

test('menu só com Leads; sem sino, sem contador de tarefas, sem troca de foto', () => {
  const l = ler('components/Layout.jsx');
  const ini = l.indexOf('function itensNav('); const fim = l.indexOf('function NavItem(');
  const itensNav = new Function(`${l.slice(ini, fim)}; return itensNav;`)();
  assert.deepEqual(itensNav({ modoSolo: false, usuario: { perfil: 'parceiro' }, temPerfil: () => false, tarefasAtrasadas: 0 }).map((i) => i.to), ['/leads']);
  assert.equal((l.match(/!ehParceiro\(usuario\) && <SinoNotificacoes/g) || []).length, 2);
  assert.match(l, /ehParceiro\(usuario\)\) return;\n    api\.get\('\/tarefas\/contadores'\)/);
  assert.match(l, /\{!ehParceiro\(usuario\) && <button\n\s+onClick=\{\(\) => \{ fileRef\.current\?\.click\(\)/);
});

test('sem push, sem socket, sem sino para a conta parceira', () => {
  const a = ler('contexts/AuthContext.jsx');
  assert.match(a, /if \(usuario\?\.id && !ehParceiro\(usuario\)\) conectarSocket/);
  assert.match(a, /if \(!usuario\?\.id \|\| ehParceiro\(usuario\)\) return undefined; \/\/ parceiro: sem push/);
  assert.equal((ler('contexts/NotificacoesContext.jsx').match(/ehParceiro\(usuario\)\) return/g) || []).length, 2);
});

test('lista sem o quadro por estágio; detalhe com a observação em destaque e sem as listas das ações', () => {
  const ls = ler('pages/Leads.jsx');
  assert.match(ls, /ehParceiro\(usuario\) \? 'lista'/);
  assert.match(ls, /\{!ehParceiro\(usuario\) && <div className="flex rounded-lg overflow-hidden"/);
  const d = ler('pages/LeadDetalhe.jsx');
  assert.match(d, /\{ehParceiro\(usuario\) && \(\n\s+<div className="card" data-observacao-lead/);
  assert.match(d, /Observação do lead/);
  assert.match(d, /if \(!ehParceiro\(usuario\)\) \{[^}]*\/gerentes/);
});
