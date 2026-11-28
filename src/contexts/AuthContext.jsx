import { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';
import { conectarSocket, desconectarSocket } from '../services/socket';
import { sincronizarToken, removerTokenDoAparelho } from '../services/pushSync';
import { ehParceiro } from '../utils/parceiro';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('nrc_token');
    if (!token) { setCarregando(false); return; }

    api.get('/auth/me')
      .then((res) => setUsuario(res.data))
      .catch(() => localStorage.removeItem('nrc_token'))
      .finally(() => setCarregando(false));
  }, []);

  // Conecta o socket e entra na room do usuário assim que soubermos quem ele é.
  // Centralizado aqui para que a room seja (re)ativada em qualquer tela.
  useEffect(() => {
    if (usuario?.id && !ehParceiro(usuario)) conectarSocket(usuario.id); // parceiro: sem tempo real
  }, [usuario?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Token de push sempre na conta logada: ao entrar, ao abrir o app já logado e ao voltar para a aba
  // (só fala com o backend se o token mudou, se mudou a conta ou se passou 1 dia — ver utils/pushToken.js).
  useEffect(() => {
    if (!usuario?.id || ehParceiro(usuario)) return undefined; // parceiro: sem push
    sincronizarToken(usuario);
    const aoVoltar = () => { if (!document.hidden) sincronizarToken(usuario); };
    document.addEventListener('visibilitychange', aoVoltar);
    return () => document.removeEventListener('visibilitychange', aoVoltar);
  }, [usuario?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function login(email, senha) {
    const res = await api.post('/auth/login', { email, senha });
    localStorage.setItem('nrc_token', res.data.token);
    setUsuario(res.data.usuario);
    return res.data.usuario;
  }

  function logout() {
    removerTokenDoAparelho(localStorage.getItem('nrc_token')); // o token deste aparelho não fica preso nesta conta
    desconectarSocket();
    localStorage.removeItem('nrc_token');
    setUsuario(null);
  }

  const temPerfil = (perfilMinimo) => {
    const hierarquia = ['corretor', 'operador', 'gerente', 'diretor', 'editor'];
    return hierarquia.indexOf(usuario?.perfil) >= hierarquia.indexOf(perfilMinimo);
  };

  // Após a troca obrigatória de senha, limpa a flag localmente (sem novo login).
  function confirmarTrocaSenha() {
    setUsuario((u) => (u ? { ...u, precisaTrocarSenha: false } : u));
  }

  // Após upload de foto de perfil bem-sucedido — reflete na hora, sem
  // precisar recarregar a página (mesmo padrão de confirmarTrocaSenha).
  function atualizarFoto(fotoBase64, fotoTipo) {
    setUsuario((u) => (u ? { ...u, fotoBase64, fotoTipo } : u));
  }

  // Pausa no recebimento (corretor): reflete na hora, nas duas telas que mostram o botão.
  function atualizarPausa(pausaRecebimento) {
    setUsuario((u) => (u ? { ...u, pausaRecebimento } : u));
  }

  return (
    <AuthContext.Provider value={{ usuario, carregando, login, logout, temPerfil, confirmarTrocaSenha, atualizarFoto, atualizarPausa }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
