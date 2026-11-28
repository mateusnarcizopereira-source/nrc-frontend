import { aplicarVariaveis, tipoDaMidia } from '../utils/primeiraMensagem';

// Pré-visualização da primeira mensagem em balões estilo WhatsApp (mensagens enviadas, à direita, com o horário e o "lido").
// Só mostra: não envia nada. mensagens: [{ tipo: 'texto'|'midia', texto, midiaUrl, mimetype, nomeArquivo, legenda }].
// dados: { nomeLead, corretor, empreendimento } — o exemplo usado para preencher as variáveis.
const COR = { fundo: '#EFEAE2', balao: '#D9FDD3', texto: '#111B21', hora: '#667781', check: '#53BDEB', borda: 'rgba(0,0,0,0.06)' };

function Midia({ m }) {
  const tipo = tipoDaMidia(m.mimetype);
  if (tipo === 'imagem' && m.midiaUrl) return <img src={m.midiaUrl} alt="" className="rounded-md mb-1 max-h-56 w-full object-cover" />;
  if (tipo === 'video') {
    return (
      <div className="rounded-md mb-1 h-36 flex items-center justify-center" style={{ background: '#1f2c34' }} data-previa-video>
        <i className="ti ti-player-play-filled text-[34px]" style={{ color: '#fff' }} aria-hidden="true" />
      </div>
    );
  }
  return (
    <div className="rounded-md mb-1 px-2 py-2 flex items-center gap-2" style={{ background: 'rgba(0,0,0,0.05)' }} data-previa-documento>
      <i className="ti ti-file-type-pdf text-[26px]" style={{ color: '#C5221F' }} aria-hidden="true" />
      <span className="text-xs truncate" style={{ color: COR.texto }}>{m.nomeArquivo || 'documento.pdf'}</span>
    </div>
  );
}

export default function PreviaWhatsapp({ mensagens = [], dados = {}, hora = '10:42' }) {
  if (!mensagens.length) return <p className="text-xs" style={{ color: 'var(--text-tertiary)' }}>Nenhuma mensagem configurada.</p>;
  return (
    <div className="rounded-lg p-3 space-y-1.5" style={{ background: COR.fundo }} data-previa-whatsapp>
      {mensagens.map((m, i) => {
        const texto = m.tipo === 'texto' ? aplicarVariaveis(m.texto, dados) : (m.legenda ? aplicarVariaveis(m.legenda, dados) : '');
        return (
          <div key={i} className="flex justify-end">
            <div className="max-w-[85%] rounded-lg px-2 pt-1.5 pb-1 shadow-sm" style={{ background: COR.balao, border: `1px solid ${COR.borda}` }}>
              {m.tipo === 'midia' && <Midia m={m} />}
              {texto && <p className="text-[13.5px] whitespace-pre-wrap break-words" style={{ color: COR.texto }}>{texto}</p>}
              <p className="text-[10.5px] text-right mt-0.5 flex items-center justify-end gap-0.5" style={{ color: COR.hora }}>
                {hora}
                <i className="ti ti-checks text-[14px]" style={{ color: COR.check }} aria-hidden="true" />
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
