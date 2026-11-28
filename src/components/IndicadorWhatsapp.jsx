import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { estadoDoInterruptor } from '../utils/primeiraMensagemTela';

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

// Interruptor "WhatsApp ON / OFF" (Dashboard, ao lado do selo da fila). ON: o CRM envia a primeira mensagem; OFF: não envia,
// sem desconectar o WhatsApp (os leads seguem a regra de sempre). A escolha fica na conta. Só para quem tem acesso.
export function InterruptorWhatsapp({ usuarioId }) {
  const liberado = useAcessoPrimeiraMensagem(usuarioId);
  const [info, setInfo] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => {
    if (!liberado) return undefined;
    let vivo = true;
    api.get('/meu-whatsapp').then((r) => { if (vivo) setInfo(r.data); }).catch(() => { if (vivo) setInfo({ erro: true }); });
    return () => { vivo = false; };
  }, [liberado]);
  if (!liberado || !info || info.erro) return null;

  const estado = estadoDoInterruptor(info);
  async function alternar() {
    setOcupado(true);
    try { const r = await api.put('/meu-whatsapp/envio', { ativo: !info.envioAtivo }); setInfo((i) => ({ ...i, envioAtivo: r.data.envioAtivo })); }
    catch { /* mantém o estado anterior */ }
    setOcupado(false);
  }
  const cor = { on: 'var(--success)', off: 'var(--text-tertiary)', reconectar: 'var(--erro, var(--accent-hover))' }[estado];
  const fundo = { on: 'rgba(var(--success-rgb), 0.12)', off: 'rgba(var(--ink-rgb), 0.05)', reconectar: 'rgba(var(--accent-rgb), 0.10)' }[estado];
  return (
    <span className="inline-flex items-center gap-2 px-2.5 rounded-full text-xs font-semibold whitespace-nowrap" data-interruptor-whatsapp={estado}
      style={{ height: '32px', background: fundo, color: cor, border: '1px solid currentColor' }}>
      <button type="button" role="switch" aria-checked={info.envioAtivo} onClick={alternar} disabled={ocupado}
        title={info.envioAtivo ? 'Desligar o envio automático (o WhatsApp continua conectado)' : 'Ligar o envio automático da primeira mensagem'}
        className="relative inline-flex items-center rounded-full flex-shrink-0" style={{ width: 30, height: 16, background: info.envioAtivo ? cor : 'rgba(var(--ink-rgb), 0.25)', opacity: ocupado ? 0.6 : 1 }}>
        <span className="absolute rounded-full" style={{ width: 12, height: 12, top: 2, left: info.envioAtivo ? 16 : 2, background: '#fff', transition: 'left 0.15s' }} />
      </button>
      <i className="ti ti-brand-whatsapp text-[14px]" aria-hidden="true" />
      {estado === 'reconectar' ? (
        <Link to="/meu-whatsapp" className="underline">Desconectado — reconectar</Link>
      ) : (
        <span>WhatsApp {estado === 'on' ? 'ON · conectado' : 'OFF'}</span>
      )}
    </span>
  );
}
