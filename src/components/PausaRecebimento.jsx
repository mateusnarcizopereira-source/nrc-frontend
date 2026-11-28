import { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';

// Botão "Pausar recebimento" (só corretor): em atendimento ou reunião, ele não recebe lead novo e não perde a vez.
// A pausa termina quando ele volta, ou sozinha em 60 minutos, ou no fim do dia. O estado vem da conta (pausaRecebimento).
const hhmm = (iso) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
export const emPausaAgora = (usuario, agora = Date.now()) => Boolean(usuario?.pausaRecebimento?.ate && Date.parse(usuario.pausaRecebimento.ate) > agora);

let conferiuNestaSessao = false;

export default function PausaRecebimento({ compacto = false }) {
  const { usuario, atualizarPausa } = useAuth();
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');
  const [, setTique] = useState(0);
  const ehCorretor = usuario?.perfil === 'corretor';

  // O login não traz a pausa: confere uma vez com o servidor.
  useEffect(() => {
    if (!ehCorretor || conferiuNestaSessao) return;
    conferiuNestaSessao = true;
    api.get('/auth/me').then((r) => atualizarPausa(r.data.pausaRecebimento || null)).catch(() => {});
  }, [ehCorretor]); // eslint-disable-line react-hooks/exhaustive-deps

  // A pausa vence sozinha: a tela se atualiza a cada 30 s enquanto está em pausa.
  const pausado = emPausaAgora(usuario);
  useEffect(() => {
    if (!pausado) return undefined;
    const t = setInterval(() => setTique((x) => x + 1), 30000);
    return () => clearInterval(t);
  }, [pausado]);

  if (!ehCorretor) return null;

  async function alternar() {
    setOcupado(true); setErro('');
    try {
      if (pausado) { await api.delete('/pausa-recebimento'); atualizarPausa(null); }
      else { const r = await api.post('/pausa-recebimento'); atualizarPausa(r.data.pausa); }
    } catch (e) { setErro(e.response?.data?.erro || 'Não foi possível. Tente de novo.'); }
    setOcupado(false);
  }

  const estilo = pausado
    ? { background: 'rgba(var(--warning-rgb, 245, 158, 11), 0.14)', color: 'var(--warning)', border: '1px solid rgba(var(--warning-rgb, 245, 158, 11), 0.45)' }
    : { background: 'rgba(var(--ink-rgb), 0.05)', color: 'var(--text)', border: '1px solid rgba(var(--ink-rgb), 0.12)' };
  return (
    <div className="flex items-center gap-2">
      <button onClick={alternar} disabled={ocupado} data-pausa-recebimento
        title={pausado ? `Em pausa até ${hhmm(usuario.pausaRecebimento.ate)}. Clique para voltar a receber.` : 'Não recebe lead novo e não perde a vez. Volta sozinha em 60 minutos.'}
        className={`rounded font-semibold flex items-center gap-1.5 ${compacto ? 'text-[11px] px-2 py-1' : 'text-xs px-3 py-1.5'}`}
        style={{ ...estilo, opacity: ocupado ? 0.6 : 1 }}>
        <i className={`ti ti-${pausado ? 'player-play' : 'player-pause'} text-[14px]`} aria-hidden="true" />
        {pausado ? (compacto ? 'Voltar a receber' : `Em pausa até ${hhmm(usuario.pausaRecebimento.ate)} · Voltar a receber`) : 'Pausar recebimento'}
      </button>
      {erro && <span className="text-[11px]" style={{ color: 'var(--accent-hover)' }}>{erro}</span>}
    </div>
  );
}
