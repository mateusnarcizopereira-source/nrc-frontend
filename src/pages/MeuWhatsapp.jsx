import { useEffect, useRef, useState } from 'react';
import api from '../services/api';

// Conexão do WhatsApp do corretor (QR Code, como aparelho conectado). O texto de privacidade vem antes do botão.
export default function MeuWhatsapp() {
  const [info, setInfo] = useState(null);
  const [qr, setQr] = useState(null);
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [numero, setNumero] = useState('');
  const [msgNumero, setMsgNumero] = useState('');
  const timer = useRef(null);

  const carregar = () => api.get('/meu-whatsapp').then((r) => { setInfo(r.data); setErro(''); if (r.data.conectado) setQr(null); return r.data; })
    .catch((e) => { setErro(e.response?.data?.erro || 'Não foi possível consultar o WhatsApp.'); return null; });

  useEffect(() => { carregar().then((d) => { if (d?.numeroTeste) setNumero(d.numeroTeste); }); return () => clearInterval(timer.current); }, []);

  async function conectar() {
    setOcupado(true); setErro('');
    try {
      const r = await api.post('/meu-whatsapp/conectar');
      if (r.data.estado === 'open') { await carregar(); return; }
      setQr(r.data.qrBase64 || null);
      clearInterval(timer.current);
      // Enquanto o QR está na tela, confere a cada 3 s se já conectou (só o estado da conexão).
      timer.current = setInterval(async () => { const d = await carregar(); if (d?.conectado) clearInterval(timer.current); }, 3000);
    } catch (e) {
      setErro(e.response?.data?.erro || 'Não foi possível gerar o QR Code.');
    } finally { setOcupado(false); }
  }

  async function salvarNumero() {
    setMsgNumero('');
    try { const r = await api.put('/meu-whatsapp/numero-teste', { numero }); setNumero(r.data.numeroTeste); setMsgNumero('Número salvo.'); }
    catch (e) { setMsgNumero(`Erro: ${e.response?.data?.erro || 'não foi possível salvar.'}`); }
  }

  const conectado = info?.conectado;
  return (
    <div className="space-y-4 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--text)' }}>Meu WhatsApp</h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--text-tertiary)' }}>Conecte o seu WhatsApp para o CRM enviar a sua primeira mensagem aos leads novos.</p>
      </div>

      <div className="card space-y-2" data-privacidade>
        <h2 className="font-semibold flex items-center gap-2" style={{ color: 'var(--text)' }}><i className="ti ti-shield-lock" aria-hidden="true" /> Privacidade</h2>
        <ul className="text-sm space-y-1 list-disc pl-5" style={{ color: 'var(--text-secondary)' }}>
          <li>O CRM <strong>só envia</strong> a primeira mensagem que você configurou para cada empreendimento.</li>
          <li>O CRM <strong>nunca lê, recebe, guarda ou consulta</strong> as suas conversas: nada de mensagens, chats, contatos ou histórico.</li>
          <li>A única consulta é conferir se o número do lead tem WhatsApp, logo antes de enviar, e se a sua conexão está ativa.</li>
          <li>Nenhum gerente ou diretor tem acesso às suas conversas pelo CRM.</li>
          {info?.leituraAtiva && <li><strong>Acompanhamento ligado na sua conta:</strong> o CRM lê só a última mensagem trocada com os seus leads (um trecho curto e a hora), para atualizar a carteira e parar a sequência quando o cliente responder. Nada mais é guardado.</li>}
          <li>Você pode desconectar a qualquer momento em WhatsApp &gt; Aparelhos conectados, no seu celular.</li>
        </ul>
      </div>

      <div className="card space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <p className="text-sm font-semibold flex items-center gap-2" style={{ color: conectado ? 'var(--success)' : 'var(--text-secondary)' }} data-estado-whatsapp>
            <i className={`ti ${conectado ? 'ti-circle-check-filled' : 'ti-plug-connected-x'} text-[18px]`} aria-hidden="true" />
            {info ? (conectado ? 'WhatsApp conectado' : 'WhatsApp desconectado') : 'Consultando…'}
          </p>
          {!conectado && <button className="btn-primary" onClick={conectar} disabled={ocupado}>{ocupado ? 'Gerando…' : qr ? 'Gerar novo QR Code' : 'Conectar meu WhatsApp'}</button>}
        </div>
        {erro && <p className="text-sm" style={{ color: 'var(--erro, var(--accent-hover))' }}><i className="ti ti-alert-circle mr-1" aria-hidden="true" />Erro: {erro}</p>}
        {qr && !conectado && (
          <div className="flex flex-col items-center gap-2">
            <img src={qr} alt="QR Code para conectar o WhatsApp" className="w-64 h-64 rounded bg-white p-2" />
            <p className="text-xs text-center" style={{ color: 'var(--text-secondary)' }}>No celular: WhatsApp &gt; Configurações &gt; Aparelhos conectados &gt; Conectar um aparelho, e aponte para o código.</p>
          </div>
        )}
      </div>

      <div className="card space-y-2">
        <h2 className="font-semibold" style={{ color: 'var(--text)' }}>Número para receber o teste</h2>
        <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Usado só pelo botão "Enviar teste para mim", na aba Primeira mensagem.</p>
        <div className="flex gap-2 flex-wrap">
          <input className="input flex-1 min-w-[12rem]" value={numero} onChange={(e) => setNumero(e.target.value)} placeholder="(11) 90000-0000" inputMode="tel" />
          <button className="btn-secondary" onClick={salvarNumero}>Salvar</button>
        </div>
        {msgNumero && <p className="text-xs" style={{ color: msgNumero.startsWith('Erro') ? 'var(--erro, var(--accent-hover))' : 'var(--success)' }}>{msgNumero}</p>}
      </div>
    </div>
  );
}
