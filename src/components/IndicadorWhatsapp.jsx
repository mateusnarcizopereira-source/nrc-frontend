import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

// Acesso às telas da primeira mensagem (editor, corretor de teste e, com a chave ligada, corretores liberados). Uma consulta por
// sessão, sem chamada ao WhatsApp.
let acessoPromessa = null;
export function useAcessoPrimeiraMensagem(usuarioId) {
  const [liberado, setLiberado] = useState(false);
  useEffect(() => {
    if (!usuarioId) return undefined;
    let vivo = true;
    if (!acessoPromessa || acessoPromessa.usuarioId !== usuarioId) {
      acessoPromessa = api.get('/primeira-mensagem/acesso').then((r) => Boolean(r.data?.liberado)).catch(() => false);
      acessoPromessa.usuarioId = usuarioId;
    }
    acessoPromessa.then((v) => { if (vivo) setLiberado(v); });
    return () => { vivo = false; };
  }, [usuarioId]);
  return liberado;
}

// "WhatsApp conectado / desconectado", ao lado da Fila; clique abre a tela de conexão. Só para quem tem acesso.
export default function IndicadorWhatsapp({ usuarioId }) {
  const liberado = useAcessoPrimeiraMensagem(usuarioId);
  const [estado, setEstado] = useState(null);
  useEffect(() => {
    if (!liberado) return undefined;
    let vivo = true;
    api.get('/meu-whatsapp').then((r) => { if (vivo) setEstado(r.data?.conectado ? 'conectado' : 'desconectado'); }).catch(() => { if (vivo) setEstado('indisponivel'); });
    return () => { vivo = false; };
  }, [liberado]);
  if (!liberado || !estado) return null;
  const ok = estado === 'conectado';
  return (
    <Link to="/meu-whatsapp" data-indicador-whatsapp className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full"
      style={{ background: ok ? 'rgba(var(--success-rgb), 0.12)' : 'rgba(var(--accent-rgb), 0.10)', color: ok ? 'var(--success)' : 'var(--erro, var(--accent-hover))', border: '1px solid currentColor' }}>
      <i className={`ti ${ok ? 'ti-brand-whatsapp' : 'ti-plug-connected-x'} text-[14px]`} aria-hidden="true" />
      {ok ? 'WhatsApp conectado' : estado === 'indisponivel' ? 'WhatsApp indisponível' : 'WhatsApp desconectado'}
    </Link>
  );
}
