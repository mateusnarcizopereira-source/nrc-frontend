import { useState } from 'react';
import api from '../services/api';

// GOD Painel (editor): enviar recado para corretores e ver quem já leu. Só carrega ao abrir.
const dataHora = (iso) => (iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—');

export default function RecadosPainel() {
  const [aberto, setAberto] = useState(false);
  const [dados, setDados] = useState(null);
  const [texto, setTexto] = useState('');
  const [marcados, setMarcados] = useState([]);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');

  async function carregar() {
    setErro('');
    try { setDados((await api.get('/recados')).data); setAberto(true); }
    catch (e) { setErro(e.response?.data?.erro || 'Não foi possível carregar.'); }
  }

  const corretores = dados?.corretores || [];
  const todos = corretores.length > 0 && marcados.length === corretores.length;
  const alternar = (id) => setMarcados((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]));

  async function enviar(e) {
    e.preventDefault();
    if (!texto.trim() || !marcados.length) return;
    setOcupado(true); setErro('');
    try {
      await api.post('/recados', { texto, destinatarios: marcados });
      setTexto(''); setMarcados([]);
      await carregar();
    } catch (e2) { setErro(e2.response?.data?.erro || 'Não foi possível enviar.'); }
    setOcupado(false);
  }

  async function apagar(r) {
    if (!window.confirm('Apagar este recado? Quem ainda não leu não vai mais vê-lo.')) return;
    try { await api.delete(`/recados/${r.id}`); await carregar(); }
    catch (e) { setErro(e.response?.data?.erro || 'Não foi possível apagar.'); }
  }

  return (
    <div className="card space-y-3" data-recados-painel>
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex-1">
          <h2 className="font-bold" style={{ color: 'var(--text)' }}>Recados</h2>
          <p className="text-sm mt-1" style={{ color: 'var(--text-tertiary)' }}>O corretor vê o recado numa janela ao abrir o CRM e só continua depois de clicar em "Li e entendi".</p>
        </div>
        {!aberto && (
          <button onClick={carregar} className="text-xs px-3 py-1.5 rounded font-medium" style={{ background: 'var(--accent)', color: '#fff' }}>Abrir</button>
        )}
      </div>
      {erro && <p className="text-xs" style={{ color: 'var(--accent-hover)' }}>{erro}</p>}

      {aberto && dados && (
        <>
          <form onSubmit={enviar} className="space-y-2">
            <textarea className="input min-h-[96px] resize-y text-sm" placeholder="Escreva o recado…" value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={4000} />
            <div className="rounded p-2 space-y-1" style={{ border: '1px solid rgba(var(--ink-rgb), 0.08)' }}>
              <label className="flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--text)' }}>
                <input type="checkbox" checked={todos} onChange={() => setMarcados(todos ? [] : corretores.map((c) => c.id))} /> Marcar todos
              </label>
              <div className="grid grid-cols-2 gap-1">
                {corretores.map((c) => (
                  <label key={c.id} className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
                    <input type="checkbox" checked={marcados.includes(c.id)} onChange={() => alternar(c.id)} /> {c.nome}
                  </label>
                ))}
              </div>
            </div>
            <button type="submit" disabled={ocupado || !texto.trim() || !marcados.length} className="btn-primary w-full text-sm" style={{ minHeight: '36px' }}>
              {ocupado ? 'Enviando…' : `Enviar${marcados.length ? ` para ${marcados.length}` : ''}`}
            </button>
          </form>

          <div className="space-y-2">
            {dados.recados.length === 0 && <p className="text-xs" style={{ color: 'var(--text-tertiary)' }}>Nenhum recado enviado.</p>}
            {dados.recados.map((r) => {
              const leram = r.destinatarios.filter((d) => d.lidoEm).length;
              return (
                <div key={r.id} className="rounded p-2 space-y-1" style={{ border: '1px solid rgba(var(--ink-rgb), 0.08)' }}>
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{dataHora(r.criadoEm)} · {r.autorNome} · {leram}/{r.destinatarios.length} leram</p>
                    <button onClick={() => apagar(r)} className="text-xs" style={{ color: 'var(--accent-hover)' }} title="Apagar recado">
                      <i className="ti ti-trash" aria-hidden="true" /> Apagar
                    </button>
                  </div>
                  <p className="text-sm whitespace-pre-wrap break-words" style={{ color: 'var(--text)' }}>{r.texto}</p>
                  <div className="flex flex-wrap gap-x-3 gap-y-0.5">
                    {r.destinatarios.map((d) => (
                      <span key={d.id} className="text-xs" style={{ color: d.lidoEm ? 'var(--green, #2e7d32)' : 'var(--text-tertiary)' }}>
                        {d.nome}: {d.lidoEm ? `Leu ${dataHora(d.lidoEm)}` : 'Não leu'}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
