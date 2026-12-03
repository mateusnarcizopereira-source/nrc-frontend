import { useState } from 'react';
import { FAIXAS_DIAS, FILTRO_VAZIO, opcoesDeEmpreendimento, opcoesDeCorretor, contagemPorDias, aplicarFiltro, filtroAtivo } from '../utils/filtroLeads';

// Botão "Filtrar" + painel (aba Leads, lista e Kanban). Controlado por quem usa: recebe a lista carregada e o filtro atual e
// devolve o filtro novo por onChange (quem usa grava com gravarFiltro). verCorretor: só editor e gerente.
export default function FiltroLeadsPainel({ leads = [], filtro = FILTRO_VAZIO, onChange, verCorretor = false }) {
  const [aberto, setAberto] = useState(false);
  const emps = opcoesDeEmpreendimento(leads);
  const corretores = verCorretor ? opcoesDeCorretor(leads) : [];
  const contagem = contagemPorDias(leads, filtro);
  const resultado = aplicarFiltro(leads, filtro).length;
  const ativo = filtroAtivo(filtro);
  const alternar = (lista, v) => (lista.includes(v) ? lista.filter((x) => x !== v) : [...lista, v]);

  const chip = (sel) => (sel
    ? { background: 'var(--accent)', color: '#fff', border: '1px solid var(--accent)' }
    : { background: 'transparent', color: 'var(--text-secondary)', border: '1px solid rgba(var(--ink-rgb), 0.15)' });

  return (
    <div className="relative" data-filtro-leads>
      <div className="flex items-center gap-2">
        <button onClick={() => setAberto((v) => !v)} className="text-xs px-3 py-1.5 rounded font-medium flex items-center gap-1.5"
          style={ativo ? { background: 'var(--accent)', color: '#fff' } : { background: 'rgba(var(--ink-rgb), 0.06)', color: 'var(--text)', border: '1px solid rgba(var(--ink-rgb), 0.08)' }}>
          <i className="ti ti-filter text-[14px]" aria-hidden="true" /> Filtrar
          {ativo && <span className="ml-1 text-[10px] font-bold px-1.5 rounded-full" style={{ background: '#fff', color: 'var(--accent)' }} data-filtro-ativo>{resultado}</span>}
        </button>
        {ativo && <button onClick={() => onChange(FILTRO_VAZIO)} className="text-xs underline" style={{ color: 'var(--text-tertiary)' }}>Limpar filtros</button>}
      </div>

      {aberto && (
        <div className="absolute right-0 mt-2 z-40 card w-[min(92vw,380px)] space-y-3" style={{ boxShadow: '0 8px 24px rgba(var(--ink-rgb), 0.15)' }}>
          <div>
            <p className="text-xs font-semibold mb-1.5" style={{ color: 'var(--text)' }}>Dias sem atualização</p>
            <div className="flex flex-wrap gap-1.5">
              {FAIXAS_DIAS.map((d) => (
                <button key={d} onClick={() => onChange({ ...filtro, diasMin: filtro.diasMin === d ? null : d })} className="text-xs px-2.5 py-1 rounded-full" style={chip(filtro.diasMin === d)} data-dias={d}>
                  {d}+ <span className="opacity-75">({contagem[d]})</span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold mb-1.5" style={{ color: 'var(--text)' }}>Empreendimento</p>
            <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
              {emps.map((e) => (
                <button key={e.chave} onClick={() => onChange({ ...filtro, empreendimentos: alternar(filtro.empreendimentos, e.chave) })} className="text-xs px-2.5 py-1 rounded-full" style={chip(filtro.empreendimentos.includes(e.chave))}>
                  {e.nome} <span className="opacity-75">({e.total})</span>
                </button>
              ))}
            </div>
          </div>
          {verCorretor && (
            <div>
              <p className="text-xs font-semibold mb-1.5" style={{ color: 'var(--text)' }}>Corretor</p>
              <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
                {corretores.map((c) => (
                  <button key={c.id} onClick={() => onChange({ ...filtro, corretores: alternar(filtro.corretores, c.id) })} className="text-xs px-2.5 py-1 rounded-full" style={chip(filtro.corretores.includes(c.id))}>{c.nome}</button>
                ))}
              </div>
            </div>
          )}
          <div className="flex items-center justify-between pt-1">
            <span className="text-xs" style={{ color: 'var(--text-tertiary)' }}>{resultado} lead{resultado === 1 ? '' : 's'} no resultado</span>
            <button onClick={() => setAberto(false)} className="text-xs font-medium" style={{ color: 'var(--accent)' }}>Fechar</button>
          </div>
        </div>
      )}
    </div>
  );
}
