import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import PreviaWhatsapp from '../components/PreviaWhatsapp';
import { formatarNumero, limpo, preenchidos, motivosDosBotoes, seq6 } from '../utils/primeiraMensagemTela';
import { VARIAVEIS as TODAS_AS_VARIAVEIS, aplicarVariaveis } from '../utils/primeiraMensagem';

// Primeira mensagem (corretor). Topo: estado do WhatsApp. Esquerda: empreendimentos com campanha ativa (Configurada / Falta
// configurar). Centro: as mensagens em cartões (texto, anexo, arrastar, lixeira) e as variáveis. Direita: o celular com a
// conversa, ao vivo. Rodapé fixo: Salvar e Enviar teste para mim, com o motivo quando estiverem bloqueados.
// No celular: os empreendimentos viram um seletor no topo e a pré-visualização vira o botão "Ver como fica".
const MAX = 10;
const VARIAVEIS = TODAS_AS_VARIAVEIS; // {primeiro_nome}, {corretor}, {empreendimento}, {tipologia}, {condicao}, {localizacao}, {lazer}
const ACEITOS = 'image/jpeg,image/png,image/webp,video/mp4,application/pdf';
const ERRO = 'var(--erro, var(--accent-hover))';
const NOVO = () => ({ tipo: 'texto', texto: '' });


function Celular({ mensagens, dados }) {
  return (
    <div className="mx-auto rounded-[28px] p-2 shadow-xl" style={{ width: 290, background: '#111B21' }} data-celular-simulado>
      <div className="rounded-[22px] overflow-hidden flex flex-col" style={{ height: 520, background: '#EFEAE2' }}>
        <div className="flex items-center gap-2 px-3 py-2.5" style={{ background: '#008069', color: '#fff' }}>
          <i className="ti ti-arrow-left text-[16px]" aria-hidden="true" />
          <span className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold" style={{ background: '#DFE5E7', color: '#54656F' }}>M</span>
          <div className="leading-tight"><p className="text-sm font-semibold">Maria Exemplo</p><p className="text-[10px] opacity-80">online</p></div>
        </div>
        <div className="flex-1 overflow-y-auto">
          {mensagens.length ? <PreviaWhatsapp mensagens={mensagens} dados={dados} /> : (
            <p className="text-xs text-center mt-8 px-6" style={{ color: '#54656F' }}>Escreva uma mensagem para ver como fica.</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PrimeiraMensagem() {
  const { usuario } = useAuth();
  const [emps, setEmps] = useState(null);
  const [sel, setSel] = useState(null);
  const [itens, setItens] = useState([NOVO()]);
  const [sequencia, setSequencia] = useState(() => seq6([])); // 2ª a 7ª mensagem
  const [aviso, setAviso] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [arrastando, setArrastando] = useState(null);
  const [whatsapp, setWhatsapp] = useState(null);
  const [verComoFica, setVerComoFica] = useState(false);
  const [previasLocais, setPreviasLocais] = useState({}); // mídia recém-anexada → link local (só para a pré-visualização)
  const campos = useRef({}); // índice do cartão → textarea (para inserir a variável no cursor)

  const carregarWhatsapp = () => api.get('/meu-whatsapp', { params: { numero: 1 } }).then((r) => setWhatsapp(r.data)).catch(() => setWhatsapp({ erro: true }));
  useEffect(() => {
    carregarWhatsapp();
    api.get('/primeira-mensagem').then((r) => { setEmps(r.data); if (r.data[0]) escolher(r.data[0]); }).catch(() => setEmps([]));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function escolher(e) {
    setSel(e); setAviso('');
    setItens(e.itens?.length ? e.itens.map((i) => ({ ...i })) : [NOVO()]);
    setSequencia(seq6(e.sequencia));
  }

  // 2ª a 7ª mensagem (só com o acompanhamento ligado). campo: 'texto' ou 'textoSemImagem'. Variável no ponto do cursor.
  const mudarSeq = (k, campo, valor) => setSequencia((s) => s.map((x, j) => (j === k ? { ...x, [campo]: valor } : x)));
  function inserirNaSequencia(k, v, campo = 'texto') {
    const el = campos.current[`s${k}${campo}`];
    const atual = sequencia[k]?.[campo] || '';
    const ini = el ? el.selectionStart ?? atual.length : atual.length;
    const fim = el ? el.selectionEnd ?? atual.length : atual.length;
    mudarSeq(k, campo, atual.slice(0, ini) + v + atual.slice(fim));
    requestAnimationFrame(() => { if (el) { el.focus(); el.setSelectionRange(ini + v.length, ini + v.length); } });
  }
  async function anexarNaSequencia(k, arquivo) {
    if (!arquivo) return;
    if (!/^image\//.test(arquivo.type)) { setAviso('Erro: na sequência, só imagem (JPG, PNG ou WEBP).'); return; }
    setAviso('Enviando imagem…');
    try {
      const r = await api.post(`/primeira-mensagem/${sel.id}/arquivo`, arquivo, { headers: { 'Content-Type': arquivo.type } });
      setPreviasLocais((p) => ({ ...p, [r.data.midiaCaminho]: URL.createObjectURL(arquivo) }));
      setSequencia((s) => s.map((x, j) => (j === k ? { ...x, midiaCaminho: r.data.midiaCaminho, mimetype: r.data.mimetype, nomeArquivo: arquivo.name } : x)));
      setAviso('');
    } catch (e) { setAviso(`Erro: ${e.response?.data?.erro || 'não foi possível enviar a imagem.'}`); }
  }
  const tirarImagem = (k) => setSequencia((s) => s.map((x, j) => { if (j !== k) return x; const { midiaCaminho, mimetype, nomeArquivo, ...resto } = x; return resto; }));

  const mudar = (i, campo, valor) => setItens((l) => l.map((x, k) => (k === i ? { ...x, [campo]: valor } : x)));
  const mover = (de, para) => setItens((l) => { if (para < 0 || para >= l.length || de === para) return l; const n = [...l]; const [x] = n.splice(de, 1); n.splice(para, 0, x); return n; });
  const remover = (i) => setItens((l) => (l.length > 1 ? l.filter((_, k) => k !== i) : [NOVO()]));

  // Insere a variável onde está o cursor (no texto ou na legenda) e devolve o cursor logo depois dela.
  function inserirVariavel(i, v) {
    const el = campos.current[i];
    const campo = itens[i].tipo === 'midia' ? 'legenda' : 'texto';
    const atual = itens[i][campo] || '';
    const ini = el ? el.selectionStart ?? atual.length : atual.length;
    const fim = el ? el.selectionEnd ?? atual.length : atual.length;
    mudar(i, campo, atual.slice(0, ini) + v + atual.slice(fim));
    requestAnimationFrame(() => { if (el) { el.focus(); el.setSelectionRange(ini + v.length, ini + v.length); } });
  }

  async function anexar(i, arquivo) {
    if (!arquivo) return;
    setAviso('Enviando arquivo…');
    try {
      const r = await api.post(`/primeira-mensagem/${sel.id}/arquivo`, arquivo, { headers: { 'Content-Type': arquivo.type } });
      setPreviasLocais((p) => ({ ...p, [r.data.midiaCaminho]: URL.createObjectURL(arquivo) }));
      setItens((l) => l.map((x, k) => (k === i ? { tipo: 'midia', midiaCaminho: r.data.midiaCaminho, mimetype: r.data.mimetype, nomeArquivo: arquivo.name, legenda: x.texto || x.legenda || '' } : x)));
      setAviso('');
    } catch (e) {
      setAviso(`Erro: ${e.response?.data?.erro || 'não foi possível enviar o arquivo.'}`);
    }
  }

  async function salvar() {
    setOcupado(true); setAviso('');
    try {
      const r = await api.put(`/primeira-mensagem/${sel.id}`, { itens: limpo(preenchidos(itens)), sequencia: seq6(sequencia) });
      const salvos = r.data.itens;
      const seqSalva = seq6(r.data.sequencia);
      setItens(salvos.length ? salvos.map((i) => ({ ...i })) : [NOVO()]);
      setSequencia(seqSalva);
      setEmps((es) => es.map((e) => (e.id === sel.id ? { ...e, itens: salvos, sequencia: seqSalva } : e)));
      setSel((s) => ({ ...s, itens: salvos, sequencia: seqSalva }));
      setAviso('Salvo.');
    } catch (e) { setAviso(`Erro: ${e.response?.data?.erro || 'não foi possível salvar.'}`); } finally { setOcupado(false); }
  }

  async function testar() {
    setOcupado(true); setAviso('Enviando teste para o seu WhatsApp…');
    try { const r = await api.post(`/primeira-mensagem/${sel.id}/teste`); setAviso(`Teste enviado: ${r.data.enviadas} mensagem(ns). Confira no seu WhatsApp.`); }
    catch (e) { setAviso(`Erro: ${e.response?.data?.erro || 'o teste não saiu.'}`); } finally { setOcupado(false); }
  }

  async function desconectar() {
    if (!window.confirm('Desconectar o seu WhatsApp do CRM? A primeira mensagem automática para de sair até você conectar de novo.')) return;
    try { await api.post('/meu-whatsapp/desconectar'); } catch { /* a faixa mostra o estado real abaixo */ }
    carregarWhatsapp();
  }

  const previa = useMemo(() => preenchidos(itens).map((i) => (i.tipo === 'midia' ? { ...i, midiaUrl: previasLocais[i.midiaCaminho] } : i)), [itens, previasLocais]);
  const dadosExemplo = { nomeLead: 'Maria Exemplo', corretor: usuario?.nome || '', empreendimento: sel?.nome || '', extras: sel?.variaveis || {} };
  const motivos = motivosDosBotoes({ itens, salvos: sel?.itens, whatsapp, ocupado, sequencia, sequenciaSalva: sel?.sequencia });

  if (emps === null) return <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Carregando…</p>;
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--text)' }}>Primeira mensagem</h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--text-tertiary)' }}>Enviada pelo seu WhatsApp quando um lead da campanha chega para você.</p>
      </div>

      {/* Faixa do WhatsApp */}
      <div className="card flex flex-wrap items-center justify-between gap-2 py-3" data-faixa-whatsapp>
        {!whatsapp ? <span className="text-sm" style={{ color: 'var(--text-muted)' }}>Consultando o WhatsApp…</span>
          : whatsapp.conectado ? (
            <>
              <span className="text-sm font-semibold flex items-center gap-2" style={{ color: 'var(--success)' }}>
                <i className="ti ti-brand-whatsapp text-[18px]" aria-hidden="true" />
                WhatsApp conectado{whatsapp.numero ? ` · ${formatarNumero(whatsapp.numero)}` : ''}
              </span>
              <button className="btn-secondary text-sm" onClick={desconectar}>Desconectar</button>
            </>
          ) : (
            <>
              <span className="text-sm font-semibold flex items-center gap-2" style={{ color: ERRO }}>
                <i className="ti ti-plug-connected-x text-[18px]" aria-hidden="true" />{whatsapp.erro ? 'WhatsApp indisponível agora' : 'WhatsApp desconectado'}
              </span>
              <Link to="/meu-whatsapp" className="btn-primary text-sm">Conectar</Link>
            </>
          )}
      </div>

      {!emps.length ? (
        <div className="card text-sm" style={{ color: 'var(--text-secondary)' }}>Nenhum empreendimento com campanha ativa para você agora.</div>
      ) : (
        <>
          {/* Celular: seletor no topo */}
          <select className="input w-full md:hidden" value={sel?.id || ''} onChange={(e) => escolher(emps.find((x) => x.id === e.target.value))} aria-label="Empreendimento">
            {emps.map((e) => <option key={e.id} value={e.id}>{e.nome}{e.teste ? ' (teste)' : ''} — {e.itens?.length ? 'Configurada' : 'Falta configurar'}</option>)}
          </select>

          <div className="grid gap-4 md:grid-cols-[200px_minmax(0,1fr)] xl:grid-cols-[200px_minmax(0,1fr)_300px] items-start">
            {/* Esquerda: empreendimentos */}
            <nav className="hidden md:block card p-2 space-y-1" aria-label="Empreendimentos com campanha ativa" data-lista-empreendimentos>
              {emps.map((e) => {
                const ativo = sel?.id === e.id; const ok = e.itens?.length > 0;
                return (
                  <button key={e.id} onClick={() => escolher(e)} aria-current={ativo ? 'true' : undefined}
                    className="w-full text-left rounded px-2.5 py-2 text-sm"
                    style={{ background: ativo ? 'rgba(var(--accent-rgb), 0.08)' : 'transparent', borderLeft: `2px solid ${ativo ? 'var(--accent)' : 'transparent'}` }}>
                    <span className="block font-medium truncate" style={{ color: 'var(--text)' }}>{e.nome}{e.teste ? ' (teste)' : ''}</span>
                    <span className="inline-block mt-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full"
                      style={ok ? { background: 'rgba(var(--success-rgb), 0.12)', color: 'var(--success)' } : { background: 'rgba(var(--warning-rgb), 0.14)', color: 'var(--warning)' }}>
                      {ok ? 'Configurada' : 'Falta configurar'}
                    </span>
                  </button>
                );
              })}
            </nav>

            {/* Centro: cartões e variáveis */}
            {sel && (
              <div className="space-y-3 min-w-0">
                <div className="rounded p-3 text-xs space-y-1" style={{ background: 'var(--surface-2)', border: '1px solid var(--border-color)', color: 'var(--text-secondary)' }} data-ajuda-variaveis>
                  <p className="font-semibold" style={{ color: 'var(--text)' }}>Variáveis (escreva exatamente assim, com as chaves)</p>
                  <p><code>{'{primeiro_nome}'}</code> vira o primeiro nome do lead: "Olá, {'{primeiro_nome}'}!" vira "Olá, Maria!".</p>
                  <p><code>{'{corretor}'}</code> vira o seu nome e <code>{'{empreendimento}'}</code>, o nome do empreendimento.</p>
                  <p>Se o nome do lead não servir (uma letra, número, emoji), {'{primeiro_nome}'} some sem deixar a frase estranha: "Olá, {'{primeiro_nome}'}!" vira "Olá!".</p>
                </div>

                {itens.map((it, i) => (
                  <div key={i} className="card p-3 space-y-2" data-cartao-mensagem
                    onDragOver={(ev) => ev.preventDefault()} onDrop={() => { if (arrastando !== null) mover(arrastando, i); setArrastando(null); }}
                    style={{ opacity: arrastando === i ? 0.5 : 1 }}>
                    <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                      <span draggable onDragStart={() => setArrastando(i)} onDragEnd={() => setArrastando(null)} className="cursor-move p-1 -m-1" title="Arraste para mudar a ordem" aria-label="Arrastar">
                        <i className="ti ti-grip-vertical text-[16px]" aria-hidden="true" />
                      </span>
                      <span className="font-semibold">Mensagem {i + 1}</span>
                      <span className="ml-auto flex items-center gap-2">
                        <button onClick={() => mover(i, i - 1)} disabled={i === 0} aria-label="Subir"><i className="ti ti-arrow-up" aria-hidden="true" /></button>
                        <button onClick={() => mover(i, i + 1)} disabled={i === itens.length - 1} aria-label="Descer"><i className="ti ti-arrow-down" aria-hidden="true" /></button>
                        <button onClick={() => remover(i)} aria-label="Excluir mensagem" title="Excluir"><i className="ti ti-trash text-[16px]" aria-hidden="true" /></button>
                      </span>
                    </div>
                    {it.tipo === 'midia' && (
                      <p className="text-xs flex items-center gap-1" style={{ color: 'var(--text-secondary)' }}>
                        <i className="ti ti-paperclip" aria-hidden="true" />{it.nomeArquivo || 'arquivo'}
                        <button className="ml-2 underline" onClick={() => setItens((l) => l.map((x, k) => (k === i ? { tipo: 'texto', texto: x.legenda || '' } : x)))}>tirar o anexo</button>
                      </p>
                    )}
                    <textarea ref={(el) => { campos.current[i] = el; }} className="input w-full" rows={it.tipo === 'midia' ? 2 : 4}
                      placeholder={it.tipo === 'midia' ? 'Legenda (opcional)' : 'Olá, {primeiro_nome}! Aqui é {corretor}…'}
                      value={(it.tipo === 'midia' ? it.legenda : it.texto) || ''} onChange={(e) => mudar(i, it.tipo === 'midia' ? 'legenda' : 'texto', e.target.value)} />
                    <div className="flex flex-wrap items-center gap-1">
                      {VARIAVEIS.map((v) => (
                        <button key={v} className="text-[11px] px-2 py-0.5 rounded" style={{ background: 'rgba(var(--ink-rgb), 0.06)', color: 'var(--text-secondary)' }}
                          onMouseDown={(e) => e.preventDefault()} onClick={() => inserirVariavel(i, v)}>{v}</button>
                      ))}
                      <label className="text-[11px] px-2 py-0.5 rounded cursor-pointer ml-auto" style={{ background: 'rgba(var(--ink-rgb), 0.06)', color: 'var(--text-secondary)' }}>
                        <i className="ti ti-paperclip mr-1" aria-hidden="true" />{it.tipo === 'midia' ? 'Trocar anexo' : 'Anexar imagem, vídeo ou PDF'}
                        <input type="file" accept={ACEITOS} className="hidden" onChange={(e) => anexar(i, e.target.files?.[0])} />
                      </label>
                    </div>
                  </div>
                ))}
                {itens.length < MAX && <button className="btn-secondary text-sm w-full" onClick={() => setItens((l) => [...l, NOVO()])}>+ Adicionar mensagem</button>}
                {whatsapp?.leituraAtiva && (
                  <div className="card p-3 space-y-3" data-sequencia>
                    <p className="font-semibold text-sm" style={{ color: 'var(--text)' }}>Se o cliente não responder: 2ª a 7ª mensagem</p>
                    <p className="text-xs" style={{ color: 'var(--text-tertiary)' }}>Depois da anterior: 2ª +1 dia, 3ª +1, 4ª +2, 5ª +3, 6ª +3, 7ª +4 (com sorteio de algumas horas), só das 08:00 às 22:00. Para se o cliente responder, se você mandar mensagem pelo celular ou se o lead mudar de estágio. Campo vazio = a sequência para ali.</p>
                    {sequencia.map((it, k) => (
                      <div key={k} className="space-y-1.5 pt-2" style={{ borderTop: k ? '1px solid var(--border-color)' : 'none' }} data-seq-item={k + 2}>
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>{k + 2}ª mensagem</label>
                          {it.midiaCaminho ? (
                            <span className="text-[11px] flex items-center gap-1" style={{ color: 'var(--text-secondary)' }}>
                              <i className="ti ti-photo" aria-hidden="true" />{it.nomeArquivo || 'imagem'}
                              <button className="underline ml-1" onClick={() => tirarImagem(k)}>tirar</button>
                            </span>
                          ) : (
                            <label className="text-[11px] px-2 py-0.5 rounded cursor-pointer" style={{ background: 'rgba(var(--ink-rgb), 0.06)', color: 'var(--text-secondary)' }}>
                              <i className="ti ti-photo mr-1" aria-hidden="true" />Anexar imagem
                              <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => anexarNaSequencia(k, e.target.files?.[0])} />
                            </label>
                          )}
                        </div>
                        <textarea ref={(el) => { campos.current[`s${k}texto`] = el; }} className="input w-full" rows={4} value={it.texto}
                          placeholder={it.midiaCaminho ? 'Texto (vai como legenda da imagem)' : ''} onChange={(e) => mudarSeq(k, 'texto', e.target.value)} />
                        <div className="flex flex-wrap gap-1">
                          {VARIAVEIS.map((v) => <button key={v} className="text-[11px] px-2 py-0.5 rounded" style={{ background: 'rgba(var(--ink-rgb), 0.06)', color: 'var(--text-secondary)' }} onMouseDown={(e) => e.preventDefault()} onClick={() => inserirNaSequencia(k, v)}>{v}</button>)}
                        </div>
                        {(it.midiaCaminho || it.textoSemImagem) && (
                          <div className="space-y-1">
                            <label className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Texto se a imagem não estiver disponível (opcional)</label>
                            <textarea ref={(el) => { campos.current[`s${k}textoSemImagem`] = el; }} className="input w-full" rows={3} value={it.textoSemImagem || ''} onChange={(e) => mudarSeq(k, 'textoSemImagem', e.target.value)} />
                          </div>
                        )}
                        {it.texto.trim() && (
                          <p className="text-[11px] whitespace-pre-line rounded p-2" style={{ background: 'var(--surface-2)', color: 'var(--text-secondary)' }} data-seq-previa>
                            {aplicarVariaveis(it.texto, dadosExemplo)}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
                <button className="btn-secondary text-sm w-full xl:hidden" onClick={() => setVerComoFica(true)}>Ver como fica</button>
              </div>
            )}

            {/* Direita: celular simulado */}
            <div className="hidden xl:block sticky top-4">
              <Celular mensagens={previa} dados={dadosExemplo} />
            </div>
          </div>

          {/* Rodapé fixo */}
          {sel && (
            <div className="sticky bottom-0 z-10 -mx-4 md:-mx-6 px-4 md:px-6 py-2 md:py-3 flex flex-wrap items-start gap-x-3 gap-y-1"
              style={{ background: 'var(--surface)', borderTop: '1px solid var(--border-color)' }} data-rodape-primeira-mensagem>
              <div className="flex flex-col flex-1 md:flex-none min-w-0">
                <button className="btn-primary w-full md:w-auto" onClick={salvar} disabled={Boolean(motivos.salvar)}>Salvar</button>
                {motivos.salvar && motivos.salvar !== 'Aguarde…' && <span className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>{motivos.salvar}</span>}
              </div>
              <div className="flex flex-col flex-1 md:flex-none min-w-0">
                <button className="btn-secondary w-full md:w-auto whitespace-nowrap" onClick={testar} disabled={Boolean(motivos.teste)}>Enviar teste para mim</button>
                {motivos.teste && motivos.teste !== 'Aguarde…' && <span className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }} data-motivo-teste>{motivos.teste}</span>}
              </div>
              {aviso && <p className="text-sm" style={{ color: aviso.startsWith('Erro') ? ERRO : 'var(--text-secondary)' }}>{aviso}</p>}
            </div>
          )}
        </>
      )}

      {verComoFica && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.55)' }} onClick={() => setVerComoFica(false)}>
          <div onClick={(e) => e.stopPropagation()} className="space-y-3">
            <Celular mensagens={previa} dados={dadosExemplo} />
            <button className="btn-secondary w-full" onClick={() => setVerComoFica(false)}>Fechar</button>
          </div>
        </div>
      )}
    </div>
  );
}
