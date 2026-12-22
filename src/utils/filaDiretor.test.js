// `node --test src/utils/filaDiretor.test.js` — diretor vê a Fila (menu e rota) só para ler: nenhuma ação de fila na tela.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..');
const layout = readFileSync(join(SRC, 'components/Layout.jsx'), 'utf8');
const app = readFileSync(join(SRC, 'App.jsx'), 'utf8');
const tela = readFileSync(join(SRC, 'pages/OperadorFila.jsx'), 'utf8');

const itensNav = new Function(`${layout.slice(layout.indexOf('function itensNav('), layout.indexOf('function NavItem('))}; return itensNav;`)();
const HIERARQUIA = ['corretor', 'operador', 'gerente', 'diretor', 'editor'];
const nav = (perfil) => itensNav({ modoSolo: false, usuario: { perfil }, tarefasAtrasadas: 0, temPerfil: (m) => HIERARQUIA.indexOf(perfil) >= HIERARQUIA.indexOf(m) });

test('"Fila" no menu do diretor e dos perfis de sempre; a rota aceita diretor', () => {
  for (const p of ['operador', 'corretor', 'gerente', 'diretor', 'editor']) assert.ok(nav(p).some((i) => i.to === '/operador' && i.label === 'Fila'), p);
  assert.match(app, /const PODE_FILA = \[[^\]]*'diretor'[^\]]*\]/);
});

test('tela da Fila: toda ação (incluir, mover, remover) só aparece para o editor; diretor só vê o selo da taxa', () => {
  assert.match(tela, /const ehEditor = usuario\?\.perfil === 'editor';/);
  for (const rota of ['/sorteio/incluir', '/sorteio/mover', '/sorteio/remover']) assert.ok(tela.includes(rota));
  // cada botão de ação fica dentro de um bloco {ehEditor && (...)}
  const botoes = [...tela.matchAll(/onClick=\{\(\) => (incluir|mover|remover)\(/g)];
  assert.equal(botoes.length, 4);
  for (const b of botoes) {
    const antes = tela.slice(0, b.index);
    assert.ok(antes.lastIndexOf('{ehEditor && (') > antes.lastIndexOf('{veTaxa &&'), `botão ${b[1]} fora do bloco do editor`);
  }
  assert.match(tela, /const veTaxa = ehEditor \|\| usuario\?\.perfil === 'diretor';/);
  // pausa no recebimento só na linha do próprio corretor (diretor nunca está na fila)
  assert.match(tela, /c\.corretorId === usuario\?\.id && <div className="mt-1\.5"><PausaRecebimento \/><\/div>/);
});
