import { useEffect, useState } from 'react';
import api from '../services/api';

// "Reativar lead" (só editor): escolhe o corretor (padrão: o dono antes do descarte) e o motivo, obrigatório.
// O lead volta para Tentando contato, sem fila, sem a regra dos 20 minutos e sem a primeira mensagem automática.
const ERRO = 'var(--erro, var(--accent-hover))';

export default function ReativarLeadModal({ lead, onFechar, onReativado }) {
  const [corretores, setCorretores] = useState([]);
  const [corretorId, setCorretorId] = useState(lead.corretorId || '');
  const [motivo, setMotivo] = useState('');
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => { api.get('/corretores').then((r) => setCorretores((r.data || []).filter((c) => c.ativo !== false))).catch(() => {}); }, []);

  const origemValida = lead.corretorId && corretores.some((c) => c.id === lead.corretorId);
  const naOrigem = corretorId === lead.corretorId;

  async function confirmar() {
    if (!motivo.trim()) { setErro('Escreva o motivo da reativação.'); return; }
    if (!corretorId) { setErro('Escolha o corretor.'); return; }
    setOcupado(true); setErro('');
    try {
      await api.post(`/leads/${lead.id}/reativar`, { corretorId, motivo: motivo.trim() });
      onReativado(lead.id);
    } catch (e) {
      setErro(e.response?.data?.erro || 'Não foi possível reativar.');
    } finally { setOcupado(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.5)' }} onClick={onFechar}>
      <div className="card w-full max-w-md space-y-4" role="dialog" aria-modal="true" aria-labelledby="titulo-reativar" onClick={(e) => e.stopPropagation()} data-reativar-lead>
        <div>
          <h2 id="titulo-reativar" className="text-lg font-bold" style={{ color: 'var(--text)' }}>Reativar lead</h2>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>{lead.nome} · {lead.empreendimento || 'sem empreendimento'}</p>
          <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>Volta para Tentando contato, sem fila e sem a regra dos 20 minutos.</p>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>Corretor</p>
          {origemValida && (
            <button type="button" onClick={() => setCorretorId(lead.corretorId)} aria-pressed={naOrigem}
              className="w-full text-left rounded px-3 py-2 text-sm flex items-center gap-2"
              style={{ border: naOrigem ? '2px solid var(--accent)' : '1px solid var(--border-color)', background: naOrigem ? 'rgba(var(--accent-rgb), 0.06)' : 'var(--surface)', color: 'var(--text)' }}>
              <i className={`ti ${naOrigem ? 'ti-circle-check-filled' : 'ti-arrow-back-up'} text-[16px]`} style={{ color: naOrigem ? 'var(--accent)' : 'var(--text-muted)' }} aria-hidden="true" />
              Devolver ao corretor de origem ({lead.corretorNome})
            </button>
          )}
          <select className="input w-full" value={corretorId} onChange={(e) => setCorretorId(e.target.value)} aria-label="Outro corretor">
            {!corretorId && <option value="">Escolha o corretor…</option>}
            {corretores.map((c) => <option key={c.id} value={c.id}>{c.nome}{c.id === lead.corretorId ? ' (de origem)' : ''}</option>)}
          </select>
        </div>

        <label className="block space-y-1">
          <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>Motivo da reativação *</span>
          <textarea className="input w-full" rows={3} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ex.: cliente ligou de novo interessado" />
        </label>

        {erro && <p className="text-sm" style={{ color: ERRO }}><i className="ti ti-alert-circle mr-1" aria-hidden="true" />Erro: {erro}</p>}
        <div className="flex justify-end gap-2">
          <button className="btn-secondary" onClick={onFechar}>Cancelar</button>
          <button className="btn-primary" onClick={confirmar} disabled={ocupado || !motivo.trim() || !corretorId}>{ocupado ? 'Reativando…' : 'Reativar lead'}</button>
        </div>
      </div>
    </div>
  );
}
