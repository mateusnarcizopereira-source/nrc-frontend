import { useState, useEffect } from 'react';
import api from '../services/api';
import AutomacoesPainel from '../components/AutomacoesPainel';
import PausasDistribuicaoPainel from '../components/PausasDistribuicaoPainel';
import CorretoresSemPush from '../components/CorretoresSemPush';
import SaudeDoPush from '../components/SaudeDoPush';
import RadarDoDia from '../components/RadarDoDia';
import LeadsWhatsappPainel from '../components/LeadsWhatsappPainel';
import PausasRecebimentoPainel from '../components/PausasRecebimentoPainel';
import { useStatusPrimeiraMensagem, WhatsappCorretores, PrimeiraMensagemHoje, PrimeiraMensagemTeste } from '../components/PrimeiraMensagemPainel';
import MetaAtualizacaoPainel from '../components/MetaAtualizacaoPainel';
import RecadosPainel from '../components/RecadosPainel';

// ── Toggle ────────────────────────────────────────────────────
function Toggle({ ativo, onChange, carregando }) {
  return (
    <button
      onClick={() => onChange(!ativo)}
      disabled={carregando}
      aria-pressed={ativo}
      style={{
        width: '48px', height: '26px', borderRadius: '13px', border: 'none',
        padding: '3px', cursor: carregando ? 'wait' : 'pointer',
        background: ativo ? 'var(--accent)' : 'var(--text-faint)',
        transition: 'background 0.2s',
        flexShrink: 0,
      }}
    >
      <span
        style={{
          display: 'block', width: '20px', height: '20px', borderRadius: '50%',
          background: 'var(--surface)',
          transform: ativo ? 'translateX(22px)' : 'translateX(0)',
          transition: 'transform 0.2s',
        }}
      />
    </button>
  );
}

// ── Perfis disponíveis ────────────────────────────────────────
const PERFIS = ['corretor', 'operador', 'gerente', 'diretor', 'editor'];

const PERFIL_BADGE = {
  corretor:  { bg: 'rgba(var(--blue-rgb), 0.15)',  color: 'var(--blue)' },
  operador:  { bg: 'rgba(var(--warning-rgb), 0.15)', color: 'var(--warning)' },
  gerente:   { bg: 'rgba(var(--accent-rgb), 0.15)',  color: 'var(--accent-hover)' },
  diretor:   { bg: 'rgba(var(--purple-rgb), 0.15)', color: 'var(--purple)' },
  editor:    { bg: 'rgba(var(--success-rgb), 0.15)',  color: 'var(--success)' },
};

function PerfilBadge({ perfil }) {
  const s = PERFIL_BADGE[perfil] || PERFIL_BADGE.corretor;
  return (
    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full capitalize"
      style={{ background: s.bg, color: s.color }}>
      {perfil}
    </span>
  );
}

// ── Modal criar/editar usuário ────────────────────────────────
function UsuarioModal({ usuario, onClose, onSalvo }) {
  const editando = Boolean(usuario?.id);
  const [form, setForm] = useState({
    nome:   usuario?.nome   || '',
    email:  usuario?.email  || '',
    perfil: usuario?.perfil || 'corretor',
    ativo:  usuario?.ativo  ?? true,
    senha:  '',
  });
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  async function salvar(e) {
    e.preventDefault();
    setErro('');
    if (!form.nome.trim() || !form.email.trim()) { setErro('Nome e e-mail são obrigatórios.'); return; }
    if (!editando && !form.senha.trim()) { setErro('Informe uma senha para o novo usuário.'); return; }
    setSalvando(true);
    try {
      const body = { nome: form.nome, email: form.email, perfil: form.perfil, ativo: form.ativo };
      if (form.senha.trim()) body.senha = form.senha;
      if (editando) {
        await api.patch(`/usuarios/${usuario.id}`, body);
      } else {
        await api.post('/usuarios', { ...body, senha: form.senha });
      }
      onSalvo();
    } catch (err) {
      setErro(err.response?.data?.erro || 'Erro ao salvar usuário.');
      setSalvando(false);
    }
  }

  const inputStyle = {
    background: 'rgba(var(--ink-rgb), 0.05)', color: 'var(--text)',
    border: '1px solid rgba(var(--ink-rgb), 0.08)',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.8)' }} onClick={onClose}>
      <form onSubmit={salvar}
        className="w-full max-w-sm rounded-xl p-5 space-y-3 max-h-[90vh] overflow-y-auto"
        style={{ background: 'var(--surface-3)', border: '1px solid rgba(var(--ink-rgb), 0.08)' }}
        onClick={(e) => e.stopPropagation()}>

        <div className="flex items-center justify-between">
          <h2 className="font-bold text-base" style={{ color: 'var(--text)' }}>
            {editando ? 'Editar usuário' : 'Novo usuário'}
          </h2>
          <button type="button" onClick={onClose} style={{ color: 'var(--text-muted)' }}>
            <i className="ti ti-x text-lg" />
          </button>
        </div>

        <div>
          <label className="text-xs block mb-1" style={{ color: 'var(--text-muted)' }}>Nome *</label>
          <input type="text" value={form.nome} onChange={(e) => set('nome', e.target.value)} required
            className="w-full text-sm px-3 py-2 rounded outline-none" style={inputStyle} />
        </div>

        <div>
          <label className="text-xs block mb-1" style={{ color: 'var(--text-muted)' }}>E-mail *</label>
          <input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} required
            className="w-full text-sm px-3 py-2 rounded outline-none" style={inputStyle} />
        </div>

        <div>
          <label className="text-xs block mb-1" style={{ color: 'var(--text-muted)' }}>
            {editando ? 'Nova senha (deixe em branco para manter)' : 'Senha *'}
          </label>
          <input type="password" value={form.senha} onChange={(e) => set('senha', e.target.value)}
            placeholder={editando ? '••••••••' : ''}
            className="w-full text-sm px-3 py-2 rounded outline-none" style={inputStyle} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs block mb-1" style={{ color: 'var(--text-muted)' }}>Perfil</label>
            <select value={form.perfil} onChange={(e) => set('perfil', e.target.value)}
              className="w-full text-sm px-2 py-2 rounded outline-none capitalize" style={inputStyle}>
              {PERFIS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs block mb-1" style={{ color: 'var(--text-muted)' }}>Status</label>
            <select value={form.ativo ? 'ativo' : 'inativo'} onChange={(e) => set('ativo', e.target.value === 'ativo')}
              className="w-full text-sm px-2 py-2 rounded outline-none" style={inputStyle}>
              <option value="ativo">Ativo</option>
              <option value="inativo">Inativo</option>
            </select>
          </div>
        </div>

        {erro && (
          <p className="text-xs px-3 py-2 rounded"
            style={{ background: 'rgba(var(--accent-rgb), 0.1)', color: 'var(--accent-hover)', border: '1px solid rgba(var(--accent-rgb), 0.2)' }}>
            {erro}
          </p>
        )}

        <div className="flex gap-2 pt-1">
          <button type="button" onClick={onClose}
            className="flex-1 text-sm py-2 rounded font-medium"
            style={{ background: 'rgba(var(--ink-rgb), 0.06)', color: 'var(--text)' }}>
            Cancelar
          </button>
          <button type="submit" disabled={salvando}
            className="flex-1 text-sm py-2 rounded font-medium"
            style={{ background: 'var(--accent)', color: '#fff', opacity: salvando ? 0.7 : 1 }}>
            {salvando ? 'Salvando…' : 'Salvar'}
          </button>
        </div>
      </form>
    </div>
  );
}

// ── Seção gestão de usuários ──────────────────────────────────
function GestaoUsuarios() {
  const [usuarios, setUsuarios] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [modal, setModal] = useState(null); // null | { usuario } (usuario=undefined → novo)

  async function carregar() {
    setCarregando(true);
    try {
      const r = await api.get('/usuarios');
      setUsuarios(r.data);
    } catch {}
    setCarregando(false);
  }

  useEffect(() => { carregar(); }, []);

  async function remover(u) {
    if (!window.confirm(`Remover "${u.nome}" (${u.email})? Esta ação não pode ser desfeita.`)) return;
    try {
      await api.delete(`/usuarios/${u.id}`);
      setUsuarios((prev) => prev.filter((x) => x.id !== u.id));
    } catch (err) {
      alert(err.response?.data?.erro || 'Erro ao remover usuário.');
    }
  }

  return (
    <div className="card space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-bold" style={{ color: 'var(--text)' }}>Usuários do sistema</h2>
          <p className="text-sm mt-1" style={{ color: 'var(--text-tertiary)' }}>Contas, perfis e se o push está ativo no aparelho de cada corretor.</p>
        </div>
        <button onClick={() => setModal({ usuario: undefined })}
          className="text-xs px-3 py-1.5 rounded font-medium"
          style={{ background: 'var(--accent)', color: '#fff' }}>
          <i className="ti ti-plus mr-1" />Novo
        </button>
      </div>

      {/* Push: quem está sem aparelho ativado (dado que a lista já traz) e o diagnóstico sob demanda */}
      {!carregando && <CorretoresSemPush usuarios={usuarios} />}
      {!carregando && <SaudeDoPush usuarios={usuarios} />}

      {carregando ? (
        <div className="flex justify-center py-8">
          <div className="w-6 h-6 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : usuarios.length === 0 ? (
        <p className="text-sm text-center py-6" style={{ color: 'var(--text-muted)' }}>Nenhum usuário encontrado</p>
      ) : (
        <div className="space-y-2">
          {usuarios.map((u) => (
            <div key={u.id}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg"
              style={{ background: 'rgba(var(--ink-rgb), 0.04)', border: '1px solid rgba(var(--ink-rgb), 0.06)' }}>
              {/* Avatar inicial */}
              <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                style={{ background: 'rgba(var(--accent-rgb), 0.12)' }}>
                <span className="text-xs font-bold" style={{ color: 'var(--accent-hover)' }}>
                  {u.nome?.charAt(0).toUpperCase()}
                </span>
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <p className="text-sm font-semibold truncate" style={{ color: 'var(--text)' }}>{u.nome}</p>
                  <PerfilBadge perfil={u.perfil} />
                  {!u.ativo && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full"
                      style={{ background: 'rgba(var(--ink-rgb), 0.4)', color: 'var(--text-tertiary)' }}>
                      inativo
                    </span>
                  )}
                </div>
                <p className="text-xs truncate mt-0.5" style={{ color: 'var(--text-muted)' }}>{u.email}</p>
              </div>

              {/* Ações */}
              <div className="flex gap-1.5 flex-shrink-0">
                <button onClick={() => setModal({ usuario: u })}
                  className="p-1.5 rounded transition-colors"
                  style={{ color: 'var(--text-muted)' }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--text)')}
                  onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
                  title="Editar">
                  <i className="ti ti-pencil text-base" />
                </button>
                <button onClick={() => remover(u)}
                  className="p-1.5 rounded transition-colors"
                  style={{ color: 'var(--text-muted)' }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--accent-hover)')}
                  onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
                  title="Remover">
                  <i className="ti ti-trash text-base" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modal !== null && (
        <UsuarioModal
          usuario={modal.usuario}
          onClose={() => setModal(null)}
          onSalvo={() => { setModal(null); carregar(); }}
        />
      )}
    </div>
  );
}

// ── GodPainel principal ───────────────────────────────────────
// ── Abas do GOD Painel (lembra a última aberta neste aparelho) ──
const ABAS = [
  { id: 'hoje', rotulo: 'Hoje', icone: 'sun' },
  { id: 'equipe', rotulo: 'Equipe', icone: 'users' },
  { id: 'comunicacao', rotulo: 'Comunicação', icone: 'message-2' },
  { id: 'leads', rotulo: 'Leads', icone: 'address-book' },
  { id: 'regras', rotulo: 'Regras', icone: 'adjustments' },
];
const CHAVE_ABA = 'nrc_god_aba';
const lerAba = () => { try { const a = localStorage.getItem(CHAVE_ABA); return ABAS.some((x) => x.id === a) ? a : 'hoje'; } catch { return 'hoje'; } };

// Grade de cards: 2 colunas no computador, 1 no celular/tablet. `largo` ocupa a linha toda.
function Grade({ children }) {
  return <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">{children}</div>;
}
const Largo = ({ children }) => <div className="lg:col-span-2 min-w-0">{children}</div>;

function DistribuicaoAutomatica() {
  const [config, setConfig] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  useEffect(() => { api.get('/sorteio/config').then((r) => setConfig(r.data)).catch(() => setErro('Não foi possível carregar.')); }, []);
  // Interruptor geral: desligada, nenhum lead novo é atribuído sozinho (ficam represados).
  async function alternar(valor) {
    setSalvando(true); setErro('');
    try { setConfig((await api.put('/sorteio/config', { distribuicaoAtiva: valor })).data.config); }
    catch (e) { setErro(e.response?.data?.erro || 'Não foi possível salvar.'); }
    setSalvando(false);
  }
  const ligada = config?.distribuicaoAtiva !== false;
  return (
    <div className="card" data-card-distribuicao-automatica>
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <h2 className="font-bold" style={{ color: 'var(--text)' }}>Distribuição automática</h2>
          <p className="text-sm mt-1" style={{ color: 'var(--text-tertiary)' }}>Desligada, nenhum lead novo é atribuído sozinho (ficam aguardando). Check-in e sorteio ficam em <a href="/operador" className="underline">Fila</a>.</p>
          {config && (
            <p className="text-xs mt-2 font-semibold" data-estado-distribuicao style={{ color: ligada ? 'var(--success)' : 'var(--accent-hover)' }}>
              {ligada ? 'Ligada' : 'Desligada'}
            </p>
          )}
          {erro && <p className="text-xs mt-1" style={{ color: 'var(--accent-hover)' }}>{erro}</p>}
        </div>
        {config && <Toggle ativo={ligada} onChange={alternar} carregando={salvando} />}
      </div>
    </div>
  );
}

function AbaHoje() {
  const { d, carregar } = useStatusPrimeiraMensagem();
  return (
    <Grade>
      <DistribuicaoAutomatica />
      <WhatsappCorretores d={d} carregar={carregar} />
      <PausasRecebimentoPainel />
      <PrimeiraMensagemHoje d={d} carregar={carregar} />
    </Grade>
  );
}

export default function GodPainel() {
  const [aba, setAba] = useState(lerAba);
  const escolher = (id) => { setAba(id); try { localStorage.setItem(CHAVE_ABA, id); } catch { /* sem armazenamento */ } };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--text)' }}>GOD Painel</h1>
        <p className="text-sm" style={{ color: 'var(--text-tertiary)' }}>Controle total do sistema NRC</p>
      </div>

      <div className="-mx-4 px-4 md:mx-0 md:px-0 overflow-x-auto overflow-y-hidden" style={{ borderBottom: '1px solid rgba(var(--ink-rgb), 0.08)' }}>
        <div role="tablist" aria-label="Seções do GOD Painel" className="flex gap-1 min-w-max">
          {ABAS.map((a) => {
            const ativa = a.id === aba;
            return (
              <button key={a.id} role="tab" aria-selected={ativa} data-aba={a.id} onClick={() => escolher(a.id)}
                className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors"
                style={{ color: ativa ? 'var(--accent)' : 'var(--text-tertiary)', borderBottom: `2px solid ${ativa ? 'var(--accent)' : 'transparent'}`, marginBottom: -1 }}>
                <i className={`ti ti-${a.icone} text-[16px]`} aria-hidden="true" />{a.rotulo}
              </button>
            );
          })}
        </div>
      </div>

      <div role="tabpanel" data-painel-aba={aba}>
        {aba === 'hoje' && <AbaHoje />}
        {aba === 'equipe' && (
          <Grade>
            <PausasDistribuicaoPainel />
            <MetaAtualizacaoPainel />
            <Largo><GestaoUsuarios /></Largo>
          </Grade>
        )}
        {aba === 'comunicacao' && (
          <Grade>
            <RecadosPainel />
            <PrimeiraMensagemTeste />
          </Grade>
        )}
        {aba === 'leads' && (
          <Grade>
            <RadarDoDia />
            <LeadsWhatsappPainel />
          </Grade>
        )}
        {aba === 'regras' && (
          <Grade>
            <AutomacoesPainel />
          </Grade>
        )}
      </div>
    </div>
  );
}
