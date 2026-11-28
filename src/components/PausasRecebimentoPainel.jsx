import { useState } from 'react';
import api from '../services/api';

// GOD Painel (editor): pausas no recebimento do dia, por corretor (quantas e quanto tempo). Só carrega ao clicar.
const hhmm = (iso) => (iso ? new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '—');
const hojeBrasilia = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);

export default function PausasRecebimentoPainel() {
  const [dia, setDia] = useState(hojeBrasilia());
  const [dados, setDados] = useState(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');

  async function carregar() {
    setCarregando(true); setErro('');
    try { setDados((await api.get('/god/pausas', { params: { dia } })).data); }
    catch (e) { setErro(e.response?.data?.erro || 'Não foi possível carregar.'); }
    setCarregando(false);
  }

  return (
    <div className="card space-y-3">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex-1">
          <h2 className="font-bold" style={{ color: 'var(--text)' }}>Pausas no recebimento</h2>
          <p className="text-sm mt-1" style={{ color: 'var(--text-tertiary)' }}>Quantas pausas e quanto tempo cada corretor ficou sem receber leads no dia.</p>
        </div>
        <div className="flex items-center gap-2">
          <input type="date" className="input text-xs py-1" value={dia} onChange={(e) => setDia(e.target.value)} />
          <button onClick={carregar} disabled={carregando} className="text-xs px-3 py-1.5 rounded font-medium"
            style={{ background: 'var(--accent)', color: '#fff', opacity: carregando ? 0.6 : 1 }}>
            {carregando ? 'Carregando…' : 'Ver'}
          </button>
        </div>
      </div>
      {erro && <p className="text-xs" style={{ color: 'var(--accent-hover)' }}>{erro}</p>}
      {dados && (dados.corretores.length === 0
        ? <p className="text-xs" style={{ color: 'var(--text-tertiary)' }}>Nenhuma pausa neste dia.</p>
        : (
          <div className="space-y-2">
            {dados.corretores.map((c) => (
              <div key={c.usuarioId} className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                <p><b style={{ color: 'var(--text)' }}>{c.nome}</b>: {c.pausas} pausa{c.pausas === 1 ? '' : 's'}, {c.minutos} min{c.emPausaAgora ? ' · em pausa agora' : ''}</p>
                <p style={{ color: 'var(--text-muted)' }}>{c.registros.map((r) => `${hhmm(r.inicio)}–${r.fim ? hhmm(r.fim) : 'agora'} (${r.minutos} min, ${r.motivoTexto})`).join(' · ')}</p>
              </div>
            ))}
          </div>
        ))}
    </div>
  );
}
