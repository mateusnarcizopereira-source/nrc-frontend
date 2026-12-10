import { useState, useEffect } from 'react';
import FiltroLeadsPainel from '../components/FiltroLeadsPainel';
import { aplicarFiltro, lerFiltro, gravarFiltro } from '../utils/filtroLeads';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { ehParceiro } from '../utils/parceiro';
import BadgeStatus from '../components/BadgeStatus';
import KanbanLeads from '../components/KanbanLeads';
import ContatoOculto from '../components/ContatoOculto';
import ImportarLeadsModal from '../components/ImportarLeadsModal';
import { numeroWhatsapp } from '../utils/whatsapp';
import { textoAlerta, corAlerta } from '../utils/alertaLead';
import { useAtendimentoVigente } from '../utils/useAtendimentoVigente';
import { textoInteracao, dataCompleta, ultimaInteracaoDe } from '../utils/interacao';

const VIEW_KEY = 'nrc_leads_view';

const FILTROS = [
  { key: 'todos',             label: 'Todos'              },
  // "Precisam de atenção" (item novo) — não é status, é o campo `alerta`
  // (calculado no backend, mesma config que dispara o push) — filtra
  // client-side, junto com os outros, sem precisar de outra tela. Pra
  // gerente/editor (que já veem os leads de todos os corretores), isso
  // sozinho já cobre "visão de todos os leads parados".
  { key: 'atencao',           label: 'Precisam de atenção' },
  // "Aguardando atendimento" só aparece com a regra em vigor (ou se ainda houver lead nesse estágio).
  { key: 'aguardando_atendimento', label: 'Aguardando atendimento' },
  { key: 'tentando_contato',  label: 'Tentando Contato'   },
  { key: 'material_enviado',  label: 'Material Enviado'   },
  { key: 'sem_resposta',      label: 'Sem Resposta'       },
  { key: 'tentando_agendar_visita', label: 'Tentando Agendar Visita' },
  { key: 'meeting_agendado',  label: 'Meeting Agendado'   },
  { key: 'call_agendada',     label: 'Call Agendada'      },
  { key: 'call_realizado',    label: 'Call Realizado'     },
  { key: 'visita_agendada',   label: 'Visita Agendada'    },
  { key: 'visita_nao_realizada', label: 'Visita Não Realizada' },
  { key: 'visita_realizada',  label: 'Visita Realizada'   },
  { key: 'retorno',           label: 'Retorno'            },
  { key: 'proposta',          label: 'Proposta'           },
  { key: 'venda_finalizada',  label: 'Venda Finalizada'   },
];

export default function Leads() {
  const [leads, setLeads] = useState([]);
  const atendimentoVigente = useAtendimentoVigente();
  const [filtro, setFiltro] = useState('todos');
  const [busca, setBusca] = useState('');
  // Filtro por empreendimento e dias sem atualização (lembrado no navegador; vale na lista e no Kanban).
  const [filtroAvancado, setFiltroAvancadoBruto] = useState(() => { try { return lerFiltro(localStorage, usuario?.id); } catch { return lerFiltro(null); } });
  const setFiltroAvancado = (f) => { setFiltroAvancadoBruto(f); try { gravarFiltro(localStorage, usuario?.id, f); } catch { /* só não lembra */ } };
  const [carregando, setCarregando] = useState(true);
  // Conta parceira: só a lista (o quadro por estágio usa uma rota que ela não acessa).
  const { usuario } = useAuth();
  const [view, setView] = useState(() => (ehParceiro(usuario) ? 'lista' : (localStorage.getItem(VIEW_KEY) || 'lista')));
  const [modalImportar, setModalImportar] = useState(false);
  const podeImportar = ['gerente', 'editor'].includes(usuario?.perfil);

  function trocarView(v) { setView(v); localStorage.setItem(VIEW_KEY, v); }

  function carregar() {
    setCarregando(true);
    api.get('/leads').then((r) => setLeads(r.data)).finally(() => setCarregando(false));
  }

  useEffect(() => { carregar(); }, []);

  const filtrados = aplicarFiltro(leads, filtroAvancado).filter((l) => {
    const matchStatus = filtro === 'todos' || (filtro === 'atencao' ? Boolean(l.alerta) : l.status === filtro);
    const matchBusca  = !busca || [l.nome, l.telefone, l.empreendimento, l.corretorNome]
      .some((v) => v?.toLowerCase().includes(busca.toLowerCase()));
    return matchStatus && matchBusca;
  });

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text)' }}>Leads</h1>
          <p className="text-sm" style={{ color: 'var(--text-tertiary)' }}>
            {view === 'kanban' ? 'Quadro por estágio' : `${filtrados.length} resultado${filtrados.length !== 1 ? 's' : ''}`}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {!ehParceiro(usuario) && <FiltroLeadsPainel leads={leads} filtro={filtroAvancado} onChange={setFiltroAvancado} />}
          {podeImportar && (
            <button onClick={() => setModalImportar(true)}
              className="text-xs px-3 py-1.5 rounded font-medium"
              style={{ background: 'rgba(var(--ink-rgb), 0.06)', color: 'var(--text)', border: '1px solid rgba(var(--ink-rgb), 0.08)' }}>
              <i className="ti ti-upload mr-1" aria-hidden="true" />
              <span className="hidden sm:inline">Importar</span>
            </button>
          )}
          {/* Toggle Lista / Kanban */}
          {!ehParceiro(usuario) && <div className="flex rounded-lg overflow-hidden" style={{ border: '1px solid rgba(var(--ink-rgb), 0.10)' }}>
            {[['lista', 'list'], ['kanban', 'layout-kanban']].map(([v, icon]) => (
              <button key={v} onClick={() => trocarView(v)}
                className="px-3 py-1.5 text-xs font-medium transition-colors"
                style={view === v
                  ? { background: 'var(--accent)', color: '#fff' }
                  : { background: 'transparent', color: 'var(--text-tertiary)' }}>
                <i className={`ti ti-${icon} text-[14px]`} aria-hidden="true" />
                <span className="ml-1 hidden sm:inline capitalize">{v}</span>
              </button>
            ))}
          </div>}
        </div>
      </div>

      {modalImportar && (
        <ImportarLeadsModal
          onClose={() => setModalImportar(false)}
          onImportado={() => { setModalImportar(false); carregar(); }}
        />
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <input
          className="input sm:max-w-xs"
          placeholder={leads.some((l) => l.contatoOculto) ? 'Buscar por nome, empreendimento...' : 'Buscar por nome, telefone, empreendimento...'}
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
        {view === 'lista' && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {FILTROS.filter((f) => f.key !== 'aguardando_atendimento' || atendimentoVigente || leads.some((l) => l.status === 'aguardando_atendimento')).map((f) => {
              const contagemAtencao = f.key === 'atencao' ? leads.filter((l) => l.alerta).length : null;
              return (
                <button
                  key={f.key}
                  onClick={() => setFiltro(f.key)}
                  className="px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors"
                  style={
                    filtro === f.key
                      ? { background: 'var(--accent)', color: '#fff', border: '1px solid transparent' }
                      : f.key === 'atencao' && contagemAtencao > 0
                        ? { background: 'rgba(var(--accent-rgb), 0.10)', border: '1px solid rgba(var(--accent-rgb), 0.3)', color: 'var(--accent)' }
                        : { background: 'var(--surface-2)', border: '1px solid rgba(var(--ink-rgb), 0.10)', color: 'var(--text-tertiary)' }
                  }
                >
                  {f.label}{contagemAtencao ? ` (${contagemAtencao})` : ''}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {view === 'kanban' ? (
        <KanbanLeads busca={busca} filtro={filtroAvancado} />
      ) : carregando ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-4 border-[var(--accent)] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filtrados.length === 0 ? (
        <div className="card text-center py-12">
          <p style={{ color: 'var(--text-muted)' }}>Nenhum lead encontrado.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {filtrados.map((lead) => <LeadCard key={lead.id} lead={lead} usuario={usuario} />)}
        </div>
      )}
    </div>
  );
}

// Card de lead (ajuste Fase 1, item 4 — grid em vez de lista simples).
function LeadCard({ lead, usuario }) {
  // Mesma regra de dono usada em LeadDetalhe (podeEscrever) — só o corretor
  // responsável vê o ícone de remover (abre o fluxo de descarte existente).
  const podeRemover = usuario?.perfil === 'corretor' && lead.corretorId === usuario?.id;

  return (
    <div className="card relative flex flex-col" style={{ padding: '18px' }}>
      {/* Ícones de ação — canto superior direito */}
      <div className="absolute top-3 right-3 flex items-center gap-1">
        <Link to={`/leads/${lead.id}`} title="Editar" className="p-1.5 rounded transition-colors"
          style={{ color: 'var(--text-faint)' }}
          onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--text)')}
          onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-faint)')}>
          <i className="ti ti-pencil text-[15px]" aria-hidden="true" />
        </Link>
        {podeRemover && (
          <Link to={`/leads/${lead.id}?descartar=1`} title="Remover" className="p-1.5 rounded transition-colors"
            style={{ color: 'var(--text-faint)' }}
            onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--accent)')}
            onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-faint)')}>
            <i className="ti ti-trash text-[15px]" aria-hidden="true" />
          </Link>
        )}
      </div>

      <Link to={`/leads/${lead.id}`} className="pr-12" style={{ textDecoration: 'none' }}>
        <div className="flex items-center gap-2 flex-wrap">
          <p className="font-semibold" style={{ color: 'var(--text)' }}>{lead.nome}</p>
        </div>
        <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
          <BadgeStatus status={lead.descartado ? 'descartado' : lead.status} showTemp />
          {lead.alerta && !lead.descartado && (() => {
            const c = corAlerta(lead.alerta);
            return (
              <span
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold"
                style={{ background: `rgba(${c.corRgb}, 0.14)`, color: c.cor }}
                title={lead.alerta.tipo === 'sem_contato' ? 'Sem primeiro contato registrado' : 'Sem interação recente'}
              >
                <i className={`ti ti-${c.icone} text-[12px]`} aria-hidden="true" />
                {textoAlerta(lead.alerta)}
              </span>
            );
          })()}
          {lead.aguardandoDistribuicao && !lead.descartado && (
            <span
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold"
              style={{ background: 'rgba(var(--amber-rgb), 0.14)', color: 'var(--amber)' }}
              title="Fora da janela de atendimento ou sem corretor presente — será distribuído automaticamente"
            >
              <i className="ti ti-clock-pause text-[12px]" aria-hidden="true" />
              Aguardando distribuição
            </span>
          )}
        </div>
        <p className="text-sm font-semibold mt-2.5" style={{ color: 'var(--accent)' }}>
          {lead.empreendimento || '—'}
        </p>
        {lead.respostasFormulario?.[0]?.resposta && (
          <p className="text-xs mt-1 truncate" data-resposta-card style={{ color: 'var(--text-tertiary)' }} title={`${lead.respostasFormulario[0].pergunta}: ${lead.respostasFormulario[0].resposta}`}>
            <i className="ti ti-forms text-[12px] mr-1" style={{ color: 'var(--accent)' }} aria-hidden="true" />{lead.respostasFormulario[0].resposta}
          </p>
        )}
        {lead.observacaoCliente && (
          <p className="text-xs mt-1.5 flex gap-1.5" data-observacao-card style={{ color: 'var(--text-secondary, var(--text))' }} title={lead.observacaoCliente}>
            <i className="ti ti-message-circle text-[13px] flex-shrink-0 mt-px" style={{ color: 'var(--accent)' }} aria-hidden="true" />
            <span className="line-clamp-2 break-words">{lead.observacaoCliente}</span>
          </p>
        )}
      </Link>

      <div className="mt-3 space-y-1.5 flex-1">
        {lead.contatoOculto ? (
          <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
            <i className="ti ti-phone text-[14px] flex-shrink-0" aria-hidden="true" />
            <ContatoOculto />
          </div>
        ) : lead.telefone && (
          <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
            <i className="ti ti-phone text-[14px] flex-shrink-0" aria-hidden="true" />
            <span className="truncate">{lead.telefone}</span>
          </div>
        )}
        {lead.email && (
          <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
            <i className="ti ti-mail text-[14px] flex-shrink-0" aria-hidden="true" />
            <span className="truncate">{lead.email}</span>
          </div>
        )}
        {lead.corretorNome && (
          <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-faint)' }}>
            <i className="ti ti-user text-[14px] flex-shrink-0" aria-hidden="true" />
            <span className="truncate">{lead.corretorNome}</span>
          </div>
        )}
        {textoInteracao(lead) && (
          <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-faint)' }} title={`Última interação em ${dataCompleta(ultimaInteracaoDe(lead))}`}>
            <i className="ti ti-message-circle-2 text-[14px] flex-shrink-0" aria-hidden="true" />
            <span className="truncate">{textoInteracao(lead)}</span>
          </div>
        )}
      </div>

      {!lead.contatoOculto && lead.telefone && (
        <a
          href={`https://wa.me/${numeroWhatsapp(lead.telefone)}`}
          target="_blank" rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="mt-3 flex items-center justify-center gap-2 py-2 text-sm font-semibold transition-colors"
          style={{ background: 'rgba(var(--success-rgb), 0.12)', color: 'var(--success)', borderRadius: '999px', textDecoration: 'none' }}
        >
          <i className="ti ti-brand-whatsapp text-[16px]" aria-hidden="true" />
          WhatsApp
        </a>
      )}
    </div>
  );
}
