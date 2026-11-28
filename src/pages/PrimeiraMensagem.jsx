import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import PreviaWhatsapp from '../components/PreviaWhatsapp';

// Primeira mensagem por empreendimento (só os com campanha ativa que o corretor atende). Uma mensagem ou uma sequência
// reordenável; cada item é texto ou mídia (imagem, vídeo, PDF) com legenda opcional.
const MAX = 10;
const VARIAVEIS = ['{primeiro_nome}', '{corretor}', '{empreendimento}'];
const ACEITOS = 'image/jpeg,image/png,image/webp,video/mp4,application/pdf';
const ERRO = 'var(--erro, var(--accent-hover))';

export default function PrimeiraMensagem() {
  const { usuario } = useAuth();
  const [emps, setEmps] = useState(null);
  const [sel, setSel] = useState(null);
  const [itens, setItens] = useState([]);
  const [varias, setVarias] = useState(false);
  const [aviso, setAviso] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [arrastando, setArrastando] = useState(null);
  const [previasLocais, setPreviasLocais] = useState({}); // caminho da mídia → link local (só para a pré-visualização)

  useEffect(() => {
    api.get('/primeira-mensagem').then((r) => { setEmps(r.data); if (r.data[0]) escolher(r.data[0]); }).catch(() => setEmps([]));
  }, []);

  function escolher(e) {
    setSel(e); setAviso('');
    const lista = e.itens?.length ? e.itens : [{ tipo: 'texto', texto: '' }];
    setItens(lista.map((i) => ({ ...i })));
    setVarias(lista.length > 1);
  }

  const mudar = (i, campo, valor) => setItens((l) => l.map((x, k) => (k === i ? { ...x, [campo]: valor } : x)));
  const mover = (de, para) => setItens((l) => { if (para < 0 || para >= l.length) return l; const n = [...l]; const [x] = n.splice(de, 1); n.splice(para, 0, x); return n; });
  const remover = (i) => setItens((l) => (l.length > 1 ? l.filter((_, k) => k !== i) : [{ tipo: 'texto', texto: '' }]));
  const inserirVariavel = (i, v) => setItens((l) => l.map((x, k) => (k !== i ? x : x.tipo === 'texto' ? { ...x, texto: `${x.texto || ''}${v}` } : { ...x, legenda: `${x.legenda || ''}${v}` })));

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
      const lista = varias ? itens : itens.slice(0, 1);
      const r = await api.put(`/primeira-mensagem/${sel.id}`, { itens: lista });
      setItens(r.data.itens.length ? r.data.itens : [{ tipo: 'texto', texto: '' }]);
      setEmps((es) => es.map((e) => (e.id === sel.id ? { ...e, itens: r.data.itens } : e)));
      setAviso('Salvo.');
    } catch (e) { setAviso(`Erro: ${e.response?.data?.erro || 'não foi possível salvar.'}`); } finally { setOcupado(false); }
  }

  async function testar() {
    setOcupado(true); setAviso('Enviando teste para o seu WhatsApp…');
    try { const r = await api.post(`/primeira-mensagem/${sel.id}/teste`); setAviso(`Teste enviado: ${r.data.enviadas} mensagem(ns). Confira no seu WhatsApp.`); }
    catch (e) { setAviso(`Erro: ${e.response?.data?.erro || 'o teste não saiu.'}`); } finally { setOcupado(false); }
  }

  const visiveis = varias ? itens : itens.slice(0, 1);
  const previa = useMemo(() => visiveis.map((i) => (i.tipo === 'midia' ? { ...i, midiaUrl: previasLocais[i.midiaCaminho] } : i)).filter((i) => i.tipo === 'midia' || String(i.texto || '').trim()), [visiveis, previasLocais]);
  const dadosExemplo = { nomeLead: 'Maria Exemplo', corretor: usuario?.nome || '', empreendimento: sel?.nome || '' };

  if (emps === null) return <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Carregando…</p>;
  return (
    <div className="space-y-4 max-w-5xl">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text)' }}>Primeira mensagem</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-tertiary)' }}>Enviada pelo seu WhatsApp quando um lead da campanha chega para você.</p>
        </div>
        <Link to="/meu-whatsapp" className="btn-secondary text-sm">Meu WhatsApp</Link>
      </div>

      {!emps.length ? (
        <div className="card text-sm" style={{ color: 'var(--text-secondary)' }}>Nenhum empreendimento com campanha ativa para você agora.</div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2" role="tablist">
            {emps.map((e) => (
              <button key={e.id} role="tab" aria-selected={sel?.id === e.id} onClick={() => escolher(e)}
                className="text-sm px-3 py-1.5 rounded-full font-medium"
                style={sel?.id === e.id ? { background: 'var(--accent)', color: '#fff' } : { background: 'var(--surface)', color: 'var(--text-secondary)', border: '1px solid var(--border-color)' }}>
                {e.nome}{e.teste ? ' (teste)' : ''}{e.itens?.length ? ' ✓' : ''}
              </button>
            ))}
          </div>

          {sel && (
            <div className="grid md:grid-cols-2 gap-4">
              <div className="card space-y-3">
                <label className="flex items-center gap-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
                  <input type="checkbox" checked={varias} onChange={(e) => { setVarias(e.target.checked); if (e.target.checked && itens.length < 2) setItens((l) => [...l, { tipo: 'texto', texto: '' }]); }} />
                  Uso mais de uma mensagem de apresentação
                </label>
                {visiveis.map((it, i) => (
                  <div key={i} className="rounded p-2 space-y-2" draggable={varias}
                    onDragStart={() => setArrastando(i)} onDragOver={(ev) => ev.preventDefault()} onDrop={() => { if (arrastando !== null) mover(arrastando, i); setArrastando(null); }}
                    style={{ border: '1px solid var(--border-color)', background: 'var(--surface-2)', opacity: arrastando === i ? 0.5 : 1 }}>
                    <div className="flex items-center justify-between gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                      <span className="flex items-center gap-1">{varias && <i className="ti ti-grip-vertical cursor-move" aria-hidden="true" />}Mensagem {i + 1} · {it.tipo === 'midia' ? 'mídia' : 'texto'}</span>
                      {varias && (
                        <span className="flex gap-1">
                          <button onClick={() => mover(i, i - 1)} disabled={i === 0} aria-label="Subir"><i className="ti ti-arrow-up" aria-hidden="true" /></button>
                          <button onClick={() => mover(i, i + 1)} disabled={i === visiveis.length - 1} aria-label="Descer"><i className="ti ti-arrow-down" aria-hidden="true" /></button>
                          <button onClick={() => remover(i)} aria-label="Remover"><i className="ti ti-trash" aria-hidden="true" /></button>
                        </span>
                      )}
                    </div>
                    {it.tipo === 'midia' ? (
                      <>
                        <p className="text-xs flex items-center gap-1" style={{ color: 'var(--text-secondary)' }}><i className="ti ti-paperclip" aria-hidden="true" />{it.nomeArquivo || 'arquivo'}
                          <button className="ml-2 underline" onClick={() => mudar(i, 'tipo', 'texto')}>trocar por texto</button></p>
                        <textarea className="input w-full" rows={3} placeholder="Legenda (opcional)" value={it.legenda || ''} onChange={(e) => mudar(i, 'legenda', e.target.value)} />
                      </>
                    ) : (
                      <textarea className="input w-full" rows={4} placeholder="Olá, {primeiro_nome}! Aqui é {corretor}…" value={it.texto || ''} onChange={(e) => mudar(i, 'texto', e.target.value)} />
                    )}
                    <div className="flex flex-wrap items-center gap-1">
                      {VARIAVEIS.map((v) => <button key={v} className="text-[11px] px-2 py-0.5 rounded" style={{ background: 'rgba(var(--ink-rgb), 0.06)', color: 'var(--text-secondary)' }} onClick={() => inserirVariavel(i, v)}>{v}</button>)}
                      <label className="text-[11px] px-2 py-0.5 rounded cursor-pointer ml-auto" style={{ background: 'rgba(var(--ink-rgb), 0.06)', color: 'var(--text-secondary)' }}>
                        <i className="ti ti-photo mr-1" aria-hidden="true" />Anexar imagem, vídeo ou PDF
                        <input type="file" accept={ACEITOS} className="hidden" onChange={(e) => anexar(i, e.target.files?.[0])} />
                      </label>
                    </div>
                  </div>
                ))}
                {varias && itens.length < MAX && <button className="btn-secondary text-sm" onClick={() => setItens((l) => [...l, { tipo: 'texto', texto: '' }])}>+ Adicionar mensagem</button>}
                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{'{primeiro_nome}'} usa a primeira palavra do nome do lead. Se o nome não servir (uma letra, número, emoji), some sem deixar a frase estranha.</p>
                <div className="flex flex-wrap gap-2">
                  <button className="btn-primary" onClick={salvar} disabled={ocupado}>Salvar</button>
                  <button className="btn-secondary" onClick={testar} disabled={ocupado || !sel.itens?.length}>Enviar teste para mim</button>
                </div>
                {aviso && <p className="text-sm" style={{ color: aviso.startsWith('Erro') ? ERRO : 'var(--text-secondary)' }}>{aviso}</p>}
              </div>
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>Pré-visualização (lead de exemplo: Maria Exemplo)</p>
                <PreviaWhatsapp mensagens={previa} dados={dadosExemplo} />
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
