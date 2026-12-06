// Taxa de atualização da base do corretor (Dashboard): barra com a %, atualizados/ativos, meta e quantos faltam.
// Lead atualizado = ação do corretor nos últimos 12 dias, ou chegou para ele há menos de 12 dias.
export default function TaxaAtualizacao({ taxa, grande = false }) {
  if (!taxa) return null;
  const { percentual, atualizados, ativos, meta, faltam } = taxa;
  const abaixo = percentual < meta;
  const cor = abaixo ? 'var(--erro, var(--accent-hover))' : 'var(--success)';
  return (
    <div className="space-y-1.5" data-taxa-atualizacao title="Leads com ação sua nos últimos 12 dias (comentário, ligação, WhatsApp, estágio, visita) ou que chegaram há menos de 12 dias.">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className={grande ? 'metric-label' : 'font-semibold'} style={grande ? undefined : { color: 'var(--text-secondary)' }}>Carteira atualizada</span>
        {!grande && <span className="font-bold text-sm" style={{ color: cor }}>{String(percentual).replace('.', ',')}%</span>}
      </div>
      {grande && <p className="metric-number" style={{ color: cor }} data-taxa-percentual>{String(percentual).replace('.', ',')}%</p>}
      <div className="h-2 rounded-full overflow-hidden relative" style={{ background: 'rgba(var(--ink-rgb), 0.08)' }} role="progressbar" aria-valuenow={percentual} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full" style={{ width: `${Math.min(100, percentual)}%`, background: cor }} />
        <div className="absolute top-0 bottom-0 w-0.5" style={{ left: `${meta}%`, background: 'var(--text-secondary)' }} aria-hidden="true" title={`Meta ${meta}%`} />
      </div>
      <p className={grande ? 'text-xs' : 'text-[11px]'} style={{ color: 'var(--text-tertiary)' }}>
        {atualizados}/{ativos} atualizados · meta {meta}% · {abaixo ? <strong style={{ color: cor }}>{faltam === 1 ? 'falta 1 lead' : `faltam ${faltam} leads`}</strong> : 'meta atingida'}
      </p>
    </div>
  );
}
