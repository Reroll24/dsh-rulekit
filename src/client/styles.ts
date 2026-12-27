export const CSS = `
.dsh-rk-root, .dsh-rk-portal {
  --rk-bg: var(--dsw-alias-bg-base, #16171a);
  --rk-card: var(--dsw-alias-bg-layer-1, #1e2025);
  --rk-inset: var(--dsw-alias-bg-layer-2, #262930);
  --rk-text: var(--dsw-alias-label-primary, #f3f4f6);
  --rk-sub: var(--dsw-alias-label-secondary, #a9adb7);
  --rk-faint: var(--dsw-alias-label-tertiary, #7e838e);
  --rk-line: var(--dsw-alias-border-l2, rgba(255,255,255,.09));
  --rk-line-strong: var(--dsw-alias-border-l3, rgba(255,255,255,.15));
  --rk-brand: var(--dsw-alias-brand-primary, #6f8fff);
  --rk-good: var(--dsw-alias-state-success-primary, #4dcc9a);
  --rk-warn: var(--dsw-alias-state-warn-primary, #e6b450);
  --rk-bad: var(--dsw-alias-state-error-primary, #ef7474);
  color: var(--rk-text);
  font-family: inherit;
  font-size: 13px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}
.dsh-rk-root {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  background: var(--rk-bg);
}
.dsh-rk-root *, .dsh-rk-root *::before, .dsh-rk-root *::after,
.dsh-rk-portal *, .dsh-rk-portal *::before, .dsh-rk-portal *::after { box-sizing: border-box; }
.dsh-rk-root [hidden] { display: none !important; }
.dsh-rk-root button, .dsh-rk-root input, .dsh-rk-root textarea, .dsh-rk-root select,
.dsh-rk-portal button, .dsh-rk-portal input, .dsh-rk-portal textarea, .dsh-rk-portal select { font: inherit; color: inherit; }
.dsh-rk-root button, .dsh-rk-portal button { cursor: pointer; }
.dsh-rk-root button:disabled, .dsh-rk-portal button:disabled { cursor: default; }
.dsh-rk-root select option { background: var(--rk-inset); color: var(--rk-text); }
.dsh-rk-root :focus-visible, .dsh-rk-portal :focus-visible { outline: 2px solid var(--rk-brand); outline-offset: 2px; }
.dsh-rk-root ::-webkit-scrollbar, .dsh-rk-portal ::-webkit-scrollbar { width: 8px; height: 8px; }
.dsh-rk-root ::-webkit-scrollbar-thumb, .dsh-rk-portal ::-webkit-scrollbar-thumb { background: color-mix(in srgb, var(--rk-sub) 24%, transparent); border-radius: 999px; border: 2px solid transparent; background-clip: padding-box; }
.dsh-rk-root ::-webkit-scrollbar-track, .dsh-rk-portal ::-webkit-scrollbar-track { background: transparent; }

.dsh-rk-pagehead { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 24px 20px 16px; flex: none; }
.dsh-rk-title-wrap { display: flex; align-items: center; gap: 10px; min-width: 0; }
.dsh-rk-title-icon { display: inline-flex; color: var(--rk-brand); }
.dsh-rk-pagehead h1 { margin: 0; font-size: 24px; line-height: 1.25; font-weight: 650; letter-spacing: -.02em; }
.dsh-rk-segment { position: relative; display: grid; grid-template-columns: 1fr 1fr; width: 188px; padding: 4px; border-radius: 12px; background: var(--rk-card); border: 1px solid var(--rk-line); flex: none; }
.dsh-rk-segment-thumb { position: absolute; top: 4px; bottom: 4px; left: 4px; width: calc(50% - 4px); border-radius: 9px; background: var(--rk-inset); border: 1px solid var(--rk-line); box-shadow: 0 2px 7px color-mix(in srgb, var(--rk-text) 9%, transparent); transition: transform .24s cubic-bezier(.22,.8,.3,1); }
.dsh-rk-segment-thumb[data-page="library"] { transform: translateX(100%); }
.dsh-rk-segment button { position: relative; z-index: 1; appearance: none; border: 0; background: transparent; padding: 7px 12px; border-radius: 9px; color: var(--rk-sub); font-size: 13px; font-weight: 550; transition: color .2s; }
.dsh-rk-segment button.is-active { color: var(--rk-text); }

.dsh-rk-view { display: flex; flex-direction: column; flex: 1 1 auto; min-height: 0; overflow: hidden; }
.dsh-rk-workarea { flex: 1 1 auto; min-height: 0; padding: 0 18px 18px; display: flex; flex-direction: column; gap: 12px; overflow: hidden; }
.dsh-rk-loading, .dsh-rk-fatal { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; color: var(--rk-sub); padding: 32px; text-align: center; }
.dsh-rk-fatal h2 { margin: 0; color: var(--rk-text); font-size: 18px; }
.dsh-rk-fatal p { margin: 0; max-width: 520px; overflow-wrap: anywhere; }

.dsh-rk-spinner { display: inline-block; width: 15px; height: 15px; border-radius: 50%; border: 2px solid color-mix(in srgb, var(--rk-brand) 22%, transparent); border-top-color: var(--rk-brand); animation: dsh-rk-spin .8s linear infinite; flex: none; }
.dsh-rk-spinner.is-small { width: 11px; height: 11px; border-width: 1.5px; }
@keyframes dsh-rk-spin { to { transform: rotate(360deg); } }

.dsh-rk-btn { appearance: none; display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 34px; padding: 6px 13px; border-radius: 9px; border: 1px solid var(--rk-line); background: var(--rk-inset); color: var(--rk-text); font-weight: 550; white-space: nowrap; transition: background-color .16s, border-color .16s, color .16s, transform .12s, opacity .16s; }
.dsh-rk-btn:hover:not(:disabled) { background: color-mix(in srgb, var(--rk-inset) 76%, var(--rk-text) 7%); border-color: var(--rk-line-strong); }
.dsh-rk-btn:active:not(:disabled) { transform: translateY(1px); }
.dsh-rk-btn:disabled { opacity: .45; }
.dsh-rk-btn.is-primary { background: var(--dsw-alias-button-primary-fill, var(--rk-brand)); color: var(--dsw-alias-label-primary-foreground, #11131a); border-color: transparent; font-weight: 650; }
.dsh-rk-btn.is-primary:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-button-primary-fill, var(--rk-brand)) 88%, var(--rk-text)); border-color: transparent; }
.dsh-rk-btn.is-ghost { background: transparent; border-color: transparent; color: var(--rk-sub); }
.dsh-rk-btn.is-ghost:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover, color-mix(in srgb, var(--rk-text) 7%, transparent)); color: var(--rk-text); }
.dsh-rk-btn.is-danger { background: var(--rk-bad); color: var(--dsw-alias-label-primary-foreground, #16171a); border-color: transparent; font-weight: 650; }
.dsh-rk-btn.is-danger:hover:not(:disabled) { background: color-mix(in srgb, var(--rk-bad) 86%, var(--rk-text)); }
.dsh-rk-btn.is-danger-ghost { background: transparent; border-color: transparent; color: var(--rk-bad); }
.dsh-rk-btn.is-danger-ghost:hover:not(:disabled) { background: color-mix(in srgb, var(--rk-bad) 11%, transparent); border-color: color-mix(in srgb, var(--rk-bad) 32%, transparent); color: var(--rk-bad); }
.dsh-rk-btn.is-small { min-height: 27px; padding: 3px 9px; font-size: 12px; border-radius: 7px; }
.dsh-rk-btn.is-add { background: color-mix(in srgb, var(--rk-brand) 11%, transparent); border-color: color-mix(in srgb, var(--rk-brand) 26%, transparent); color: var(--rk-brand); }
.dsh-rk-btn.is-add:hover:not(:disabled) { background: color-mix(in srgb, var(--rk-brand) 19%, transparent); border-color: color-mix(in srgb, var(--rk-brand) 44%, transparent); }
.dsh-rk-icon-btn { appearance: none; border: 0; background: transparent; color: var(--rk-sub); width: 27px; height: 27px; border-radius: 7px; display: inline-flex; align-items: center; justify-content: center; flex: none; padding: 0; transition: background-color .15s, color .15s; }
.dsh-rk-icon-btn:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover, color-mix(in srgb, var(--rk-text) 8%, transparent)); color: var(--rk-text); }
.dsh-rk-icon-btn.is-danger:hover:not(:disabled) { color: var(--rk-bad); background: color-mix(in srgb, var(--rk-bad) 12%, transparent); }
.dsh-rk-icon-btn:disabled { opacity: .4; }

.dsh-rk-card { background: var(--rk-card); border: 1px solid var(--rk-line); border-radius: 14px; min-width: 0; min-height: 0; box-shadow: 0 1px 0 color-mix(in srgb, var(--rk-text) 3%, transparent) inset; }
.dsh-rk-card-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; padding: 15px 16px 11px; flex: none; }
.dsh-rk-card-head h2 { margin: 0; font-size: 14px; font-weight: 650; display: flex; align-items: center; gap: 8px; line-height: 1.4; }
.dsh-rk-card-head p { margin: 4px 0 0; color: var(--rk-faint); font-size: 11.5px; line-height: 1.5; }
.dsh-rk-count { display: inline-flex; align-items: center; justify-content: center; min-width: 22px; height: 19px; padding: 0 6px; border-radius: 999px; background: var(--rk-inset); border: 1px solid var(--rk-line); color: var(--rk-sub); font-size: 11px; font-weight: 600; font-variant-numeric: tabular-nums; }
.dsh-rk-count.is-mini { min-width: 18px; height: 17px; font-size: 10px; padding: 0 5px; }
.dsh-rk-stat-pill { flex: none; display: inline-flex; align-items: center; padding: 4px 10px; border-radius: 999px; border: 1px solid var(--rk-line); background: color-mix(in srgb, var(--rk-inset) 68%, transparent); color: var(--rk-sub); font-size: 11px; white-space: nowrap; }

/* toolbar */
.dsh-rk-toolbar { flex: none; min-height: 50px; display: flex; align-items: center; gap: 12px; background: var(--rk-card); border: 1px solid var(--rk-line); border-radius: 13px; padding: 7px 10px 7px 15px; flex-wrap: wrap; }
.dsh-rk-toolbar-label { font-weight: 600; white-space: nowrap; font-size: 13px; }
.dsh-rk-toolbar-flow { display: flex; align-items: center; gap: 7px; min-width: 0; flex: 1 1 auto; flex-wrap: wrap; }
.dsh-rk-select-wrap { position: relative; display: inline-flex; align-items: center; gap: 6px; min-width: 0; height: 34px; padding: 0 8px 0 9px; border-radius: 9px; border: 1px solid var(--rk-line); background: var(--rk-inset); color: var(--rk-text); }
.dsh-rk-select-wrap:hover { border-color: var(--rk-line-strong); }
.dsh-rk-select-wrap select { appearance: none; background: transparent; border: 0; outline: 0; padding: 0 18px 0 0; max-width: 230px; height: 100%; font-weight: 550; cursor: pointer; text-overflow: ellipsis; }
.dsh-rk-select-wrap select:disabled { opacity: .8; cursor: default; }
.dsh-rk-select-icon { color: var(--rk-sub); display: inline-flex; }
.dsh-rk-select-icon.is-file { color: var(--rk-good); }
.dsh-rk-select-caption { color: var(--rk-faint); font-size: 11px; white-space: nowrap; }
.dsh-rk-select-caret { position: absolute; right: 7px; pointer-events: none; color: var(--rk-faint); }
.dsh-rk-flow-arrow { color: var(--rk-faint); display: inline-flex; flex: none; }
.dsh-rk-filecount { color: var(--rk-faint); font-size: 11px; white-space: nowrap; padding-left: 2px; }
.dsh-rk-toolbar-tail { display: flex; align-items: center; gap: 8px; margin-left: auto; flex-wrap: wrap; justify-content: flex-end; }
.dsh-rk-write-status { display: inline-flex; align-items: center; gap: 6px; min-height: 32px; padding: 5px 11px; border-radius: 999px; border: 1px solid var(--rk-line); background: var(--rk-inset); font-size: 12px; font-weight: 600; white-space: nowrap; }
.dsh-rk-write-status.is-ok { color: var(--rk-good); border-color: color-mix(in srgb, var(--rk-good) 28%, var(--rk-line)); background: color-mix(in srgb, var(--rk-good) 8%, var(--rk-inset)); }
.dsh-rk-write-status.is-working { color: var(--rk-brand); border-color: color-mix(in srgb, var(--rk-brand) 30%, var(--rk-line)); }
.dsh-rk-write-status.is-error { color: var(--rk-bad); border-color: color-mix(in srgb, var(--rk-bad) 32%, var(--rk-line)); background: color-mix(in srgb, var(--rk-bad) 8%, var(--rk-inset)); }
.dsh-rk-write-status.is-idle { color: var(--rk-sub); }
.dsh-rk-write-dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; display: inline-block; }
.dsh-rk-write-detail { color: var(--rk-bad); font-size: 11px; max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* page one */
.dsh-rk-two-col { flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: minmax(0, .95fr) minmax(0, 1.05fr); gap: 12px; }
.dsh-rk-stage, .dsh-rk-candidates { display: flex; flex-direction: column; overflow: hidden; transition: border-color .18s, box-shadow .18s, background-color .18s; }
.dsh-rk-stage.is-dragover { border-color: color-mix(in srgb, var(--rk-brand) 58%, var(--rk-line)); background: color-mix(in srgb, var(--rk-brand) 5%, var(--rk-card)); box-shadow: 0 0 0 3px color-mix(in srgb, var(--rk-brand) 10%, transparent); }
.dsh-rk-stage-scroll, .dsh-rk-candidate-scroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 0 12px 14px; display: flex; flex-direction: column; gap: 8px; overscroll-behavior: contain; }
.dsh-rk-stage-scroll { gap: 12px; }
.dsh-rk-stage-group { display: flex; flex-direction: column; gap: 8px; }
.dsh-rk-group-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 2px 3px 0; flex-wrap: wrap; }
.dsh-rk-group-title { display: inline-flex; align-items: center; gap: 6px; color: var(--rk-sub); font-size: 11.5px; font-weight: 600; }
.dsh-rk-group-head small { color: var(--rk-faint); font-size: 10.5px; }
.dsh-rk-group-dot { width: 6px; height: 6px; border-radius: 50%; display: inline-block; flex: none; }
.dsh-rk-group-dot.is-blue { background: var(--rk-brand); box-shadow: 0 0 0 3px color-mix(in srgb, var(--rk-brand) 14%, transparent); }
.dsh-rk-group-dot.is-green { background: var(--rk-good); box-shadow: 0 0 0 3px color-mix(in srgb, var(--rk-good) 13%, transparent); }
.dsh-rk-mini-badge { margin-left: 4px; padding: 1px 6px; border-radius: 999px; border: 1px solid color-mix(in srgb, var(--rk-brand) 26%, var(--rk-line)); background: color-mix(in srgb, var(--rk-brand) 9%, transparent); color: var(--rk-brand); font-size: 10px; font-weight: 550; }
.dsh-rk-group-empty { margin: 0; padding: 11px 12px; border: 1px dashed var(--rk-line); border-radius: 10px; color: var(--rk-faint); font-size: 11.5px; text-align: center; }

.dsh-rk-rulecard { position: relative; display: flex; align-items: stretch; gap: 10px; min-width: 0; background: var(--rk-inset); border: 1px solid color-mix(in srgb, var(--rk-line) 72%, transparent); border-radius: 11px; padding: 11px 12px; transition: border-color .17s, background-color .17s, transform .18s, box-shadow .18s, opacity .18s; outline: none; }
.dsh-rk-rulecard:hover { border-color: var(--rk-line-strong); background: color-mix(in srgb, var(--rk-inset) 92%, var(--rk-text) 4%); }
.dsh-rk-rulecard:focus-visible { border-color: var(--rk-brand); box-shadow: 0 0 0 2px color-mix(in srgb, var(--rk-brand) 18%, transparent); }
.dsh-rk-rulecard.is-inherited { background: color-mix(in srgb, var(--rk-inset) 93%, var(--rk-brand) 7%); border-color: color-mix(in srgb, var(--rk-brand) 13%, var(--rk-line)); cursor: pointer; }
.dsh-rk-rulecard.is-local { cursor: pointer; }
.dsh-rk-rulecard.is-local.is-paused { opacity: .58; filter: saturate(.6); }
.dsh-rk-rulecard.is-candidate { cursor: grab; padding-left: 7px; }
.dsh-rk-rulecard.is-candidate:active { cursor: grabbing; }
.dsh-rk-rulecard.is-candidate.is-dragging { opacity: .5; transform: scale(.985); border-color: var(--rk-brand); box-shadow: 0 8px 20px color-mix(in srgb, var(--rk-text) 12%, transparent); }
.dsh-rk-rulecard-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.dsh-rk-rulecard-title { display: flex; align-items: center; gap: 7px; min-width: 0; }
.dsh-rk-rulecard-title h3 { margin: 0; font-size: 13px; font-weight: 650; line-height: 1.45; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
.dsh-rk-rulecard-summary { margin: 0; color: var(--rk-sub); font-size: 12px; line-height: 1.55; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow-wrap: anywhere; }
.dsh-rk-rulecard-side { flex: none; display: flex; flex-direction: column; align-items: flex-end; justify-content: space-between; gap: 8px; }
.dsh-rk-rulecard-controls { display: flex; align-items: center; gap: 6px; }
.dsh-rk-card-state { display: inline-flex; align-items: center; gap: 5px; font-size: 10.5px; color: var(--rk-sub); white-space: nowrap; }
.dsh-rk-card-state i { width: 5px; height: 5px; border-radius: 50%; background: var(--rk-sub); display: inline-block; }
.dsh-rk-card-state.is-on { color: var(--rk-good); }
.dsh-rk-card-state.is-on i { background: var(--rk-good); box-shadow: 0 0 0 2.5px color-mix(in srgb, var(--rk-good) 14%, transparent); }
.dsh-rk-card-meta { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-top: 2px; }
.dsh-rk-badge { display: inline-flex; align-items: center; padding: 1px 7px; border-radius: 999px; font-size: 10px; font-weight: 600; line-height: 1.7; white-space: nowrap; }
.dsh-rk-badge.is-inherit { color: var(--rk-brand); background: color-mix(in srgb, var(--rk-brand) 11%, transparent); border: 1px solid color-mix(in srgb, var(--rk-brand) 24%, transparent); }
.dsh-rk-badge.is-success { color: var(--rk-good); background: color-mix(in srgb, var(--rk-good) 10%, transparent); border: 1px solid color-mix(in srgb, var(--rk-good) 24%, transparent); }
.dsh-rk-pill { display: inline-flex; align-items: center; max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding: 1px 8px; border-radius: 999px; font-size: 10.5px; font-weight: 600; line-height: 1.65; color: var(--rk-brand); background: color-mix(in srgb, var(--rk-brand) 12%, transparent); border: 1px solid color-mix(in srgb, var(--rk-brand) 22%, transparent); }
.dsh-rk-pill.is-muted { color: var(--rk-sub); background: var(--rk-inset); border-color: var(--rk-line); }
.dsh-rk-cat-tone-1 { color: var(--rk-good); background: color-mix(in srgb, var(--rk-good) 11%, transparent); border-color: color-mix(in srgb, var(--rk-good) 23%, transparent); }
.dsh-rk-cat-tone-2 { color: var(--rk-warn); background: color-mix(in srgb, var(--rk-warn) 11%, transparent); border-color: color-mix(in srgb, var(--rk-warn) 23%, transparent); }
.dsh-rk-cat-tone-3 { color: var(--dsw-alias-state-business-primary, var(--rk-brand)); background: color-mix(in srgb, var(--dsw-alias-state-business-primary, var(--rk-brand)) 11%, transparent); border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary, var(--rk-brand)) 23%, transparent); }
.dsh-rk-cat-tone-4 { color: var(--dsw-alias-state-error-primary, var(--rk-bad)); background: color-mix(in srgb, var(--rk-bad) 9%, transparent); border-color: color-mix(in srgb, var(--rk-bad) 20%, transparent); }
.dsh-rk-tags { display: inline-flex; align-items: center; gap: 5px; flex-wrap: wrap; min-width: 0; }
.dsh-rk-tag { display: inline-flex; align-items: center; gap: 4px; color: var(--rk-faint); font-size: 10.5px; white-space: nowrap; }
.dsh-rk-tag i { width: 4px; height: 4px; border-radius: 50%; background: currentColor; opacity: .8; }
.dsh-rk-tag-more { color: var(--rk-faint); font-size: 10px; }
.dsh-rk-grip { flex: none; width: 16px; display: inline-flex; align-items: center; justify-content: center; color: var(--rk-faint); opacity: .7; margin-left: -2px; }
.dsh-rk-rulecard:hover .dsh-rk-grip { opacity: 1; color: var(--rk-sub); }
.dsh-rk-remove-btn { appearance: none; width: 23px; height: 23px; border-radius: 6px; border: 1px solid transparent; background: transparent; color: var(--rk-faint); display: inline-flex; align-items: center; justify-content: center; padding: 0; transition: background-color .15s, color .15s, border-color .15s; }
.dsh-rk-remove-btn:hover:not(:disabled) { color: var(--rk-bad); background: color-mix(in srgb, var(--rk-bad) 10%, transparent); border-color: color-mix(in srgb, var(--rk-bad) 20%, transparent); }
.dsh-rk-switch { appearance: none; position: relative; width: 34px; height: 19px; border-radius: 999px; border: 1px solid var(--rk-line); background: color-mix(in srgb, var(--rk-sub) 25%, transparent); padding: 0; transition: background-color .2s, border-color .2s, box-shadow .2s; flex: none; }
.dsh-rk-switch-knob { position: absolute; top: 2px; left: 2px; width: 13px; height: 13px; border-radius: 50%; background: var(--rk-sub); box-shadow: 0 1px 2px color-mix(in srgb, #000 24%, transparent); transition: transform .2s cubic-bezier(.22,.8,.3,1), background-color .2s; }
.dsh-rk-switch.is-on { background: var(--rk-brand); border-color: transparent; }
.dsh-rk-switch.is-on .dsh-rk-switch-knob { transform: translateX(15px); background: var(--dsw-alias-label-primary-foreground, #fff); }
.dsh-rk-switch:disabled { opacity: .5; }
.dsh-rk-drop-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; min-height: 130px; border: 1px dashed var(--rk-line-strong); border-radius: 11px; color: var(--rk-faint); font-size: 12px; text-align: center; padding: 16px; background: color-mix(in srgb, var(--rk-inset) 36%, transparent); }
.dsh-rk-drop-icon { width: 34px; height: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center; background: color-mix(in srgb, var(--rk-brand) 10%, transparent); color: var(--rk-brand); }

.dsh-rk-filters { display: flex; align-items: center; gap: 8px; padding: 0 14px; flex: none; }
.dsh-rk-search { flex: 1; min-width: 0; height: 34px; display: flex; align-items: center; gap: 7px; border-radius: 9px; border: 1px solid var(--rk-line); background: var(--rk-inset); padding: 0 9px; color: var(--rk-faint); transition: border-color .16s; }
.dsh-rk-search:focus-within { border-color: color-mix(in srgb, var(--rk-brand) 55%, var(--rk-line)); }
.dsh-rk-search input { appearance: none; flex: 1; min-width: 0; height: 100%; background: transparent; border: 0; outline: 0; color: var(--rk-text); padding: 0; font-size: 12px; }
.dsh-rk-search input::placeholder { color: var(--rk-faint); }
.dsh-rk-search input::-webkit-search-cancel-button { display: none; }
.dsh-rk-search-clear { appearance: none; border: 0; background: transparent; color: var(--rk-faint); width: 20px; height: 20px; padding: 0; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; }
.dsh-rk-search-clear:hover { color: var(--rk-text); background: color-mix(in srgb, var(--rk-text) 8%, transparent); }
.dsh-rk-select-wrap.is-tag-filter { height: 34px; flex: none; }
.dsh-rk-select-wrap.is-tag-filter select { max-width: 130px; font-size: 12px; padding-right: 14px; }
.dsh-rk-cat-filters { display: flex; gap: 6px; flex-wrap: wrap; padding: 10px 14px 11px; flex: none; }
.dsh-rk-filter-chip { appearance: none; border: 1px solid var(--rk-line); background: transparent; color: var(--rk-sub); padding: 3px 10px; border-radius: 999px; font-size: 11px; line-height: 1.55; white-space: nowrap; transition: background-color .15s, color .15s, border-color .15s; }
.dsh-rk-filter-chip:hover { color: var(--rk-text); border-color: var(--rk-line-strong); }
.dsh-rk-filter-chip.is-active { background: var(--rk-text); color: var(--rk-bg); border-color: transparent; font-weight: 600; }

.dsh-rk-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; padding: 34px 20px; text-align: center; color: var(--rk-sub); flex: 1; }
.dsh-rk-empty-mark { width: 42px; height: 42px; border-radius: 12px; background: var(--rk-inset); border: 1px solid var(--rk-line); display: flex; align-items: center; justify-content: center; color: var(--rk-faint); }
.dsh-rk-empty-title { font-weight: 600; color: var(--rk-sub); }
.dsh-rk-empty-hint { color: var(--rk-faint); font-size: 11.5px; max-width: 300px; }

/* status colors */
.dsh-rk-status-dot { width: 6px; height: 6px; border-radius: 50%; display: inline-block; flex: none; background: var(--rk-faint); }
.dsh-rk-status-dot.is-active { background: var(--rk-good); }
.dsh-rk-status-dot.is-disabled { background: var(--rk-warn); }
.dsh-rk-status-dot.is-archived { background: var(--dsw-alias-label-tertiary, var(--rk-faint)); }
.dsh-rk-status-dot.is-deleted { background: var(--rk-bad); }
.dsh-rk-status-inline { display: inline-flex; align-items: center; gap: 5px; font-size: 10.5px; color: var(--rk-sub); white-space: nowrap; }
.dsh-rk-status-inline i { width: 5px; height: 5px; border-radius: 50%; background: currentColor; display: inline-block; }
.dsh-rk-status-inline.is-active { color: var(--rk-good); }
.dsh-rk-status-inline.is-disabled { color: var(--rk-warn); }
.dsh-rk-status-inline.is-archived { color: var(--rk-faint); }
.dsh-rk-status-inline.is-deleted { color: var(--rk-bad); }

/* popover, modal, toast */
.dsh-rk-popover { position: fixed; z-index: 4200; max-height: min(78vh, 560px); display: flex; flex-direction: column; background: var(--rk-card); color: var(--rk-text); border: 1px solid var(--rk-line-strong); border-radius: 14px; box-shadow: 0 18px 48px color-mix(in srgb, #000 38%, transparent), 0 1px 0 color-mix(in srgb, var(--rk-text) 5%, transparent) inset; padding: 15px 16px 13px; animation: dsh-rk-pop .17s ease-out; }
.dsh-rk-popover-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.dsh-rk-popover-kicker { display: flex; align-items: center; gap: 8px; min-width: 0; flex-wrap: wrap; }
.dsh-rk-popover h2 { margin: 9px 0 6px; font-size: 17px; line-height: 1.35; font-weight: 650; overflow-wrap: anywhere; }
.dsh-rk-popover-meta { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.dsh-rk-muted { color: var(--rk-faint); font-size: 11.5px; }
.dsh-rk-popover-section { margin-top: 13px; min-height: 0; }
.dsh-rk-popover-section h3 { margin: 0 0 6px; color: var(--rk-sub); font-size: 11px; font-weight: 600; letter-spacing: .02em; }
.dsh-rk-popover-body { max-height: 190px; overflow-y: auto; white-space: pre-wrap; overflow-wrap: anywhere; color: var(--rk-sub); font-size: 12px; line-height: 1.65; padding: 9px 10px; background: var(--rk-inset); border: 1px solid var(--rk-line); border-radius: 9px; }
.dsh-rk-usage-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 5px; color: var(--rk-sub); font-size: 11.5px; }
.dsh-rk-usage-list li span { display: block; color: var(--rk-faint); font-size: 10.5px; padding-left: 12px; overflow-wrap: anywhere; }
.dsh-rk-popover-foot { display: flex; justify-content: flex-end; margin-top: 14px; padding-top: 11px; border-top: 1px solid var(--rk-line); flex: none; }
@keyframes dsh-rk-pop { from { opacity: 0; transform: translateY(5px) scale(.985); } to { opacity: 1; transform: none; } }

.dsh-rk-modal-backdrop { position: fixed; inset: 0; z-index: 4600; background: color-mix(in srgb, #000 46%, transparent); backdrop-filter: blur(3px); display: flex; align-items: center; justify-content: center; padding: 16px; animation: dsh-rk-fade .16s ease-out; }
.dsh-rk-modal { max-height: min(86vh, 820px); display: flex; flex-direction: column; background: var(--rk-card); color: var(--rk-text); border: 1px solid var(--rk-line-strong); border-radius: 15px; box-shadow: 0 24px 70px color-mix(in srgb, #000 48%, transparent); overflow: hidden; animation: dsh-rk-modal-in .18s ease-out; }
.dsh-rk-modal-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 15px 17px; border-bottom: 1px solid var(--rk-line); flex: none; }
.dsh-rk-modal-head h2 { margin: 0; font-size: 15px; font-weight: 650; }
.dsh-rk-modal-body { padding: 15px 17px; overflow-y: auto; min-height: 0; }
.dsh-rk-modal-foot { display: flex; align-items: center; justify-content: flex-end; gap: 8px; padding: 12px 17px; border-top: 1px solid var(--rk-line); flex: none; }
.dsh-rk-dialog-text { margin: 0; color: var(--rk-sub); line-height: 1.7; }
@keyframes dsh-rk-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes dsh-rk-modal-in { from { opacity: 0; transform: translateY(8px) scale(.985); } to { opacity: 1; transform: none; } }

.dsh-rk-preview-path { display: flex; align-items: center; gap: 7px; color: var(--rk-faint); font-size: 11.5px; overflow-wrap: anywhere; margin-bottom: 10px; }
.dsh-rk-preview-loading { display: flex; align-items: center; justify-content: center; gap: 8px; padding: 32px; color: var(--rk-sub); }
.dsh-rk-alert { padding: 9px 11px; border-radius: 9px; font-size: 12px; line-height: 1.6; margin-bottom: 10px; border: 1px solid var(--rk-line); background: var(--rk-inset); color: var(--rk-sub); overflow-wrap: anywhere; }
.dsh-rk-alert.is-error { color: var(--rk-bad); border-color: color-mix(in srgb, var(--rk-bad) 30%, transparent); background: color-mix(in srgb, var(--rk-bad) 8%, transparent); }
.dsh-rk-alert.is-warn { color: var(--rk-warn); border-color: color-mix(in srgb, var(--rk-warn) 28%, transparent); background: color-mix(in srgb, var(--rk-warn) 8%, transparent); }
.dsh-rk-preview-sync { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 999px; font-size: 11.5px; font-weight: 550; margin-bottom: 12px; border: 1px solid var(--rk-line); }
.dsh-rk-preview-sync span { display: inline-flex; }
.dsh-rk-preview-sync.is-synced { color: var(--rk-good); border-color: color-mix(in srgb, var(--rk-good) 26%, transparent); background: color-mix(in srgb, var(--rk-good) 8%, transparent); }
.dsh-rk-preview-sync.is-pending { color: var(--rk-warn); border-color: color-mix(in srgb, var(--rk-warn) 26%, transparent); background: color-mix(in srgb, var(--rk-warn) 8%, transparent); }
.dsh-rk-preview-tabs, .dsh-rk-taxonomy-tabs { display: flex; gap: 4px; padding: 3px; border-radius: 9px; background: var(--rk-inset); border: 1px solid var(--rk-line); margin-bottom: 10px; align-self: flex-start; }
.dsh-rk-preview-tabs button, .dsh-rk-taxonomy-tabs button { appearance: none; border: 0; background: transparent; color: var(--rk-sub); padding: 5px 12px; border-radius: 7px; font-size: 12px; font-weight: 550; display: inline-flex; align-items: center; gap: 6px; }
.dsh-rk-preview-tabs button.is-active, .dsh-rk-taxonomy-tabs button.is-active { background: var(--rk-card); color: var(--rk-text); box-shadow: 0 1px 3px color-mix(in srgb, #000 18%, transparent); }
.dsh-rk-taxonomy-tabs button span { font-size: 10px; color: var(--rk-faint); font-variant-numeric: tabular-nums; }
.dsh-rk-preview-code { margin: 0; padding: 12px 13px; min-height: 220px; max-height: 44vh; overflow: auto; background: var(--rk-inset); border: 1px solid var(--rk-line); border-radius: 10px; color: var(--rk-text); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11.5px; line-height: 1.65; white-space: pre-wrap; overflow-wrap: anywhere; tab-size: 2; }
.dsh-rk-preview-note { margin: 9px 0 0; color: var(--rk-faint); font-size: 11px; }

.dsh-rk-toast { position: fixed; right: 22px; bottom: 22px; z-index: 5200; display: flex; align-items: center; gap: 9px; max-width: min(480px, calc(100vw - 32px)); min-height: 44px; padding: 9px 12px 11px; border-radius: 12px; background: var(--rk-card); color: var(--rk-text); border: 1px solid var(--rk-line-strong); box-shadow: 0 14px 40px color-mix(in srgb, #000 36%, transparent); overflow: hidden; animation: dsh-rk-toast-in .22s cubic-bezier(.22,.8,.3,1); }
.dsh-rk-toast-mark { width: 21px; height: 21px; border-radius: 50%; background: color-mix(in srgb, var(--rk-good) 14%, transparent); color: var(--rk-good); display: inline-flex; align-items: center; justify-content: center; flex: none; }
.dsh-rk-toast-text { font-size: 12.5px; overflow-wrap: anywhere; }
.dsh-rk-toast-undo { appearance: none; border: 0; background: transparent; color: var(--rk-brand); font-weight: 650; padding: 3px 7px; border-radius: 6px; margin-left: 6px; white-space: nowrap; }
.dsh-rk-toast-undo:hover:not(:disabled) { background: color-mix(in srgb, var(--rk-brand) 11%, transparent); }
.dsh-rk-toast-timer { position: absolute; left: 0; bottom: 0; height: 2px; width: 100%; background: var(--rk-brand); transform-origin: left center; animation: dsh-rk-toast-timer 8s linear forwards; opacity: .8; }
@keyframes dsh-rk-toast-in { from { opacity: 0; transform: translateY(10px) scale(.98); } to { opacity: 1; transform: none; } }
@keyframes dsh-rk-toast-timer { from { transform: scaleX(1); } to { transform: scaleX(0); } }

/* library */
.dsh-rk-library { display: grid; grid-template-columns: 184px minmax(260px, .82fr) minmax(390px, 1.18fr); gap: 12px; align-items: stretch; flex: 1; min-height: 0; }
.dsh-rk-lib-filters, .dsh-rk-lib-list, .dsh-rk-lib-editor { display: flex; flex-direction: column; overflow: hidden; min-height: 0; }
.dsh-rk-lib-filters { padding: 12px 9px 10px; gap: 4px; }
.dsh-rk-filter-block { display: flex; flex-direction: column; gap: 2px; padding: 6px 2px 9px; border-bottom: 1px solid var(--rk-line); }
.dsh-rk-filter-block:last-of-type { border-bottom: 0; }
.dsh-rk-filter-block h3 { margin: 3px 7px 5px; font-size: 10.5px; color: var(--rk-faint); font-weight: 600; letter-spacing: .03em; }
.dsh-rk-status-filter, .dsh-rk-tax-filter { appearance: none; border: 0; background: transparent; color: var(--rk-sub); display: flex; align-items: center; gap: 8px; text-align: left; min-height: 31px; padding: 4px 8px; border-radius: 8px; font-size: 12px; transition: background-color .15s, color .15s; }
.dsh-rk-status-filter:hover, .dsh-rk-tax-filter:hover { background: color-mix(in srgb, var(--rk-text) 6%, transparent); color: var(--rk-text); }
.dsh-rk-status-filter.is-active, .dsh-rk-tax-filter.is-active { background: color-mix(in srgb, var(--rk-brand) 13%, transparent); color: var(--rk-text); font-weight: 600; }
.dsh-rk-status-filter span { flex: 1; min-width: 0; }
.dsh-rk-status-filter b { color: var(--rk-faint); font-size: 10.5px; font-weight: 500; font-variant-numeric: tabular-nums; }
.dsh-rk-taxonomy-filter-tags { display: flex; flex-wrap: wrap; gap: 5px; padding: 0 4px; }
.dsh-rk-manage-tax { margin-top: auto; justify-content: flex-start; font-size: 11.5px; padding-left: 8px; white-space: normal; text-align: left; }
.dsh-rk-lib-list-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 14px 14px 9px; flex: none; }
.dsh-rk-lib-list-head h2 { margin: 0; font-size: 14px; font-weight: 650; display: flex; align-items: center; gap: 7px; }
.dsh-rk-lib-list-head p { margin: 2px 0 0; color: var(--rk-faint); font-size: 11px; }
.dsh-rk-lib-tools { display: flex; gap: 7px; padding: 0 12px 10px; flex: none; }
.dsh-rk-lib-tools .dsh-rk-search { height: 33px; }
.dsh-rk-select-wrap.is-sort { height: 33px; flex: none; padding: 0 7px; }
.dsh-rk-select-wrap.is-sort select { max-width: 96px; font-size: 11.5px; padding-right: 14px; }
.dsh-rk-lib-list-scroll { flex: 1; min-height: 0; overflow-y: auto; padding: 0 10px 12px; display: flex; flex-direction: column; gap: 7px; overscroll-behavior: contain; }
.dsh-rk-lib-item { appearance: none; border: 1px solid transparent; background: var(--rk-inset); color: var(--rk-text); border-radius: 10px; padding: 10px 11px; text-align: left; display: flex; flex-direction: column; gap: 4px; cursor: pointer; transition: border-color .15s, background-color .15s, transform .15s; }
.dsh-rk-lib-item:hover { border-color: var(--rk-line-strong); }
.dsh-rk-lib-item:active { transform: scale(.995); }
.dsh-rk-lib-item.is-selected { border-color: color-mix(in srgb, var(--rk-brand) 56%, var(--rk-line)); background: color-mix(in srgb, var(--rk-brand) 8%, var(--rk-inset)); box-shadow: inset 2px 0 0 var(--rk-brand); }
.dsh-rk-lib-item.is-muted h3 { color: var(--rk-sub); }
.dsh-rk-lib-item-top { display: flex; align-items: center; justify-content: space-between; gap: 7px; min-width: 0; }
.dsh-rk-lib-item h3 { margin: 0; font-size: 12.5px; font-weight: 650; line-height: 1.45; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
.dsh-rk-lib-item p { margin: 0; color: var(--rk-sub); font-size: 11.5px; line-height: 1.5; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow-wrap: anywhere; }

.dsh-rk-lib-editor { outline: none; }
.dsh-rk-editor-head { border-bottom: 1px solid var(--rk-line); padding-bottom: 10px; }
.dsh-rk-editor-head-right { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; justify-content: flex-end; flex: none; }
.dsh-rk-save-state { display: inline-flex; align-items: center; gap: 4px; color: var(--rk-faint); font-size: 10.5px; white-space: nowrap; }
.dsh-rk-save-state i { width: 5px; height: 5px; border-radius: 50%; background: var(--rk-good); display: inline-block; }
.dsh-rk-save-state.is-dirty { color: var(--rk-warn); }
.dsh-rk-save-state.is-dirty i { background: var(--rk-warn); }
.dsh-rk-editor-scroll { flex: 1; min-height: 0; overflow-y: auto; padding: 12px 15px 14px; display: flex; flex-direction: column; gap: 11px; overscroll-behavior: contain; }
.dsh-rk-field { display: flex; flex-direction: column; gap: 5px; min-width: 0; font-size: 11.5px; color: var(--rk-sub); font-weight: 550; }
.dsh-rk-field > input, .dsh-rk-field textarea, .dsh-rk-taxonomy-add input, .dsh-rk-taxonomy-row input { width: 100%; border-radius: 9px; border: 1px solid var(--rk-line); background: var(--rk-inset); color: var(--rk-text); padding: 8px 10px; outline: 0; font-weight: 400; transition: border-color .16s, box-shadow .16s; }
.dsh-rk-field > input { height: 36px; font-size: 13px; font-weight: 550; }
.dsh-rk-field > input:focus, .dsh-rk-field textarea:focus, .dsh-rk-taxonomy-add input:focus, .dsh-rk-taxonomy-row input:focus { border-color: color-mix(in srgb, var(--rk-brand) 60%, var(--rk-line)); box-shadow: 0 0 0 2px color-mix(in srgb, var(--rk-brand) 10%, transparent); }
.dsh-rk-field > input:disabled, .dsh-rk-field textarea:disabled, .dsh-rk-tag-toggle:disabled { opacity: .56; }
.dsh-rk-field input::placeholder, .dsh-rk-field textarea::placeholder, .dsh-rk-taxonomy input::placeholder { color: var(--rk-faint); }
.dsh-rk-field-row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.dsh-rk-native-select { position: relative; display: flex; align-items: center; }
.dsh-rk-native-select select { appearance: none; width: 100%; height: 34px; border-radius: 9px; border: 1px solid var(--rk-line); background: var(--rk-inset); color: var(--rk-text); padding: 0 28px 0 10px; font-size: 12px; font-weight: 500; cursor: pointer; outline: 0; }
.dsh-rk-native-select select:focus { border-color: color-mix(in srgb, var(--rk-brand) 60%, var(--rk-line)); }
.dsh-rk-native-select svg { position: absolute; right: 9px; pointer-events: none; color: var(--rk-faint); }
.dsh-rk-tag-editor { display: flex; flex-wrap: wrap; gap: 5px; }
.dsh-rk-tag-toggle { appearance: none; border: 1px solid var(--rk-line); background: transparent; color: var(--rk-faint); border-radius: 999px; padding: 3px 9px; font-size: 11px; line-height: 1.55; display: inline-flex; align-items: center; gap: 4px; transition: color .15s, border-color .15s, background-color .15s; }
.dsh-rk-tag-toggle i { width: 4px; height: 4px; border-radius: 50%; background: currentColor; display: inline-block; }
.dsh-rk-tag-toggle:hover:not(:disabled) { color: var(--rk-sub); border-color: var(--rk-line-strong); }
.dsh-rk-tag-toggle.is-on { color: var(--rk-brand); border-color: color-mix(in srgb, var(--rk-brand) 45%, var(--rk-line)); background: color-mix(in srgb, var(--rk-brand) 10%, transparent); font-weight: 600; }
.dsh-rk-field-between { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.dsh-rk-field-between small { font-weight: 400; color: var(--rk-faint); font-size: 10.5px; }
.dsh-rk-body-field textarea { resize: vertical; min-height: 210px; max-height: 48vh; line-height: 1.65; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; padding: 10px 11px; tab-size: 2; }
.dsh-rk-editor-usage { border-top: 1px solid var(--rk-line); padding-top: 10px; }
.dsh-rk-editor-usage h3 { margin: 0 0 4px; font-size: 11px; color: var(--rk-faint); font-weight: 600; }
.dsh-rk-editor-usage p { margin: 2px 0; font-size: 11.5px; line-height: 1.6; color: var(--rk-sub); overflow-wrap: anywhere; }
.dsh-rk-editor-foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 14px; border-top: 1px solid var(--rk-line); flex: none; background: color-mix(in srgb, var(--rk-card) 94%, var(--rk-inset)); }
.dsh-rk-editor-save { display: flex; align-items: center; gap: 10px; margin-left: auto; }

/* taxonomy & history */
.dsh-rk-taxonomy-add { display: flex; gap: 7px; margin-bottom: 11px; }
.dsh-rk-taxonomy-add input { flex: 1; height: 34px; font-size: 12.5px; }
.dsh-rk-taxonomy-list { display: flex; flex-direction: column; gap: 4px; max-height: 300px; overflow-y: auto; }
.dsh-rk-taxonomy-row { display: flex; align-items: center; gap: 5px; min-height: 36px; padding: 3px 5px 3px 10px; border-radius: 8px; background: var(--rk-inset); border: 1px solid transparent; }
.dsh-rk-taxonomy-row:focus-within { border-color: color-mix(in srgb, var(--rk-brand) 35%, var(--rk-line)); }
.dsh-rk-taxonomy-name { flex: 1; min-width: 0; font-size: 12.5px; overflow-wrap: anywhere; }
.dsh-rk-taxonomy-row input { flex: 1; min-width: 0; height: 29px; padding: 4px 8px; font-size: 12px; }
.dsh-rk-taxonomy-empty { padding: 25px 10px; text-align: center; color: var(--rk-faint); font-size: 12px; }
.dsh-rk-taxonomy-confirm { margin-top: 12px; padding: 10px 11px; border-radius: 9px; background: color-mix(in srgb, var(--rk-bad) 8%, var(--rk-inset)); border: 1px solid color-mix(in srgb, var(--rk-bad) 24%, var(--rk-line)); color: var(--rk-sub); font-size: 12px; display: flex; flex-direction: column; gap: 8px; }
.dsh-rk-taxonomy-confirm > div { display: flex; justify-content: flex-end; gap: 6px; }
.dsh-rk-history-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
.dsh-rk-history-head strong { font-size: 13px; overflow-wrap: anywhere; }
.dsh-rk-history-head span { color: var(--rk-faint); font-size: 11px; white-space: nowrap; }
.dsh-rk-history-note { margin: 6px 0 12px; color: var(--rk-faint); font-size: 11px; line-height: 1.6; }
.dsh-rk-history-list { display: flex; flex-direction: column; gap: 8px; }
.dsh-rk-history-item { padding: 10px 11px; border-radius: 10px; background: var(--rk-inset); border: 1px solid var(--rk-line); }
.dsh-rk-history-line { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
.dsh-rk-history-seq { font-weight: 650; font-size: 12.5px; }
.dsh-rk-reason { font-size: 10px; padding: 1px 6px; border-radius: 999px; background: color-mix(in srgb, var(--rk-text) 8%, transparent); color: var(--rk-sub); }
.dsh-rk-reason.is-create { color: var(--rk-good); background: color-mix(in srgb, var(--rk-good) 10%, transparent); }
.dsh-rk-reason.is-restore { color: var(--rk-warn); background: color-mix(in srgb, var(--rk-warn) 10%, transparent); }
.dsh-rk-history-line time { margin-left: auto; color: var(--rk-faint); font-size: 10.5px; white-space: nowrap; }
.dsh-rk-history-title { margin-top: 5px; font-size: 12px; font-weight: 550; color: var(--rk-sub); overflow-wrap: anywhere; }
.dsh-rk-history-sub { margin-top: 2px; color: var(--rk-faint); font-size: 10.5px; }
.dsh-rk-history-sub:empty { display: none; }
.dsh-rk-history-body { margin: 8px 0 0; padding: 9px 10px; border-radius: 8px; background: var(--rk-card); border: 1px solid var(--rk-line); color: var(--rk-sub); white-space: pre-wrap; overflow-wrap: anywhere; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; line-height: 1.6; max-height: 170px; overflow-y: auto; }
.dsh-rk-history-actions { display: flex; align-items: center; justify-content: flex-end; gap: 6px; margin-top: 8px; flex-wrap: wrap; }

@media (max-width: 1100px) {
  .dsh-rk-library { grid-template-columns: 150px minmax(220px, .78fr) minmax(330px, 1.22fr); }
  .dsh-rk-select-caption { display: none; }
}
@media (max-width: 900px) {
  .dsh-rk-pagehead { padding: 16px 14px 12px; }
  .dsh-rk-workarea { padding: 0 12px 12px; overflow-y: auto; }
  .dsh-rk-two-col { grid-template-columns: 1fr; min-height: auto; flex: none; }
  .dsh-rk-stage, .dsh-rk-candidates { min-height: 320px; max-height: 520px; }
  .dsh-rk-library { display: flex; flex-direction: column; overflow-y: auto; min-height: auto; }
  .dsh-rk-lib-filters, .dsh-rk-lib-list, .dsh-rk-lib-editor { flex: none; max-height: none; overflow: visible; }
  .dsh-rk-lib-list-scroll { max-height: 360px; overflow-y: auto; }
  .dsh-rk-lib-editor { min-height: 480px; }
  .dsh-rk-toolbar-tail { margin-left: 0; }
}
@media (max-width: 620px) {
  .dsh-rk-pagehead h1 { font-size: 20px; }
  .dsh-rk-segment { width: 164px; }
  .dsh-rk-toolbar { padding: 8px 10px; }
  .dsh-rk-toolbar-label { width: 100%; }
  .dsh-rk-select-wrap select { max-width: 170px; }
  .dsh-rk-field-row { grid-template-columns: 1fr; }
  .dsh-rk-editor-save { gap: 6px; }
  .dsh-rk-toast { right: 12px; bottom: 12px; }
}
@media (prefers-reduced-motion: reduce) {
  .dsh-rk-root *, .dsh-rk-root *::before, .dsh-rk-root *::after, .dsh-rk-portal *, .dsh-rk-portal *::before, .dsh-rk-portal *::after, .dsh-rk-popover, .dsh-rk-modal, .dsh-rk-modal-backdrop, .dsh-rk-toast, .dsh-rk-toast-timer { animation-duration: .001ms !important; animation-iteration-count: 1 !important; transition-duration: .001ms !important; }
}
`
