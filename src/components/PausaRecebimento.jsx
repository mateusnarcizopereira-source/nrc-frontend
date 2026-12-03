import { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';

// Botão "Entrar em pausa" (só corretor; fica ao lado do selo da fila no Dashboard e na linha dele na Fila): em atendimento ou reunião, ele não recebe lead novo e não perde a vez.
// A pausa termina quando ele volta, ou sozinha em 60 minutos, ou no fim do dia. O estado vem da conta (pausaRecebimento).
const hhmm = (iso) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
export const emPausaAgora = (usuario, agora = Date.now()) => Boolean(usuario?.pausaRecebimento?.ate && Date.parse(usuario.pausaRecebimento.ate) > agora);
// Minutos que faltam (arredonda para cima: 30 s restantes ainda mostram 1 min).
export const minutosRestantes = (ate, agora = Date.now()) => Math.max(0, Math.ceil((Date.parse(ate) - agora) / 60000));

let conferiuNestaSessao = false;

export default function PausaRecebimento({ rotulo = 'Entrar em pausa' }) {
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

  // Contagem regressiva: a tela se atualiza a cada 15 s enquanto está em pausa (e a pausa vence sozinha).
  const pausado = emPausaAgora(usuario);
  useEffect(() => {
    if (!pausado) return undefined;
    const t = setInterval(() => setTique((x) => x + 1), 15000);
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
        className="inline-flex items-center gap-1.5 px-3 font-medium text-xs whitespace-nowrap"
        style={{ height: '32px', borderRadius: '999px', ...estilo, opacity: ocupado ? 0.6 : 1 }}>
        <i className={`ti ti-${pausado ? 'player-play' : 'player-pause'} text-[14px]`} aria-hidden="true" />
        {pausado ? `Pausado · ${minutosRestantes(usuario.pausaRecebimento.ate)} min · Voltar a receber` : rotulo}
      </button>
      {erro && <span className="text-[11px]" style={{ color: 'var(--accent-hover)' }}>{erro}</span>}
    </div>
  );
}
