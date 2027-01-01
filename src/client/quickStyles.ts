export const QUICK_CSS = `
/* Rulekit quick entry · composer trigger follows the host theme; the dialog reuses the Spectrum flat dark workbench styles. */
.dsh-rk-qe-wrap { display: inline-flex; align-items: center; position: relative; flex: none; }
.dsh-rk-qe-trigger {
  box-sizing: border-box;
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 10px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, .35));
  border-radius: 10px;
  background: transparent;
  color: var(--dsw-alias-label-primary, #f3f4f7);
  font: inherit;
  font-family: var(--dsw-font-family, "Segoe UI", sans-serif);
  font-size: 12px;
  font-weight: 560;
  line-height: 18px;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color .14s ease, border-color .14s ease, color .14s ease;
}
.dsh-rk-qe-trigger:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, .12)); }
.dsh-rk-qe-trigger[aria-expanded="true"] {
  background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, .14));
  border-color: var(--dsw-alias-brand-primary, #8b94ff);
}
.dsh-rk-qe-trigger svg { display: block; flex: none; }
.dsh-rk-qe-trigger-label { display: inline-block; }
.dsh-rk-qe-trigger:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary, #8b94ff); outline-offset: 2px; }
.dsh-rk-qe-trigger, .dsh-rk-qe-trigger * { -webkit-tap-highlight-color: transparent; }

/* Wide modal: two independent workbench columns, no nested outer card. */
.dsh-rk-qe-backdrop { padding: calc(16px / var(--rk-zoom)); }
.dsh-rk-qe-modal {
  width: min(1120px, calc((100vw - 32px) / var(--rk-zoom)));
  height: min(760px, calc((100vh - 32px) / var(--rk-zoom)));
  height: min(760px, calc((100dvh - 32px) / var(--rk-zoom)));
  max-height: none;
  background: #0d0e11;
  container-type: inline-size;
}
.dsh-rk-qe-dialog-head {
  flex: none;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  padding: 15px 16px 13px 18px;
  border-bottom: 1px solid var(--rk-line-soft);
  background: #111316;
}
.dsh-rk-qe-heading { display: flex; align-items: flex-start; gap: 11px; min-width: 0; }
.dsh-rk-qe-heading .dsh-rk-title-icon { margin-top: 1px; }
.dsh-rk-qe-heading-text { min-width: 0; }
.dsh-rk-qe-heading h2 {
  margin: 0;
  color: var(--rk-text);
  font-size: 18px;
  font-weight: 650;
  line-height: 1.3;
  letter-spacing: -.015em;
}
.dsh-rk-qe-heading h2:focus, .dsh-rk-qe-heading h2:focus-visible { outline: none; }
.dsh-rk-qe-subtitle {
  margin: 4px 0 0;
  color: var(--rk-faint);
  font-size: 11.5px;
  line-height: 1.55;
  overflow-wrap: anywhere;
}
.dsh-rk-qe-head-tail { display: flex; align-items: center; gap: 8px; flex: none; }
.dsh-rk-qe-modal-body {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px 16px 14px;
  overflow: hidden;
}
.dsh-rk-qe-notices { flex: none; display: flex; flex-direction: column; gap: 7px; }
.dsh-rk-qe-notices .dsh-rk-alert {
  margin: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.dsh-rk-qe-notices .dsh-rk-alert > span { min-width: 0; overflow-wrap: anywhere; }
.dsh-rk-qe-notices .dsh-rk-btn { flex: none; min-height: 26px; padding: 2px 9px; font-size: 11.5px; }
.dsh-rk-qe-workbench { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; }
.dsh-rk-qe-workbench > .dsh-rk-two-col { flex: 1 1 auto; min-height: 0; max-height: none; }
.dsh-rk-qe-modal .dsh-rk-rulecard[draggable="false"], .dsh-rk-qe-modal .dsh-rk-rulecard.is-inherited { cursor: default; }
.dsh-rk-qe-empty-state { flex: 1 1 auto; min-height: 0; display: flex; }
.dsh-rk-qe-empty-state .dsh-rk-empty { width: 100%; }
.dsh-rk-qe-modal .dsh-rk-preview-loading { flex: 1 1 auto; }
.dsh-rk-qe-modal-foot {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 9px 14px 9px 18px;
  border-top: 1px solid var(--rk-line-soft);
  background: #0d0e11;
  color: var(--rk-faint);
  font-size: 11px;
  line-height: 1.5;
}
.dsh-rk-qe-foot-hint { flex: 1 1 auto; min-width: 0; }
.dsh-rk-qe-modal-foot .dsh-rk-btn { flex: none; }

/* Quick entry · AGENTS.md preview menu + stacked read-only preview */
.dsh-rk-qe-agents-menu {
  width: 300px;
  max-width: calc((100vw - 16px) / var(--rk-zoom));
  overflow-y: auto;
  overscroll-behavior: contain;
}
.dsh-rk-qe-agents-menu .dsh-rk-agents-menu-text { flex: 1 1 auto; }
.dsh-rk-qe-agents-menu .dsh-rk-agents-menu-text > span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsh-rk-qe-agents-menu .dsh-rk-agents-menu-text small { max-width: none; }
.dsh-rk-qe-agents-group {
  padding: 8px 9px 4px;
  margin-top: 4px;
  border-top: 1px solid #23262d;
  color: var(--rk-faint);
  font-size: 10.5px;
  font-weight: 600;
  line-height: 1.4;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dsh-rk-qe-agents-group:first-child { margin-top: 0; padding-top: 3px; border-top: 0; }
.dsh-rk-qep-backdrop { z-index: 4700; }
.dsh-rk-qep-modal {
  width: min(780px, calc((100vw - 32px) / var(--rk-zoom)));
  max-height: min(calc(88vh / var(--rk-zoom)), 840px);
  container-type: inline-size;
}
.dsh-rk-qep-body { min-height: 180px; }
.dsh-rk-qep-pane { display: flex; flex-direction: column; }
.dsh-rk-qep-pane .dsh-rk-mdpane-body { min-height: 120px; max-height: min(calc(56vh / var(--rk-zoom)), 600px); }

@media (max-width: 900px) {
  .dsh-rk-qe-modal {
    width: calc((100vw - 24px) / var(--rk-zoom));
    height: min(860px, calc((100vh - 24px) / var(--rk-zoom)));
    height: min(860px, calc((100dvh - 24px) / var(--rk-zoom)));
  }
}
@container (max-width: 900px) {
  .dsh-rk-qe-modal-body { overflow-y: auto; overscroll-behavior: contain; }
  .dsh-rk-qe-workbench { flex: none; }
  .dsh-rk-qe-workbench > .dsh-rk-two-col { flex: none; min-height: auto; height: auto; max-height: none; }
  .dsh-rk-qe-workbench .dsh-rk-stage, .dsh-rk-qe-workbench .dsh-rk-candidates { min-height: 320px; max-height: 520px; }
}
@media (max-width: 620px) {
  .dsh-rk-qe-backdrop { padding: calc(8px / var(--rk-zoom)); }
  .dsh-rk-qe-modal {
    width: calc((100vw - 16px) / var(--rk-zoom));
    height: min(860px, calc((100vh - 16px) / var(--rk-zoom)));
    height: min(860px, calc((100dvh - 16px) / var(--rk-zoom)));
  }
  .dsh-rk-qep-modal { width: calc((100vw - 16px) / var(--rk-zoom)); }
}
@container (max-width: 620px) {
  .dsh-rk-qe-dialog-head { padding: 13px 12px 11px 14px; gap: 8px; flex-wrap: wrap; }
  .dsh-rk-qe-head-tail { margin-left: auto; }
  .dsh-rk-qe-modal-body { padding: 10px 10px 12px; }
  .dsh-rk-qe-modal-foot { padding: 9px 12px; flex-wrap: wrap; }
  .dsh-rk-qe-foot-hint { flex-basis: 100%; }
  .dsh-rk-qep-modal .dsh-rk-agents-head { flex-wrap: nowrap; }
  .dsh-rk-qep-modal .dsh-rk-agents-head-actions { width: auto; justify-content: flex-end; }
}
@media (prefers-reduced-motion: reduce) {
  .dsh-rk-qe-trigger { transition: none; }
}
`
