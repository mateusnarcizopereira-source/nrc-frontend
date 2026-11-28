import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ehParceiro, rotaDoParceiro } from './utils/parceiro';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ConfigProvider } from './contexts/ConfigContext';
import { NotificacoesProvider } from './contexts/NotificacoesContext';
import Login from './pages/Login';
import Privacidade from './pages/Privacidade';
import Dashboard from './pages/Dashboard';
import Leads from './pages/Leads';
import LeadDetalhe from './pages/LeadDetalhe';
import Corretores from './pages/Corretores';
import GodPainel from './pages/GodPainel';
import Relatorios from './pages/Relatorios';
import OperadorFila from './pages/OperadorFila';
import PainelVisitas from './pages/PainelVisitas';
import LeadsDescartados from './pages/LeadsDescartados';
import MotivoDescarte from './pages/MotivoDescarte';
import Clientes from './pages/Clientes';
import ClienteDetalhe from './pages/ClienteDetalhe';
import Campanhas from './pages/Campanhas';
import CampanhaDiscador from './pages/CampanhaDiscador';
import Empreendimentos from './pages/Empreendimentos';
import Radar from './pages/Radar';
import Tarefas from './pages/Tarefas';
import Agenda from './pages/Agenda';
import Notificacoes from './pages/Notificacoes';
import Layout from './components/Layout';
import MeuWhatsapp from './pages/MeuWhatsapp';
import PrimeiraMensagem from './pages/PrimeiraMensagem';
import InstallBanner from './components/InstallBanner';
import NotificacoesPushPrompt from './components/NotificacoesPushPrompt';
import PushForegroundListener from './components/PushForegroundListener';

const SEM_LEADS = ['operador'];
// Allow-list dos perfis que acessam Clientes/Campanhas — espelha o backend
// (exigirPerfis('corretor','gerente','editor') em routes/index.js).
const PODE_CLIENTES_CAMPANHAS = ['corretor', 'gerente', 'editor'];
// Allow-list da Fila — espelha o backend (exigirPerfis em /sorteio/fila-do-dia).
// Antes era perfilMinimo="operador" (hierarquia), que também deixava diretor
// passar; agora é explícito e diretor fica de fora, como pedido.
const PODE_FILA = ['operador', 'corretor', 'gerente', 'editor'];
// Allow-list de Corretores — espelha o backend (exigirPerfis em
// POST/PATCH /usuarios). Explícita, não hierárquica — diretor fica de
// fora mesmo estando "acima" de gerente (só-leitura no sistema, como
// pedido); gerente só gerencia conta corretor (2º degrau dentro do
// controller do backend).
const PODE_CORRETORES = ['gerente', 'editor'];
// Allow-list do Radar — espelha o backend (GET liberado pros 4 perfis do
// dia a dia; POST/PUT/DELETE só gerente/editor, resolvido dentro de
// Radar.jsx, igual ao padrão de Empreendimentos.jsx/podeEditar).
const PODE_RADAR = ['corretor', 'gerente', 'diretor', 'editor'];

function Privado({ children, perfilMinimo, perfisPermitidos, bloqueados, semListaDeEmpreendimentos }) {
  const { usuario, carregando, temPerfil } = useAuth();
  const location = useLocation();
  if (carregando) return <div className="h-screen flex items-center justify-center"><Spinner /></div>;
  if (!usuario) return <Navigate to="/login" replace />;
  // Conta parceira: só a lista de leads e o detalhe do lead (o backend recusa o resto).
  if (ehParceiro(usuario) && !rotaDoParceiro(location.pathname)) return <Navigate to="/leads" replace />;
  if (perfilMinimo && !temPerfil(perfilMinimo)) return <Navigate to="/" replace />;
  // Allow-list explícita (nunca blacklist) — usada onde a hierarquia deixaria
  // um perfil "acima" passar indevidamente (ex.: diretor em rota de gerente).
  if (perfisPermitidos && !perfisPermitidos.includes(usuario.perfil)) return <Navigate to="/" replace />;
  if (bloqueados && bloqueados.includes(usuario.perfil)) return <Navigate to="/" replace />;
  if (semListaDeEmpreendimentos && Array.isArray(usuario.empreendimentosAtendidos)) return <Navigate to="/" replace />;
  return children;
}

function Spinner() {
  return <div className="w-8 h-8 border-4 border-nrc-600 border-t-transparent rounded-full animate-spin" />;
}

export default function App() {
  return (
    <AuthProvider>
      <ConfigProvider>
        <NotificacoesProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/privacidade" element={<Privacidade />} />
            <Route path="/" element={<Privado><Layout /></Privado>}>
              <Route index element={<Dashboard />} />
              <Route path="leads" element={<Privado bloqueados={SEM_LEADS}><Leads /></Privado>} />
              <Route path="leads/:id" element={<Privado bloqueados={SEM_LEADS}><LeadDetalhe /></Privado>} />
              <Route path="visitas" element={<Privado perfilMinimo="gerente"><PainelVisitas /></Privado>} />
              <Route path="leads-descartados" element={<Privado perfilMinimo="gerente"><LeadsDescartados /></Privado>} />
              <Route path="operador" element={<Privado perfisPermitidos={PODE_FILA}><OperadorFila /></Privado>} />
              {/* Primeira mensagem automática: o servidor só responde a corretor e editor; o menu só mostra para quem está liberado. */}
              <Route path="meu-whatsapp" element={<Privado perfisPermitidos={['corretor', 'editor']}><MeuWhatsapp /></Privado>} />
              <Route path="primeira-mensagem" element={<Privado perfisPermitidos={['corretor', 'editor']}><PrimeiraMensagem /></Privado>} />
              <Route path="motivos-descarte" element={<Privado perfilMinimo="gerente"><MotivoDescarte /></Privado>} />
              <Route path="corretores" element={<Privado perfisPermitidos={PODE_CORRETORES}><Corretores /></Privado>} />
              {/* Leitura liberada pro corretor também (API já não restringia GET por
                  perfil) — edição/materiais continuam só gerente/editor, resolvido
                  dentro de Empreendimentos.jsx (podeEditar). */}
              <Route path="empreendimentos" element={<Privado perfisPermitidos={PODE_CLIENTES_CAMPANHAS}><Empreendimentos /></Privado>} />
              <Route path="radar" element={<Privado perfisPermitidos={PODE_RADAR}><Radar /></Privado>} />
              <Route path="tarefas" element={<Privado bloqueados={SEM_LEADS}><Tarefas /></Privado>} />
              <Route path="agenda" element={<Privado perfisPermitidos={PODE_CLIENTES_CAMPANHAS}><Agenda /></Privado>} />
              {/* Sem allow-list — visível pra todos os perfis, como pedido. */}
              <Route path="notificacoes" element={<Notificacoes />} />
              <Route path="relatorios" element={<Privado perfilMinimo="gerente"><Relatorios /></Privado>} />
              <Route path="god" element={<Privado perfilMinimo="editor"><GodPainel /></Privado>} />
              <Route path="clientes" element={<Privado perfisPermitidos={PODE_CLIENTES_CAMPANHAS} semListaDeEmpreendimentos><Clientes /></Privado>} />
              <Route path="clientes/:id" element={<Privado perfisPermitidos={PODE_CLIENTES_CAMPANHAS} semListaDeEmpreendimentos><ClienteDetalhe /></Privado>} />
              <Route path="campanhas" element={<Privado perfisPermitidos={PODE_CLIENTES_CAMPANHAS} semListaDeEmpreendimentos><Campanhas /></Privado>} />
              <Route path="campanhas/:id/discador" element={<Privado perfisPermitidos={PODE_CLIENTES_CAMPANHAS} semListaDeEmpreendimentos><CampanhaDiscador /></Privado>} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <InstallBanner />
          <NotificacoesPushPrompt />
          <PushForegroundListener />
        </BrowserRouter>
        </NotificacoesProvider>
      </ConfigProvider>
    </AuthProvider>
  );
}
