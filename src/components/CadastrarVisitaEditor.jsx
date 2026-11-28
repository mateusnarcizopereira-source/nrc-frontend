import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

// Painel de Visitas (só editor): escolher o lead de qualquer corretor (busca pelo nome, filtro por corretor) e abrir o
// cadastro de visita no detalhe dele. A visita fica no nome do corretor do lead; a linha do tempo registra o editor.
export default function CadastrarVisitaEditor() {
  const navigate = useNavigate();
  const [aberto, setAberto] = useState(false);
  const [leads, setLeads] = useState(null);
  const [busca, setBusca] = useState('');
  const [corretor, setCorretor] = useState('');

  async function abrir() {
    setAberto(true);
    if (!leads) { try { setLeads((await api.get('/leads')).data); } catch { setLeads([]); } }
  }

  const corretores = [...new Map((leads || []).filter((l) => l.corretorId).map((l) => [l.corretorId, l.corretorNome])).entries()]
    .sort((a, b) => String(a[1]).localeCompare(String(b[1]), 'pt-BR'));
  const termo = busca.trim().toLowerCase();
  const filtrados = (leads || []).filter((l) => l.corretorId && (!corretor || l.corretorId === corretor) && (!termo || String(l.nome || '').toLowerCase().includes(termo))).slice(0, 30);

  if (!aberto) {
    return (
      <button onClick={abrir} className="text-xs px-3 py-1.5 rounded font-medium flex items-center gap-1.5"
        style={{ background: 'rgba(var(--purple-rgb), 0.10)', color: 'var(--purple)', border: '1px solid rgba(var(--purple-rgb), 0.25)' }}>
        <i className="ti ti-calendar-plus text-[14px]" aria-hidden="true" /> Cadastrar visita
      </button>
    );
  }
  return (
    <div className="card space-y-2" data-cadastrar-visita-editor>
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold" style={{ color: 'var(--text)' }}>Cadastrar visita em lead de qualquer corretor</p>
        <button onClick={() => setAberto(false)} className="text-xs" style={{ color: 'var(--text-tertiary)' }}>Fechar</button>
      </div>
      <div className="flex flex-wrap gap-2">
        <input className="input text-sm flex-1 min-w-[180px]" placeholder="Nome do lead…" value={busca} onChange={(e) => setBusca(e.target.value)} autoFocus />
        <select className="input text-sm" value={corretor} onChange={(e) => setCorretor(e.target.value)}>
          <option value="">Todos os corretores</option>
          {corretores.map(([cid, n]) => <option key={cid} value={cid}>{n}</option>)}
        </select>
      </div>
      {!leads ? <p className="text-xs" style={{ color: 'var(--text-tertiary)' }}>Carregando leads…</p> : (
        <div className="space-y-1 max-h-72 overflow-y-auto">
          {filtrados.length === 0 && <p className="text-xs" style={{ color: 'var(--text-tertiary)' }}>Nenhum lead encontrado.</p>}
          {filtrados.map((l) => (
            <button key={l.id} onClick={() => navigate(`/leads/${l.id}?agendarVisita=1`)} className="w-full text-left text-sm px-2 py-1.5 rounded flex justify-between gap-2"
              style={{ background: 'rgba(var(--ink-rgb), 0.03)', color: 'var(--text)' }}>
              <span className="truncate">{l.nome || 'Sem nome'}</span>
              <span className="text-xs flex-shrink-0" style={{ color: 'var(--text-tertiary)' }}>{l.corretorNome} · {l.empreendimento || '—'}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
