export const STYLE_ID = 'dsh-session-files'

export const CSS = `
.dsf-page{display:flex;flex-direction:column;height:100%;min-height:0;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:var(--dsh-content-font-size-secondary,13px);line-height:1.5}
.dsf-list{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;margin:0;padding:6px;list-style:none}
.dsf-item{margin:0;padding:0}
.dsf-row{box-sizing:border-box;display:flex;align-items:center;gap:10px;width:100%;min-width:0;padding:7px 10px;border:0;border-radius:var(--dsw-radius-md);background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
.dsf-row:disabled{cursor:default}
@media (hover:hover){.dsf-row:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}}
.dsf-row:active:not(:disabled){background:var(--dsw-alias-interactive-bg-active)}
.dsf-row:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:-2px}
.dsf-icon{flex:none;display:inline-flex}
.dsf-row:disabled .dsf-icon{opacity:.5}
.dsf-body{display:flex;flex:1;flex-direction:column;min-width:0}
.dsf-line{display:flex;align-items:baseline;gap:8px;min-width:0}
.dsf-name{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.dsf-row:disabled .dsf-name{color:var(--dsw-alias-label-tertiary);text-decoration:line-through}
.dsf-time{flex:none;color:var(--dsw-alias-label-tertiary);font:var(--dsw-font-xxs-12);font-variant-numeric:tabular-nums}
.dsf-note{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:var(--dsw-alias-label-secondary);font:var(--dsw-font-xxs-12)}
.dsf-state{display:flex;flex:1;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:24px;color:var(--dsw-alias-label-tertiary);text-align:center}
.dsf-state svg{color:var(--dsw-alias-label-caption)}
.dsf-retry{box-sizing:border-box;height:28px;padding:0 12px;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;cursor:pointer;box-shadow:inset 0 0 0 var(--dsh-hairline-width,.5px) var(--dsh-button-outline-color,var(--dsw-alias-border-l3))}
@media (hover:hover){.dsf-retry:hover{background:var(--dsw-alias-interactive-bg-hover)}}
@media (pointer:coarse){.dsf-row{padding:10px 12px;min-height:52px}.dsf-retry{height:40px;padding:0 16px;font-size:14px}}
`
