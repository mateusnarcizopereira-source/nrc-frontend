import { useCallback, useEffect, useState } from 'react';
import api from '../services/api';
import { conectarSocket } from '../services/socket';

// Corretor: recados não lidos numa janela na frente de tudo, um por vez (do mais antigo ao mais novo).
// Busca os não lidos ao abrir o CRM (e ao reconectar o tempo real); recado novo chega pelo socket, sem nova leitura.
const dataHora = (iso) => (iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');

export default function RecadoJanela({ usuario }) {
  const [fila, setFila] = useState([]);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const ativo = usuario?.perfil === 'corretor';

  const juntar = (novos) => setFila((f) => {
    const vistos = new Set(f.map((r) => r.id));
    return [...f, ...novos.filter((r) => !vistos.has(r.id))].sort((a, b) => a.criadoEm.localeCompare(b.criadoEm));
  });

  const buscar = useCallback(async () => {
    try { const { data } = await api.get('/recados/pendentes'); setFila(data.recados || []); } catch { /* tenta de novo ao reconectar */ }
  }, []);

  useEffect(() => {
    if (!ativo) return undefined;
    buscar();
    const socket = conectarSocket(usuario.id);
    const onNovo = (r) => juntar([r]);
    const onApagado = ({ id }) => setFila((f) => f.filter((r) => r.id !== id));
    const onReconectar = () => buscar();
    socket?.on('recado_novo', onNovo);
    socket?.on('recado_apagado', onApagado);
    socket?.io?.on('reconnect', onReconectar);
    return () => { socket?.off('recado_novo', onNovo); socket?.off('recado_apagado', onApagado); socket?.io?.off('reconnect', onReconectar); };
  }, [ativo, usuario?.id, buscar]);

  if (!ativo || !fila.length) return null;
  const atual = fila[0];

  async function liEntendi() {
    setEnviando(true); setErro('');
    try {
      await api.post(`/recados/${atual.id}/lido`);
      setFila((f) => f.filter((r) => r.id !== atual.id));
    } catch (e) {
      if (e.response?.status === 404) setFila((f) => f.filter((r) => r.id !== atual.id)); // apagado pelo editor
      else setErro('Não foi possível confirmar. Tente de novo.');
    }
    setEnviando(false);
  }

  return (
    <div className="fixed inset-0 flex items-center justify-center p-4" style={{ zIndex: 9999, background: 'rgba(0,0,0,0.8)' }}
      role="dialog" aria-modal="true" aria-labelledby="recado-titulo" data-recado-janela>
      <div className="w-full max-w-md rounded-xl p-5 space-y-3 max-h-[90vh] overflow-y-auto"
        style={{ background: 'var(--surface-3)', border: '1px solid rgba(var(--ink-rgb), 0.08)' }}>
        <div className="flex items-center gap-2">
          <i className="ti ti-message-2-exclamation text-[20px]" style={{ color: 'var(--accent)' }} aria-hidden="true" />
          <h2 id="recado-titulo" className="font-bold text-base" style={{ color: 'var(--text)' }}>Recado</h2>
          {fila.length > 1 && <span className="text-xs ml-auto" style={{ color: 'var(--text-muted)' }}>1 de {fila.length}</span>}
        </div>
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>De {atual.autorNome} · {dataHora(atual.criadoEm)}</p>
        <p className="text-sm whitespace-pre-wrap break-words" style={{ color: 'var(--text)' }}>{atual.texto}</p>
        {erro && <p className="text-xs" style={{ color: 'var(--accent-hover)' }}>{erro}</p>}
        <button onClick={liEntendi} disabled={enviando} className="btn-primary w-full text-sm" style={{ minHeight: '40px' }} autoFocus>
          {enviando ? 'Confirmando…' : 'Li e entendi'}
        </button>
      </div>
    </div>
  );
}
