// Variáveis da primeira mensagem automática, para a PRÉ-VISUALIZAÇÃO. Mesma regra do backend
// (backend/src/services/primeiraMensagemVariaveis.js), testada com os mesmos casos (primeiraMensagem.casos.json, idêntico nos dois).
// {primeiro_nome}: primeira palavra do nome, só a inicial maiúscula. Nome que não serve (vazio, uma letra, número, emoji): a
// variável some junto com a vírgula ou o espaço em volta. {corretor} e {empreendimento}: o texto como está.

const LETRA = /\p{L}/u;
const PALAVRA_OK = /^[\p{L}][\p{L}'’-]*[\p{L}]$/u;

function capitalizarParte(p) {
  return p ? p.charAt(0).toLocaleUpperCase('pt-BR') + p.slice(1).toLocaleLowerCase('pt-BR') : p;
}

export function primeiroNome(nome) {
  const bruto = String(nome || '').normalize('NFC').trim();
  if (!bruto) return null;
  const crua = bruto.split(/\s+/)[0];
  if (/\d/.test(crua)) return null;
  const palavra = crua.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '');
  if (!palavra || !PALAVRA_OK.test(palavra)) return null;
  return palavra.split(/([-'’])/).map((p) => (LETRA.test(p) ? capitalizarParte(p) : p)).join('');
}

export function semPrimeiroNome(texto) {
  let s = texto.replace(/[ \t]*,?[ \t]*\{primeiro_nome\}/g, '');
  s = s.split('\n').map((linha) => {
    let l = linha.replace(/[ \t]+([,!?.;:])/g, '$1').replace(/,([,!?.;:])/g, '$1').replace(/[ \t]{2,}/g, ' ');
    if (/^[ \t]*,/.test(l)) {
      l = l.replace(/^[ \t]*,[ \t]*/, '');
      l = l.replace(/\p{L}/u, (c) => c.toLocaleUpperCase('pt-BR'));
    }
    return l.replace(/^[ \t]+$/, '');
  }).join('\n');
  return s;
}

// Variáveis do empreendimento (cadastro do empreendimento): {tipologia}, {condicao}, {localizacao}, {lazer}.
export const VARIAVEIS_EMPREENDIMENTO = ['tipologia', 'condicao', 'localizacao', 'lazer'];

export function aplicarVariaveis(texto, { nomeLead, corretor, empreendimento, extras = {} } = {}) {
  let s = String(texto || '');
  const nome = primeiroNome(nomeLead);
  s = nome ? s.replace(/\{primeiro_nome\}/g, nome) : semPrimeiroNome(s);
  s = s.replace(/\{corretor\}/g, String(corretor || '').trim()).replace(/\{empreendimento\}/g, String(empreendimento || '').trim());
  for (const k of VARIAVEIS_EMPREENDIMENTO) s = s.split(`{${k}}`).join(String((extras || {})[k] || '').trim());
  return s;
}

export const VARIAVEIS = ['{primeiro_nome}', '{corretor}', '{empreendimento}', ...VARIAVEIS_EMPREENDIMENTO.map((k) => `{${k}}`)];

// Uma mensagem da sequência: { tipo: 'texto'|'midia', texto?, midiaUrl?, mimetype?, nomeArquivo?, legenda? }.
export function tipoDaMidia(mimetype = '') {
  if (/^image\//.test(mimetype)) return 'imagem';
  if (/^video\//.test(mimetype)) return 'video';
  return 'documento';
}
