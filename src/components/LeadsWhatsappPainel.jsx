import { useState } from 'react';
import api from '../services/api';

// GOD Painel (só editor): leads do grupo de WhatsApp. Saúde da leitura, o que o modo teste teria feito (sem dado de cliente)
// e a lista de revisão (blocos com rótulo mas incompletos), onde o editor cria o lead escolhendo o empreendimento ou descarta.
// Só carrega quando o editor clica: abrir a tela não lê nada.
const ESTADO = {
  criado: 'Lead criado', retorno: 'Cliente que já existia (retorno)', revisao: 'Foi para a revisão', erro: 'Erro',
  teste_criaria: 'Teste: criaria um lead', teste_retorno: 'Teste: seria retorno', pendente: 'Em processamento',
};
const fmt = (iso) => (iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—');

export default function LeadsWhatsappPainel() {
  const [painel, setPainel] = useState(null);
  const [revisao, setRevisao] = useState([]);
  const [emps, setEmps] = useState([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');
  const [escolha, setEscolha] = useState({});
  const [ocupado, setOcupado] = useState('');

  async function carregar() {
    setCarregando(true); setErro('');
    try {
      const [p, r, e] = await Promise.all([api.get('/leads-whatsapp/estado'), api.get('/leads-whatsapp/revisao'), api.get('/empreendimentos')]);
      setPainel(p.data); setRevisao(r.data);
      setEmps(e.data.filter((x) => (p.data.config.empreendimentos || []).includes(x.id)));
    } catch (e) { setErro(e.response?.data?.erro || 'Não foi possível carregar.'); }
    setCarregando(false);
  }

  async function criar(item) {
    if (!escolha[item.id]) { setErro('Escolha o empreendimento antes de criar o lead.'); return; }
    setOcupado(item.id); setErro('');
    try {
      const r = await api.post(`/leads-whatsapp/revisao/${item.id}/criar`, { empreendimentoId: escolha[item.id] });
      setRevisao((l) => l.filter((x) => x.id !== item.id));
      if (r.data?.leadId) window.open(`/leads/${r.data.leadId}`, '_blank');
    } catch (e) { setErro(e.response?.data?.erro || 'Não foi possível criar o lead.'); }
    setOcupado('');
  }

  async function descartar(item) {
    setOcupado(item.id); setErro('');
    try { await api.post(`/leads-whatsapp/revisao/${item.id}/descartar`); setRevisao((l) => l.filter((x) => x.id !== item.id)); }
    catch (e) { setErro(e.response?.data?.erro || 'Não foi possível descartar.'); }
    setOcupado('');
  }

  const cfg = painel?.config; const saude = painel?.saude || {};
  return (
    <div className="card space-y-3">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <h2 className="font-bold" style={{ color: 'var(--text)' }}>Leads do grupo de WhatsApp</h2>
          <p className="text-sm mt-1" style={{ color: 'var(--text-tertiary)' }}>
            O CRM só lê as mensagens do grupo configurado, a cada 2 minutos. Mensagem sem rótulo é ignorada; com rótulo e incompleta vem para a revisão abaixo.
          </p>
        </div>
        <button onClick={carregar} disabled={carregando} className="text-xs px-3 py-1.5 rounded font-medium"
          style={{ background: 'var(--accent)', color: '#fff', opacity: carregando ? 0.6 : 1 }}>
          {carregando ? 'Carregando…' : painel ? 'Atualizar' : 'Ver'}
        </button>
      </div>
      {erro && <p className="text-xs" style={{ color: 'var(--accent-hover)' }}>{erro}</p>}

      {painel && (
        <>
          <div className="text-xs space-y-0.5" style={{ color: 'var(--text-secondary)' }}>
            <p>
              <b>{cfg.ativo ? (cfg.modoTeste ? 'LIGADO EM MODO TESTE (não cria lead)' : 'LIGADO') : 'DESLIGADO'}</b>
              {' · '}origem: {cfg.origem}{' · '}grupo: {cfg.grupoJid ? 'identificado' : (cfg.grupoNome ? `procurando "${cfg.grupoNome}"` : 'não configurado')}
            </p>
            <p>Última leitura bem-sucedida: <b>{fmt(saude.ultimaLeituraOkEm)}</b>{saude.ultimoErro ? <> · último erro: <span style={{ color: 'var(--accent-hover)' }}>{saude.ultimoErro}</span> ({fmt(saude.ultimaTentativaEm)})</> : null}</p>
            <p>Últimos 3 dias: {Object.keys(painel.totais).length ? Object.entries(painel.totais).map(([k, n]) => `${ESTADO[k] || k}: ${n}`).join(' · ') : 'nenhuma mensagem com rótulo'}</p>
          </div>

          {painel.mensagens.length > 0 && (
            <div className="text-[11px] space-y-0.5" style={{ color: 'var(--text-muted)' }}>
              <p className="font-semibold">Mensagens com rótulo (mais recentes primeiro):</p>
              {painel.mensagens.slice(0, 20).map((m) => (
                <p key={m.id}>{fmt(m.recebidaEm)} · {(m.blocos || []).map((b) => `${ESTADO[b.estado] || b.estado}${b.empreendimentoId ? ` (${emps.find((e) => e.id === b.empreendimentoId)?.nome || 'empreendimento'})` : ''}`).join(', ')}</p>
              ))}
            </div>
          )}

          <div className="space-y-2">
            <p className="text-sm font-semibold" style={{ color: 'var(--text)' }}>Revisão ({revisao.length})</p>
            {revisao.length === 0 && <p className="text-xs" style={{ color: 'var(--text-tertiary)' }}>Nada para revisar.</p>}
            {revisao.map((item) => (
              <div key={item.id} className="rounded-lg px-3 py-2 space-y-2" style={{ background: 'rgba(var(--ink-rgb), 0.04)', border: '1px solid rgba(var(--ink-rgb), 0.06)' }}>
                <p className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
                  {fmt(item.recebidaEm)} · <b style={{ color: 'var(--warning)' }}>{item.motivoTexto}</b>{item.modoTeste ? ' · recebido no modo teste' : ''}
                </p>
                <pre className="text-xs whitespace-pre-wrap" style={{ color: 'var(--text-secondary)', fontFamily: 'inherit' }}>{item.texto}</pre>
                <div className="flex flex-wrap items-center gap-2">
                  <select className="input text-xs py-1" value={escolha[item.id] || ''} onChange={(e) => setEscolha((s) => ({ ...s, [item.id]: e.target.value }))}>
                    <option value="">Empreendimento…</option>
                    {emps.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
                  </select>
                  <button onClick={() => criar(item)} disabled={ocupado === item.id} className="text-xs px-3 py-1.5 rounded font-medium" style={{ background: 'var(--accent)', color: '#fff', opacity: ocupado === item.id ? 0.6 : 1 }}>Criar lead</button>
                  <button onClick={() => descartar(item)} disabled={ocupado === item.id} className="text-xs px-3 py-1.5 rounded font-medium" style={{ border: '1px solid rgba(var(--ink-rgb), 0.15)', color: 'var(--text-secondary)' }}>Descartar</button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
