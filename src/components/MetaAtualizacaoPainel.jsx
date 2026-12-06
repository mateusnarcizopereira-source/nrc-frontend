import { useEffect, useState } from 'react';
import api from '../services/api';

// GOD Painel: meta da taxa de atualização da carteira e bloqueio de entrada na fila (configuracoes/geral).
export default function MetaAtualizacaoPainel() {
  const [cfg, setCfg] = useState(null);
  const [meta, setMeta] = useState('');
  const [aviso, setAviso] = useState('');
  useEffect(() => {
    api.get('/config/geral').then((r) => { setCfg(r.data); setMeta(String(r.data.metaAtualizacao ?? 80)); }).catch(() => setCfg({ erro: true }));
  }, []);

  async function salvar(campos) {
    setAviso('');
    try {
      const r = await api.put('/config/geral', campos);
      const novo = { ...cfg, ...r.data };
      setCfg(novo); setMeta(String(novo.metaAtualizacao ?? meta));
      setAviso('Salvo.');
    } catch (e) { setAviso(`Erro: ${e.response?.data?.erro || 'não foi possível salvar.'}`); }
  }

  if (!cfg) return null;
  const bloqueio = cfg.bloqueioAtualizacaoAtivo === true;
  const metaNum = Number(meta);
  const metaValida = meta !== '' && Number.isFinite(metaNum) && metaNum >= 0 && metaNum <= 100;
  return (
    <div className="card space-y-3" data-painel-meta-atualizacao>
      <div>
        <h2 className="font-bold" style={{ color: 'var(--text)' }}>Atualização da carteira</h2>
        <p className="text-xs mt-0.5" style={{ color: 'var(--text-tertiary)' }}>Lead atualizado: ação do corretor nos últimos 12 dias, ou chegou para ele há menos de 12 dias.</p>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-xs" style={{ color: 'var(--text-muted)' }}>Meta (%)
          <input type="number" min={0} max={100} className="input block mt-0.5 w-24" value={meta} onChange={(e) => setMeta(e.target.value)} />
        </label>
        <button className="btn-secondary text-sm" disabled={!metaValida || metaNum === cfg.metaAtualizacao} onClick={() => salvar({ metaAtualizacao: metaNum })}>Salvar meta</button>
        <label className="flex items-center gap-2 text-sm ml-auto" style={{ color: 'var(--text-secondary)' }}>
          <input type="checkbox" checked={bloqueio} onChange={(e) => salvar({ bloqueioAtualizacaoAtivo: e.target.checked })} data-bloqueio-atualizacao />
          Bloquear entrada na fila abaixo da meta
        </label>
      </div>
      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
        {bloqueio ? 'Ligado: corretor abaixo da meta não consegue entrar na fila (só na hora de entrar; quem já está não sai).' : 'Desligado: todos entram na fila normalmente.'}
      </p>
      {aviso && <p className="text-sm" style={{ color: aviso.startsWith('Erro') ? 'var(--erro, var(--accent-hover))' : 'var(--success)' }}>{aviso}</p>}
    </div>
  );
}
