import { useEffect, useState } from 'react';
import api from '../services/api';

// Card "Leads perdidos" (só editor): lead que estava com o corretor e foi repassado a outro por falta de atendimento no prazo.
// Período = data de entrada do lead (padrão: mês atual). Casos corrigidos à mão (lead devolvido a quem já o tinha perdido)
// não contam como perda.
const hojeBrasilia = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
function mesAtual() {
  const [a, m] = hojeBrasilia().split('-');
  const fim = new Date(Date.UTC(+a, +m, 0)).getUTCDate();
  return { de: `${a}-${m}-01`, ate: `${a}-${m}-${String(fim).padStart(2, '0')}` };
}
const dataHora = (iso) => (iso ? new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '');

export default function RelatorioPerdidos() {
  const [filtro, setFiltro] = useState(() => ({ ...mesAtual(), empreendimentoId: '' }));
  const [emps, setEmps] = useState([]);
  const [dados, setDados] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [aberto, setAberto] = useState(null);

  useEffect(() => { api.get('/empreendimentos').then((r) => setEmps(r.data || [])).catch(() => {}); }, []);
  useEffect(() => {
    let vivo = true;
    setCarregando(true); setErro('');
    const params = { de: filtro.de, ate: filtro.ate, ...(filtro.empreendimentoId ? { empreendimentoId: filtro.empreendimentoId } : {}) };
    api.get('/relatorios/perdidos', { params })
      .then((r) => { if (vivo) setDados(r.data); })
      .catch(() => { if (vivo) setErro('Não foi possível carregar os leads perdidos.'); })
      .finally(() => { if (vivo) setCarregando(false); });
    return () => { vivo = false; };
  }, [filtro]);

  const muda = (k) => (e) => { setAberto(null); setFiltro((f) => ({ ...f, [k]: e.target.value })); };

  return (
    <div className="card" data-relatorio-perdidos>
      <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
        <div>
          <h2 className="font-bold" style={{ color: 'var(--text)' }}>Leads perdidos</h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Repassados por falta de atendimento no prazo. Período pela data de entrada do lead; casos corrigidos à mão não contam.
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <label className="text-xs" style={{ color: 'var(--text-muted)' }}>De
            <input type="date" className="input block mt-0.5" value={filtro.de} onChange={muda('de')} />
          </label>
          <label className="text-xs" style={{ color: 'var(--text-muted)' }}>Até
            <input type="date" className="input block mt-0.5" value={filtro.ate} onChange={muda('ate')} />
          </label>
          <label className="text-xs" style={{ color: 'var(--text-muted)' }}>Empreendimento
            <select className="input block mt-0.5" value={filtro.empreendimentoId} onChange={muda('empreendimentoId')}>
              <option value="">Todos</option>
              {emps.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
            </select>
          </label>
        </div>
      </div>

      {erro && <p className="text-sm" style={{ color: 'var(--erro, var(--accent-hover))' }}><i className="ti ti-alert-circle mr-1" aria-hidden="true" />Erro: {erro}</p>}
      {!erro && carregando && !dados && <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Carregando…</p>}
      {!erro && dados && (
        <div className="overflow-x-auto" style={{ opacity: carregando ? 0.6 : 1 }}>
          <p className="text-xs mb-2" style={{ color: 'var(--text-muted)' }}>
            {dados.totalLeads} leads no período · {dados.totalPerdidos} perdidos
            {dados.descontados > 0 && ` · ${dados.descontados} repasse${dados.descontados > 1 ? 's' : ''} descontado${dados.descontados > 1 ? 's' : ''} (corrigido à mão)`}
          </p>
          {dados.corretores.length === 0 ? (
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Nenhum lead no período.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left" style={{ borderBottom: '1px solid rgba(var(--ink-rgb), 0.06)' }}>
                  {['Corretor', 'Recebidos', 'Perdidos', '% de perda'].map((h, i) => (
                    <th key={h} className={`pb-2 text-xs uppercase tracking-wide ${i > 0 ? 'text-right' : ''}`} style={{ color: 'var(--text-muted)' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {dados.corretores.map((c) => (
                  <FragmentoCorretor key={c.corretorId} c={c} aberto={aberto === c.corretorId} alternar={() => setAberto(aberto === c.corretorId ? null : c.corretorId)} />
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}

function FragmentoCorretor({ c, aberto, alternar }) {
  return (
    <>
      <tr style={{ borderBottom: '1px solid rgba(var(--ink-rgb), 0.04)', cursor: c.perdidos ? 'pointer' : 'default' }} onClick={c.perdidos ? alternar : undefined}>
        <td className="py-2.5">
          <span className="font-medium inline-flex items-center gap-1" style={{ color: 'var(--text)' }}>
            {c.perdidos > 0 && <i className={`ti ti-chevron-${aberto ? 'down' : 'right'} text-[14px]`} style={{ color: 'var(--text-muted)' }} aria-hidden="true" />}
            {c.nome}
          </span>
        </td>
        <td className="py-2.5 text-right" style={{ color: 'var(--text-tertiary)' }}>{c.recebidos}</td>
        <td className="py-2.5 text-right font-semibold" style={{ color: c.perdidos ? 'var(--erro, var(--accent-hover))' : 'var(--text-tertiary)' }}>{c.perdidos}</td>
        <td className="py-2.5 text-right" style={{ color: 'var(--text-tertiary)' }}>{String(c.percentual).replace('.', ',')}%</td>
      </tr>
      {aberto && (
        <tr>
          <td colSpan={4} className="pb-3">
            <ul className="text-xs rounded" style={{ background: 'var(--surface-2)', border: '1px solid var(--border-color)' }}>
              {c.leads.map((l, i) => (
                <li key={`${l.leadId}-${i}`} className="px-3 py-1.5 flex flex-wrap gap-x-2" style={{ borderTop: i ? '1px solid var(--border-color)' : 'none', color: 'var(--text-secondary)' }}>
                  <a href={`/leads/${l.leadId}`} className="font-medium" style={{ color: 'var(--text)' }}>{l.nome || 'Lead'}</a>
                  <span>· {l.empreendimento || 'sem empreendimento'}</span>
                  <span>· {dataHora(l.data)}</span>
                  <span>· foi para {l.para}</span>
                </li>
              ))}
            </ul>
          </td>
        </tr>
      )}
    </>
  );
}
