import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

// GOD Painel: primeira mensagem automática, em 3 cards.
//   - Hoje: WhatsApp de cada corretor (desconectado em vermelho, no topo) e status/log da 1ª mensagem de hoje (mesma consulta).
//   - Comunicação: botões de lead de teste.
const ROTULO = { enviada: 'Enviada', telefone_invalido: 'Telefone inválido', falha: 'Não saiu' };
const hora = (iso) => (iso ? new Date(iso).toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' }) : '');
const VERMELHO = 'var(--erro, var(--accent-hover))';

// Uma consulta para os dois cards da aba Hoje.
export function useStatusPrimeiraMensagem() {
  const [d, setD] = useState(null);
  const carregar = useCallback(() => api.get('/god/primeira-mensagem').then((r) => setD(r.data)).catch(() => setD({ erro: true })), []);
  useEffect(() => { carregar(); }, [carregar]);
  return { d, carregar };
}

export function textoChave(chave) {
  if (!chave?.ativo) return 'Desligada';
  if (chave.todosCorretores) return 'Ligada para todos os corretores';
  return chave.corretoresLiberados === 1 ? 'Ligada para 1 corretor' : `Ligada para ${chave.corretoresLiberados} corretores`;
}

function Estado({ d }) {
  if (!d) return <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Carregando…</p>;
  if (d.erro) return <p className="text-sm" style={{ color: VERMELHO }}>Erro ao carregar.</p>;
  return null;
}

function Atualizar({ onClick }) {
  return <button className="text-xs" onClick={onClick} style={{ color: 'var(--text-muted)' }}><i className="ti ti-refresh" aria-hidden="true" /> Atualizar</button>;
}

export function WhatsappCorretores({ d, carregar }) {
  const lista = d && !d.erro ? [...d.corretores].sort((a, b) => Number(a.conectado) - Number(b.conectado) || a.nome.localeCompare(b.nome, 'pt-BR')) : [];
  const fora = lista.filter((c) => !c.conectado).length;
  return (
    <div className="card space-y-3" data-card-whatsapp-corretores>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-bold" style={{ color: 'var(--text)' }}>WhatsApp dos corretores</h2>
          <p className="text-sm mt-1" style={{ color: 'var(--text-tertiary)' }}>Desconectado não envia a 1ª mensagem automática.</p>
        </div>
        <Atualizar onClick={carregar} />
      </div>
      <Estado d={d} />
      {d && !d.erro && (lista.length ? (
        <div className="space-y-1">
          {fora > 0 && <p className="text-xs font-semibold" style={{ color: VERMELHO }}>{fora} desconectado{fora > 1 ? 's' : ''}</p>}
          {lista.map((c) => (
            <p key={c.id} className="text-sm" style={{ color: c.conectado ? 'var(--text-secondary)' : VERMELHO, fontWeight: c.conectado ? 400 : 600 }}>
              <i className={`ti ${c.conectado ? 'ti-circle-check-filled' : 'ti-plug-connected-x'} mr-1`} style={{ color: c.conectado ? 'var(--success)' : VERMELHO }} aria-hidden="true" />
              {c.nome}: {c.conectado ? 'conectado' : 'desconectado'}
            </p>
          ))}
        </div>
      ) : <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Ninguém conectou ainda.</p>)}
    </div>
  );
}

export function PrimeiraMensagemHoje({ d, carregar }) {
  return (
    <div className="card space-y-3" data-painel-primeira-mensagem>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-bold" style={{ color: 'var(--text)' }}>1ª mensagem de hoje</h2>
          <p className="text-sm mt-1" style={{ color: 'var(--text-tertiary)' }}>Envios automáticos do dia e o que não saiu.</p>
        </div>
        <Atualizar onClick={carregar} />
      </div>
      <Estado d={d} />
      {d && !d.erro && (
        <>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }} data-chave-primeira-mensagem>
            Envio para leads reais: <strong>{textoChave(d.chave)}</strong> · números de teste: {d.chave.numerosPermitidos}
          </p>
          <div className="grid grid-cols-3 gap-2 text-center">
            {[['Enviadas hoje', d.hoje.enviadas, 'var(--success)'], ['Telefone inválido', d.hoje.telefoneInvalido, 'var(--text-secondary)'], ['Não saíram', d.hoje.falhas, VERMELHO]].map(([r, v, c]) => (
              <div key={r} className="rounded p-2" style={{ background: 'var(--surface-2)', border: '1px solid var(--border-color)' }}>
                <p className="text-xl font-bold" style={{ color: c }}>{v}</p><p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{r}</p>
              </div>
            ))}
          </div>
          {d.ultimos.length > 0 ? (
            <div className="space-y-0.5 max-h-56 overflow-y-auto">
              {d.ultimos.map((e, i) => (
                <p key={i} className="text-xs" style={{ color: e.resultado === 'falha' ? VERMELHO : 'var(--text-secondary)' }}>
                  {hora(e.em)} · {e.corretorNome} · {ROTULO[e.resultado] || e.resultado}{e.motivo ? ` (${e.motivo})` : ''} · {e.enviadas}/{e.quantidade}{e.teste ? ' · teste' : ''}
                  {e.leadId && <Link to={`/leads/${e.leadId}`} className="ml-1 underline">ver lead</Link>}
                </p>
              ))}
            </div>
          ) : <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Nenhum envio hoje.</p>}
        </>
      )}
    </div>
  );
}

export function PrimeiraMensagemTeste() {
  const [aviso, setAviso] = useState('');
  async function leadTeste(cenario) {
    setAviso('Criando lead de teste…');
    try {
      const r = await api.post('/god/primeira-mensagem/lead-teste', { cenario });
      setAviso(`Lead de teste criado (${cenario === 'normal' ? 'seu número' : 'telefone inválido'}). Envio: ${r.data.envio}.`);
    } catch (e) { setAviso(`Erro: ${e.response?.data?.erro || 'não foi possível criar.'}`); }
  }
  return (
    <div className="card space-y-3" data-card-primeira-mensagem-teste>
      <div>
        <h2 className="font-bold" style={{ color: 'var(--text)' }}>Primeira mensagem — teste</h2>
        <p className="text-sm mt-1" style={{ color: 'var(--text-tertiary)' }}>Cria um lead de teste para conferir o envio automático (resultado na aba Hoje).</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button className="btn-secondary text-sm" onClick={() => leadTeste('normal')}>Criar lead de teste (meu número)</button>
        <button className="btn-secondary text-sm" onClick={() => leadTeste('telefone_invalido')}>Lead de teste com telefone inválido</button>
      </div>
      {aviso && <p className="text-sm" style={{ color: aviso.startsWith('Erro') ? VERMELHO : 'var(--text-secondary)' }}>{aviso}</p>}
    </div>
  );
}
