import { useState, useEffect } from 'react';
import api from '../services/api';

// GOD Painel › Regras: alerta de lead parado e tarefa "Primeiro contato" em lead novo.
// (Auto-esfriamento, alerta "aguardando primeiro contato" e reativação automática saíram em 12/2026 e estão desligados de vez
// no servidor; o log de automações também saiu.)

function Toggle({ ativo, onChange }) {
  return (
    <button type="button" onClick={() => onChange(!ativo)} aria-pressed={ativo}
      style={{
        width: '44px', height: '24px', borderRadius: '12px', border: 'none', padding: '3px',
        background: ativo ? 'var(--accent)' : 'var(--surface-4)', transition: 'background 0.2s', flexShrink: 0, cursor: 'pointer',
      }}>
      <span style={{
        display: 'block', width: '18px', height: '18px', borderRadius: '50%', background: 'var(--surface)',
        transform: ativo ? 'translateX(20px)' : 'translateX(0)', transition: 'transform 0.2s',
      }} />
    </button>
  );
}

function NumInput({ valor, onChange, sufixo }) {
  return (
    <span className="inline-flex items-center gap-2">
      <input type="number" min={1} value={valor}
        onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
        className="input" style={{ width: '80px' }} />
      <span className="text-xs" style={{ color: 'var(--text-tertiary)' }}>{sufixo}</span>
    </span>
  );
}

function LinhaToggle({ texto, ativo, onChange }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>{texto}</span>
      <Toggle ativo={ativo} onChange={onChange} />
    </div>
  );
}

export default function AutomacoesPainel() {
  const [cfg, setCfg] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => { api.get('/automacoes/config').then((r) => setCfg(r.data)).catch(() => setCfg({ erro: true })); }, []);

  const set = (regra, campo, valor) => setCfg((c) => ({ ...c, [regra]: { ...c[regra], [campo]: valor } }));

  async function salvar() {
    setSalvando(true); setMsg('');
    try {
      await api.put('/automacoes/config', { alertaParado: cfg.alertaParado, primeiroContato: cfg.primeiroContato });
      setMsg('Regras salvas.');
    } catch {
      setMsg('Erro ao salvar.');
    } finally { setSalvando(false); }
  }

  if (!cfg) return <div className="card"><p className="text-sm" style={{ color: 'var(--text-muted)' }}>Carregando…</p></div>;
  if (cfg.erro) return <div className="card"><p className="text-sm" style={{ color: 'var(--accent-hover)' }}>Não foi possível carregar as regras.</p></div>;

  return (
    <>
      <div className="card space-y-3" data-regra-lead-parado>
        <div>
          <h2 className="font-bold" style={{ color: 'var(--text)' }}>Alerta de lead parado</h2>
          <p className="text-sm mt-1" style={{ color: 'var(--text-tertiary)' }}>Lead já com primeiro contato e sem nenhuma interação há alguns dias.</p>
        </div>
        <NumInput valor={cfg.alertaParado.dias} onChange={(v) => set('alertaParado', 'dias', v)} sufixo="dias sem interação" />
        <div className="space-y-2">
          <LinhaToggle texto="Mostrar alerta na tela (selo + filtro)" ativo={cfg.alertaParado.mostrarAlerta} onChange={(v) => set('alertaParado', 'mostrarAlerta', v)} />
          <LinhaToggle texto="Enviar notificação (no CRM + push)" ativo={cfg.alertaParado.enviarNotificacao} onChange={(v) => set('alertaParado', 'enviarNotificacao', v)} />
        </div>
      </div>

      <div className="card space-y-3" data-regra-primeiro-contato>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-bold" style={{ color: 'var(--text)' }}>Tarefa "Primeiro contato"</h2>
            <p className="text-sm mt-1" style={{ color: 'var(--text-tertiary)' }}>Cria a tarefa de primeiro contato quando o corretor recebe um lead novo.</p>
          </div>
          <Toggle ativo={cfg.primeiroContato.ativo} onChange={(v) => set('primeiroContato', 'ativo', v)} />
        </div>
        {cfg.primeiroContato.ativo && <NumInput valor={cfg.primeiroContato.minutos} onChange={(v) => set('primeiroContato', 'minutos', v)} sufixo="minutos após receber" />}
      </div>

      <div className="lg:col-span-2 flex items-center gap-3">
        <button onClick={salvar} disabled={salvando} className="btn-primary" data-salvar-regras>
          {salvando ? 'Salvando...' : 'Salvar regras'}
        </button>
        {msg && <span className="text-sm" style={{ color: msg.startsWith('Erro') ? 'var(--accent-hover)' : 'var(--success)' }}>{msg}</span>}
      </div>
    </>
  );
}
