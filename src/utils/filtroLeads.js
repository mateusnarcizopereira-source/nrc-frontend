// Regras puras do filtro da aba Leads (lista e Kanban). Roda sobre a lista que a tela JÁ carregou do servidor — que já vem com
// todas as restrições de visibilidade aplicadas (parceiro, diretor restrito, ocultos, exclusivos) —, então não lê nada novo.
// "Dias sem atualização" usa ultimaInteracaoEm (só ações manuais do corretor: a mesma base da taxa de atualização); sem ela,
// a data em que o lead chegou ao corretor (atribuidoEm) e, por último, a de criação.
export const FAIXAS_DIAS = [5, 7, 15, 30];
export const FILTRO_VAZIO = { empreendimentos: [], diasMin: null, corretores: [] };
const DIA_MS = 86400000;
const SEM_EMPREENDIMENTO = '__sem__';

export function diasSemAtualizacao(lead, agoraMs = Date.now()) {
  const t = Date.parse(lead?.ultimaInteracaoEm || lead?.atribuidoEm || lead?.criadoEm || '');
  return Number.isFinite(t) ? Math.floor((agoraMs - t) / DIA_MS) : 0;
}

const chaveEmp = (l) => l.empreendimentoId || (String(l.empreendimento || '').trim() ? `nome:${String(l.empreendimento).trim()}` : SEM_EMPREENDIMENTO);

// Opções de empreendimento a partir da própria lista (só o que a pessoa pode ver). [{ chave, nome, total }]
export function opcoesDeEmpreendimento(leads) {
  const m = new Map();
  for (const l of leads || []) {
    const k = chaveEmp(l);
    const o = m.get(k) || { chave: k, nome: k === SEM_EMPREENDIMENTO ? 'Sem empreendimento' : String(l.empreendimento || '').trim() || 'Sem empreendimento', total: 0 };
    o.total++; m.set(k, o);
  }
  return [...m.values()].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}

export function opcoesDeCorretor(leads) {
  const m = new Map();
  for (const l of leads || []) if (l.corretorId) m.set(l.corretorId, l.corretorNome || 'Sem nome');
  return [...m.entries()].map(([id, nome]) => ({ id, nome })).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}

// Aplica um pedaço do filtro (sem os dias), para as contagens dos botões de dias combinarem com o resto.
function semDias(leads, f) {
  return (leads || []).filter((l) => (!f.empreendimentos?.length || f.empreendimentos.includes(chaveEmp(l)))
    && (!f.corretores?.length || f.corretores.includes(l.corretorId)));
}

export function aplicarFiltro(leads, filtro = FILTRO_VAZIO, agoraMs = Date.now()) {
  const base = semDias(leads, filtro);
  return filtro.diasMin ? base.filter((l) => diasSemAtualizacao(l, agoraMs) >= filtro.diasMin) : base;
}

// { 5: n, 10: n, … } — quantos leads há em cada botão, já com os outros filtros aplicados.
export function contagemPorDias(leads, filtro = FILTRO_VAZIO, agoraMs = Date.now()) {
  const base = semDias(leads, filtro);
  const dias = base.map((l) => diasSemAtualizacao(l, agoraMs));
  return Object.fromEntries(FAIXAS_DIAS.map((d) => [d, dias.filter((x) => x >= d).length]));
}

export const filtroAtivo = (f) => Boolean(f && (f.empreendimentos?.length || f.diasMin || f.corretores?.length));

// Lembrado por pessoa, no próprio navegador. Navegador sem armazenamento (modo privado etc.): só não lembra.
export const chaveArmazenamento = (usuarioId) => `nrc_filtro_leads_${usuarioId || 'anon'}`;
export function lerFiltro(storage, usuarioId) {
  try {
    const f = JSON.parse(storage.getItem(chaveArmazenamento(usuarioId)) || 'null');
    if (!f || typeof f !== 'object') return FILTRO_VAZIO;
    return {
      empreendimentos: Array.isArray(f.empreendimentos) ? f.empreendimentos.filter((x) => typeof x === 'string') : [],
      diasMin: FAIXAS_DIAS.includes(f.diasMin) ? f.diasMin : null,
      corretores: Array.isArray(f.corretores) ? f.corretores.filter((x) => typeof x === 'string') : [],
    };
  } catch { return FILTRO_VAZIO; }
}
export function gravarFiltro(storage, usuarioId, filtro) {
  try {
    if (filtroAtivo(filtro)) storage.setItem(chaveArmazenamento(usuarioId), JSON.stringify(filtro));
    else storage.removeItem(chaveArmazenamento(usuarioId));
  } catch { /* sem armazenamento: só não lembra */ }
}
