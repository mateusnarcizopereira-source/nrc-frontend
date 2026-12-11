import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { conectarSocket } from '../services/socket';
import api from '../services/api';
import BadgeStatus from '../components/BadgeStatus';
import { GraficoFunil, GraficoOrigem } from '../components/DashboardCharts';
import { aplicarLeadNovo, aplicarLeadAtualizado } from '../utils/leadsTempoReal';
import { dentroDaJanelaCheckin, checkinAindaNaoAbriu } from '../utils/janelaFila';
import { contaComoVisita } from '../utils/estagios';
import PausaRecebimento from '../components/PausaRecebimento';
import { BlocoWhatsapp, useAcessoPrimeiraMensagem } from '../components/IndicadorWhatsapp';
import TaxaAtualizacao from '../components/TaxaAtualizacao';

function iniciais(nome) {
  return nome?.split(' ').slice(0, 2).map((n) => n[0]).join('').toUpperCase() || '?';
}

const CARDS_EQUIPE = [
  { label: 'Tentando Contato', key: 'tentando_contato', cor: 'var(--blue)' },
  { label: 'Meeting / Visita',  key: '_visita',          cor: 'var(--warning)' },
  { label: 'Proposta',          key: 'proposta',         cor: 'var(--accent-hover)' },
  { label: 'Vendas',            key: 'venda_finalizada', cor: 'var(--success)' },
];

function fmtHora(iso) {
  return iso ? new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';
}

// Botão de presença — fila fechada com janela: só dá pra bater ponto
// 09:00-09:59 Brasília, e bater ponto NÃO distribui lead na hora (só
// marca presença — a fila fecha e é sorteada às 10h, ver tela "Fila").
// Fora da janela, vira uma pílula informativa (não clicável) com mensagem
// clara — o backend sempre revalida de qualquer forma, isso aqui é só UX.
function BotaoPresenca({ presencaInfo, loading, onToggle, travado = null }) {
  const [hover, setHover] = useState(false);
  const presente = Boolean(presencaInfo);
  const podeClicar = dentroDaJanelaCheckin();
  const base = 'w-full inline-flex items-center justify-center gap-2 px-4 font-semibold text-sm rounded-lg';
  const alto = { minHeight: '44px' };
  const verde = { background: 'rgba(var(--success-rgb), 0.12)', color: 'var(--success)', border: '1px solid rgba(var(--success-rgb), 0.35)' };
  const cinza = { background: 'var(--surface-2)', color: 'var(--text-faint)', border: '1px solid var(--border-color)' };

  // Bloqueio por taxa de atualização (só na hora de entrar; quem já está na fila não sai): cinza com cadeado + aviso embaixo.
  if (!presente && podeClicar && travado) {
    return (
      <div className="space-y-1.5">
        <button type="button" disabled data-fila-travada className={base} style={{ ...alto, ...cinza, cursor: 'not-allowed' }}
          title="O editor ligou o bloqueio: abaixo da meta de atualização não dá para entrar na fila.">
          <i className="ti ti-lock text-[16px]" aria-hidden="true" /> Entrar na fila
        </button>
        <p className="text-xs" style={{ color: 'var(--erro, var(--accent-hover))' }}>
          Atualize sua carteira para entrar na fila — {travado.faltam === 1 ? 'falta 1 lead' : `faltam ${travado.faltam} leads`}
        </p>
      </div>
    );
  }

  if (!podeClicar) {
    const mensagem = presente
      ? `Na fila desde ${fmtHora(presencaInfo.horaCheckIn)}`
      : (checkinAindaNaoAbriu() ? 'Check-in abre às 09:00' : 'Check-in encerrado às 09:59');
    const titulo = presente
      ? 'A fila de hoje já fechou — fale com o administrador pra sair.'
      : (checkinAindaNaoAbriu() ? 'Check-in abre às 09:00.' : 'Check-in encerrado às 09:59. Fale com o administrador.');
    return (
      <span title={titulo} className={base} style={{ ...alto, ...(presente ? verde : cinza), cursor: 'default' }}>
        <i className={`ti ${presente ? 'ti-circle-check' : 'ti-lock'} text-[16px]`} aria-hidden="true" />
        {mensagem}
      </span>
    );
  }

  let texto;
  if (loading) texto = 'Atualizando...';
  else if (presente) texto = hover ? 'Sair da fila' : `Na fila desde ${fmtHora(presencaInfo.horaCheckIn)}`;
  else texto = 'Entrar na fila';
  const estilo = presente ? verde : { background: 'var(--accent)', color: '#fff', border: '1px solid var(--accent)' };

  return (
    <button onClick={onToggle} disabled={loading} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      className={base} style={{ ...alto, ...estilo, transition: 'background-color 0.15s, color 0.15s, border-color 0.15s' }}>
      <i className={`ti ${presente ? (hover ? 'ti-logout' : 'ti-circle-check') : 'ti-clock'} text-[16px]`} aria-hidden="true" />
      {texto}
    </button>
  );
}

export default function Dashboard() {
  const { usuario } = useAuth();

  const [leads, setLeads] = useState([]);
  // null = ausente; { horaCheckIn } = presente — guarda a hora real do
  // check-in pro rótulo "Na fila · desde HH:MM" (item 1 do ajuste).
  const [presencaInfo, setPresencaInfo] = useState(null);
  const [fila, setFila] = useState(null);
  const [checkInLoading, setCheckInLoading] = useState(false);
  const [presencaErro, setPresencaErro] = useState('');
  // Taxa de atualização da carteira (só corretor) e se o envio automático está liberado (interruptor ON/OFF).
  const [taxa, setTaxa] = useState(null);
  const envioLiberado = useAcessoPrimeiraMensagem(usuario?.id, 'envioLiberado');
  useEffect(() => {
    if (usuario?.perfil !== 'corretor') return;
    api.get('/taxa-atualizacao/minha').then((r) => setTaxa(r.data)).catch(() => {});
  }, [usuario?.perfil]);

  useEffect(() => {
    carregarDados();
    const socket = conectarSocket();
    socket.on('lead_novo',        (lead) => setLeads((prev) => aplicarLeadNovo(prev, lead, usuario)));
    socket.on('lead_atualizado',  (lead) => setLeads((prev) => aplicarLeadAtualizado(prev, lead, usuario)));
    socket.on('lead_atribuido',   (lead) => setLeads((prev) => aplicarLeadAtualizado(prev, lead, usuario)));
    socket.on('sorteio_realizado', () => carregarFila());
    return () => {
      socket.off('lead_novo');
      socket.off('lead_atualizado');
      socket.off('lead_atribuido');
      socket.off('sorteio_realizado');
    };
  }, [usuario?.id, usuario?.perfil]); // eslint-disable-line react-hooks/exhaustive-deps

  async function carregarDados() {
    const [leadsRes, filaRes] = await Promise.all([
      api.get('/leads').catch(() => ({ data: [] })),
      api.get('/sorteio/fila-do-dia').catch(() => ({ data: null })),
    ]);
    setLeads(leadsRes.data);
    setFila(filaRes.data?.ordem?.length || filaRes.data?.filas?.length ? filaRes.data : null);
  }

  // Bug corrigido: presença era só useState local (sempre false no F5,
  // mesmo com check-in persistido no Firestore). Lê o estado real ao montar,
  // guardando a hora real do check-in (não só um booleano).
  useEffect(() => {
    if (usuario?.perfil !== 'corretor') return;
    api.get('/sorteio/presencas')
      .then((r) => {
        const minha = r.data.find((p) => p.corretorId === usuario.id);
        setPresencaInfo(minha ? { horaCheckIn: minha.horaCheckIn } : null);
      })
      .catch(() => {});
  }, [usuario?.id, usuario?.perfil]);

  async function carregarFila() {
    const res = await api.get('/sorteio/fila-do-dia').catch(() => ({ data: null }));
    setFila(res.data?.ordem?.length || res.data?.filas?.length ? res.data : null);
  }

  async function togglePresenca() {
    setCheckInLoading(true);
    setPresencaErro('');
    try {
      if (presencaInfo) {
        await api.post('/sorteio/checkout');
        setPresencaInfo(null);
      } else {
        const res = await api.post('/sorteio/checkin');
        setPresencaInfo({ horaCheckIn: res.data.presenca?.horaCheckIn || new Date().toISOString() });
      }
    } catch (e) {
      // Botão já fica desabilitado fora da janela — isso só cobre o caso
      // raro de o relógio do navegador estar dessincronizado ou a janela
      // ter fechado bem no instante do clique.
      setPresencaErro(e.response?.data?.erro || 'Não foi possível atualizar sua presença.');
    } finally { setCheckInLoading(false); }
  }

  // ── Computações ───────────────────────────────────────────────
  const contagem = {
    tentando_contato: leads.filter((l) => l.status === 'tentando_contato').length,
    _visita:          leads.filter((l) => contaComoVisita(l.status)).length,
    proposta:         leads.filter((l) => l.status === 'proposta').length,
    venda_finalizada: leads.filter((l) => l.status === 'venda_finalizada').length,
  };

  const leadsRecentes    = [...leads].sort((a, b) => new Date(b.criadoEm) - new Date(a.criadoEm)).slice(0, 5);

  // ── Render ────────────────────────────────────────────────────
  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text)' }}>
            Olá, {usuario?.nome?.split(' ')[0]}
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-tertiary)' }}>Resumo de hoje</p>
        </div>
      </div>

      {/* Faixa do corretor: FILA · WHATSAPP · CARTEIRA (3 blocos iguais, alinhados com o grid abaixo; empilham no celular/tablet). */}
      {usuario?.perfil === 'corretor' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3" data-card-fila>
          <div className="card space-y-2.5" data-bloco-fila>
            <p className="metric-label">Fila</p>
            <BotaoPresenca presencaInfo={presencaInfo} loading={checkInLoading} onToggle={togglePresenca} travado={taxa?.bloqueio && taxa.abaixoDaMeta ? taxa : null} />
            <PausaRecebimento rotulo="Pausar" />
            {presencaErro && <p className="text-xs" style={{ color: 'var(--accent-hover)' }}>{presencaErro}</p>}
          </div>
          <div className="card space-y-2.5" data-bloco-whatsapp>
            <p className="metric-label">WhatsApp</p>
            <BlocoWhatsapp usuarioId={usuario?.id} envioLiberado={envioLiberado} />
          </div>
          <div className="card" data-bloco-carteira>
            <TaxaAtualizacao taxa={taxa} grande />
          </div>
        </div>
      )}

      {/* Métricas */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {CARDS_EQUIPE.map((c) => (
          <div key={c.key} className="card">
            <p className="metric-label">{c.label}</p>
            <p className="metric-number mt-1" style={{ color: c.cor }}>{contagem[c.key] ?? 0}</p>
          </div>
        ))}
      </div>

      {/* Gráficos */}
      <div className="grid lg:grid-cols-2 gap-3">
        <GraficoFunil leads={leads} />
        <GraficoOrigem leads={leads} />
      </div>

      {/* Fila do dia — sorteada às 10h, ordem já vem física (fila.ordem[0]
          é sempre o próximo, sem cálculo de rotação aqui). */}
      {fila && (
        <div className="card-alt">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-sm flex items-center gap-2" style={{ color: 'var(--text)' }}>
              <i className="ti ti-arrows-sort text-[16px]" style={{ color: 'var(--text-muted)' }} aria-hidden="true" />
              Fila de hoje
            </h2>
            <Link to="/operador" className="text-[11px] font-medium px-2.5 py-1 rounded transition-colors"
              style={{ color: 'var(--text-muted)', background: 'var(--surface-2)' }}>
              Ver tudo
            </Link>
          </div>
          {fila.filas ? (
            <div className="space-y-1.5">
              {fila.filas.map((f) => (
                <div key={f.chave} className="flex items-center justify-between gap-3 text-sm">
                  <span className="truncate" style={{ color: 'var(--text-tertiary)' }}>{f.nome}</span>
                  <span className="font-medium flex-shrink-0" style={{ color: f.ordem[0] ? 'var(--text)' : 'var(--text-faint)' }}>
                    {f.ordem[0] ? f.ordem[0].corretorNome.split(' ')[0] : '—'}
                  </span>
                </div>
              ))}
            </div>
          ) : (
          <div className="flex flex-wrap gap-2">
            {fila.ordem.map((c, i) => (
              <div key={c.corretorId}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium"
                style={c.proximo ? { background: 'var(--accent)', color: '#fff' } : { background: 'var(--surface-2)', color: 'var(--text-tertiary)' }}
              >
                <span className="text-xs opacity-60">#{i + 1}</span>
                <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                  style={c.proximo ? { background: 'rgba(255,255,255,0.2)', color: '#fff' } : { background: 'var(--text-faint)', color: 'var(--text-tertiary)' }}>
                  {iniciais(c.corretorNome)}
                </span>
                {c.corretorNome.split(' ')[0]}
              </div>
            ))}
          </div>
          )}
        </div>
      )}

      {/* Leads recentes */}
      <LeadsRecentesCard leads={leadsRecentes} />
    </div>
  );
}

// ── Dashboard Solo ────────────────────────────────────────────
function LeadsRecentesCard({ leads }) {
  return (
    <div className="card p-0 overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4"
        style={{ borderBottom: '1px solid rgba(var(--ink-rgb), 0.06)' }}>
        <h2 className="font-semibold text-sm" style={{ color: 'var(--text)' }}>Leads recentes</h2>
        <Link to="/leads" className="text-sm font-semibold" style={{ color: 'var(--accent)', textDecoration: 'none' }}>
          Ver todos <i className="ti ti-arrow-right text-[13px]" aria-hidden="true" />
        </Link>
      </div>
      {leads.length === 0 ? (
        <div className="text-center py-10">
          <i className="ti ti-inbox text-[32px]" style={{ color: 'var(--text-faint)' }} aria-hidden="true" />
          <p className="text-sm mt-2" style={{ color: 'var(--text-muted)' }}>Nenhum lead ainda.</p>
        </div>
      ) : (
        <div>
          {leads.map((lead) => (
            <Link to={`/leads/${lead.id}`} key={lead.id}
              className="flex items-center justify-between px-5 py-3.5 transition-colors"
              style={{ minHeight: '56px', borderBottom: '1px solid rgba(var(--ink-rgb), 0.04)', textDecoration: 'none' }}
              onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(var(--ink-rgb), 0.02)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
            >
              <div className="flex-1 min-w-0 mr-3">
                <p className="font-semibold text-sm truncate" style={{ color: 'var(--text)' }}>{lead.nome}</p>
                <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>{lead.empreendimento}</p>
              </div>
              <div className="flex items-center gap-3 flex-shrink-0">
                <span className="text-xs hidden sm:block" style={{ color: 'var(--text-muted)' }}>
                  {lead.corretorNome?.split(' ')[0] || '—'}
                </span>
                <BadgeStatus status={lead.descartado ? 'descartado' : lead.status} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
