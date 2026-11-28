import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

// GOD Painel: primeira mensagem automática — chave, corretores com WhatsApp, envios e falhas do dia, e o lead de teste.
const ROTULO = { enviada: 'Enviada', telefone_invalido: 'Telefone inválido', falha: 'Não saiu' };
const hora = (iso) => (iso ? new Date(iso).toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' }) : '');

export default function PrimeiraMensagemPainel() {
  const [d, setD] = useState(null);
  const [aviso, setAviso] = useState('');
  const carregar = () => api.get('/god/primeira-mensagem').then((r) => setD(r.data)).catch(() => setD({ erro: true }));
  useEffect(() => { carregar(); }, []);

  async function leadTeste(cenario) {
    setAviso('Criando lead de teste…');
    try {
      const r = await api.post('/god/primeira-mensagem/lead-teste', { cenario });
      setAviso(`Lead de teste criado (${cenario === 'normal' ? 'seu número' : 'telefone inválido'}). Envio: ${r.data.envio}.`);
      setTimeout(carregar, 8000);
    } catch (e) { setAviso(`Erro: ${e.response?.data?.erro || 'não foi possível criar.'}`); }
  }

  return (
    <div className="card space-y-3" data-painel-primeira-mensagem>
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h2 className="font-bold" style={{ color: 'var(--text)' }}>Primeira mensagem automática</h2>
        <button className="text-xs" onClick={carregar} style={{ color: 'var(--text-muted)' }}><i className="ti ti-refresh" aria-hidden="true" /> Atualizar</button>
      </div>
      {!d ? <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Carregando…</p> : d.erro ? <p className="text-sm" style={{ color: 'var(--erro, var(--accent-hover))' }}>Erro ao carregar.</p> : (
        <>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            Envio para leads reais: <strong>{d.chave.ativo ? `LIGADO (${d.chave.corretoresLiberados} corretor(es))` : 'DESLIGADO'}</strong> · números de teste: {d.chave.numerosPermitidos}
          </p>
          <div className="grid grid-cols-3 gap-2 text-center">
            {[['Enviadas hoje', d.hoje.enviadas, 'var(--success)'], ['Telefone inválido', d.hoje.telefoneInvalido, 'var(--text-secondary)'], ['Não saíram', d.hoje.falhas, 'var(--erro, var(--accent-hover))']].map(([r, v, c]) => (
              <div key={r} className="rounded p-2" style={{ background: 'var(--surface-2)', border: '1px solid var(--border-color)' }}>
                <p className="text-xl font-bold" style={{ color: c }}>{v}</p><p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{r}</p>
              </div>
            ))}
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide mb-1" style={{ color: 'var(--text-muted)' }}>Corretores com WhatsApp</p>
            {d.corretores.length ? d.corretores.map((c) => (
              <p key={c.id} className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                <i className={`ti ${c.conectado ? 'ti-circle-check-filled' : 'ti-plug-connected-x'} mr-1`} style={{ color: c.conectado ? 'var(--success)' : 'var(--erro, var(--accent-hover))' }} aria-hidden="true" />
                {c.nome}: {c.conectado ? 'conectado' : 'desconectado'}
              </p>
            )) : <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Ninguém conectou ainda.</p>}
          </div>
          {d.ultimos.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide mb-1" style={{ color: 'var(--text-muted)' }}>Hoje</p>
              {d.ultimos.map((e, i) => (
                <p key={i} className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {hora(e.em)} · {e.corretorNome} · {ROTULO[e.resultado] || e.resultado}{e.motivo ? ` (${e.motivo})` : ''} · {e.enviadas}/{e.quantidade}{e.teste ? ' · teste' : ''}
                  {e.leadId && <Link to={`/leads/${e.leadId}`} className="ml-1 underline">ver lead</Link>}
                </p>
              ))}
            </div>
          )}
          <div className="flex flex-wrap gap-2 pt-1">
            <button className="btn-secondary text-sm" onClick={() => leadTeste('normal')}>Criar lead de teste (meu número)</button>
            <button className="btn-secondary text-sm" onClick={() => leadTeste('telefone_invalido')}>Lead de teste com telefone inválido</button>
          </div>
          {aviso && <p className="text-sm" style={{ color: aviso.startsWith('Erro') ? 'var(--erro, var(--accent-hover))' : 'var(--text-secondary)' }}>{aviso}</p>}
        </>
      )}
    </div>
  );
}
