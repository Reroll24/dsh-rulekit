export const CSS = `
/* Rulekit · Spectrum flat dark
   Near-black ground, restrained radii, no highlights or glows.
   Colour is reserved for data: categories carry one hue through chips, spines, switches, add buttons, rows and the editor. */
.dsh-rk-root, .dsh-rk-portal {
  --rk-bg: #07080a;
  --rk-surface: #101115;
  --rk-surface-2: #14161a;
  --rk-surface-3: #1a1c21;
  --rk-well: #090a0d;
  --rk-hover: #14161a;
  --rk-hover-soft: rgba(255, 255, 255, .055);
  --rk-line: #22242a;
  --rk-line-soft: #191b1f;
  --rk-line-strong: #323640;
  --rk-text: #f3f4f7;
  --rk-sub: #a7acb7;
  --rk-faint: #7b818f;
  --rk-muted: #8b91a0;
  --rk-brand: #8b94ff;
  --rk-brand-hover: #9da6ff;
  --rk-brand-strong: #adb4ff;
  --rk-brand-soft: rgba(139, 148, 255, .11);
  --rk-brand-line: rgba(139, 148, 255, .6);
  --rk-brand-line-soft: rgba(139, 148, 255, .22);
  --rk-on-brand: #0a0c17;
  --rk-good: #5bd0a6;
  --rk-good-soft: rgba(91, 208, 166, .1);
  --rk-good-line: rgba(91, 208, 166, .26);
  --rk-warn: #e6b660;
  --rk-warn-soft: rgba(230, 182, 96, .11);
  --rk-warn-line: rgba(230, 182, 96, .28);
  --rk-bad: #ef7c84;
  --rk-bad-soft: rgba(239, 124, 132, .11);
  --rk-bad-line: rgba(239, 124, 132, .3);
  --rk-radius-panel: 12px;
  --rk-radius-toolbar: 12px;
  --rk-radius-item: 8px;
  --rk-radius-control: 7px;
  --rk-radius-small: 6px;
  --rk-radius-chip: 5px;
  --rk-mono: "Cascadia Mono", "Consolas", ui-monospace, monospace;
  --rk-max: 1280px;
  --rk-zoom: 1;
  color: var(--rk-text);
  font-family: "Segoe UI Variable Text", "Segoe UI", "Noto Sans SC", "Microsoft YaHei UI", sans-serif;
  font-size: 13px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}
.dsh-rk-root {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  overflow: clip;
  background: var(--rk-bg);
  color: var(--rk-text);
  position: relative;
  isolation: isolate;
  zoom: var(--rk-zoom);
  container-type: inline-size;
}
.dsh-rk-portal { zoom: var(--rk-zoom); }
.dsh-rk-root *, .dsh-rk-root *::before, .dsh-rk-root *::after,
.dsh-rk-portal *, .dsh-rk-portal *::before, .dsh-rk-portal *::after { box-sizing: border-box; }
.dsh-rk-root [hidden] { display: none !important; }
.dsh-rk-root button, .dsh-rk-root input, .dsh-rk-root textarea, .dsh-rk-root select,
.dsh-rk-portal button, .dsh-rk-portal input, .dsh-rk-portal textarea, .dsh-rk-portal select { font: inherit; color: inherit; }
.dsh-rk-root button, .dsh-rk-portal button { cursor: pointer; }
.dsh-rk-root button:disabled, .dsh-rk-portal button:disabled { cursor: default; }
.dsh-rk-root select option { background: #111316; color: var(--rk-text); }
.dsh-rk-root :focus-visible, .dsh-rk-portal :focus-visible { outline: 2px solid var(--rk-brand); outline-offset: 2px; }
.dsh-rk-root ::-webkit-scrollbar, .dsh-rk-portal ::-webkit-scrollbar { width: 9px; height: 9px; }
.dsh-rk-root ::-webkit-scrollbar-thumb, .dsh-rk-portal ::-webkit-scrollbar-thumb { background: rgba(136, 143, 160, .3); border-radius: 999px; border: 2px solid transparent; background-clip: padding-box; }
.dsh-rk-root ::-webkit-scrollbar-track, .dsh-rk-portal ::-webkit-scrollbar-track { background: transparent; }
.dsh-rk-root *, .dsh-rk-portal * { scrollbar-width: thin; scrollbar-color: rgba(136, 143, 160, .3) transparent; }

/* ── Page title + segmented switch ───────────────────── */
.dsh-rk-pagehead { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 22px 24px 14px; flex: none; }
.dsh-rk-pagehead-left { display: flex; align-items: center; gap: 12px; min-width: 0; flex-wrap: wrap; row-gap: 8px; }
.dsh-rk-back-session { gap: 5px; min-height: 32px; padding: 3px 10px 3px 8px; font-size: 12px; color: var(--rk-sub); }
.dsh-rk-back-icon { display: inline-flex; transform: rotate(180deg); }
@container (min-width: 1680px) {
  .dsh-rk-back-session {
    position: absolute;
    top: 22px;
    right: calc(50% + min(var(--rk-max), 100%) / 2 - 4px);
  }
}
.dsh-rk-title-wrap { display: flex; align-items: center; gap: 10px; min-width: 0; }
.dsh-rk-title-icon { display: inline-flex; color: var(--rk-text); --dsw-alias-brand-primary: currentColor; --dsw-alias-bg-layer-1: var(--rk-bg); }
.dsh-rk-pagehead h1 { margin: 0; font-size: 24px; line-height: 1.25; font-weight: 650; letter-spacing: -.02em; color: var(--rk-text); white-space: nowrap; }
.dsh-rk-segment { position: relative; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); width: 288px; padding: 4px; border-radius: 9px; background: #0e0f12; border: 1px solid #23252c; flex: none; }
.dsh-rk-segment-thumb { position: absolute; top: 4px; bottom: 4px; left: 4px; width: calc((100% - 8px) / 3); border-radius: 7px; background: #1e2027; border: 1px solid #2e313a; box-shadow: none; transition: transform .24s cubic-bezier(.22, .8, .3, 1); }
.dsh-rk-segment-thumb[data-page="library"] { transform: translateX(100%); }
.dsh-rk-segment-thumb[data-page="settings"] { transform: translateX(200%); }
.dsh-rk-segment button { appearance: none; position: relative; z-index: 1; border: 0; background: transparent; padding: 7px 8px; border-radius: 7px; color: var(--rk-sub); font-size: 13px; font-weight: 560; line-height: 1.2; text-align: center; white-space: normal; transition: color .2s; }
.dsh-rk-segment button:hover { color: var(--rk-text); }
.dsh-rk-segment button.is-active { color: var(--rk-text); font-weight: 600; }

/* ── Views + shared surfaces ─────────────────────────── */
.dsh-rk-view { display: flex; flex-direction: column; flex: 0 1 auto; min-height: 0; overflow: visible; }
.dsh-rk-view[hidden] { display: none !important; }
.dsh-rk-workarea { flex: 0 1 auto; min-height: 0; padding: 0 24px 20px; display: flex; flex-direction: column; gap: 14px; overflow: visible; }
.dsh-rk-pagehead, .dsh-rk-workarea { width: 100%; max-width: var(--rk-max); margin-inline: auto; }
.dsh-rk-loading, .dsh-rk-fatal { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; color: var(--rk-sub); padding: 32px; text-align: center; }
.dsh-rk-fatal h2 { margin: 0; color: var(--rk-text); font-size: 17px; font-weight: 640; }
.dsh-rk-fatal p { margin: 0; max-width: 520px; overflow-wrap: anywhere; }
.dsh-rk-card { background: var(--rk-surface); border: 1px solid var(--rk-line); border-radius: var(--rk-radius-panel); min-width: 0; min-height: 0; box-shadow: none; }
.dsh-rk-card-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 17px 20px 11px; flex: none; }
.dsh-rk-card-head h2 { margin: 0; font-size: 17px; font-weight: 640; letter-spacing: -.01em; display: flex; align-items: center; gap: 8px; line-height: 1.35; color: var(--rk-text); }
.dsh-rk-card-head p { margin: 4px 0 0; color: var(--rk-faint); font-size: 11.5px; line-height: 1.5; }
.dsh-rk-count { display: inline-flex; align-items: center; justify-content: center; min-width: 22px; height: 20px; padding: 0 6px; border-radius: 6px; background: rgba(139, 148, 255, .1); border: 1px solid rgba(139, 148, 255, .18); color: #c2c8ff; font: 600 10.5px var(--rk-mono); font-variant-numeric: tabular-nums; }
.dsh-rk-count.is-mini { min-width: 19px; height: 18px; font-size: 9.5px; padding: 0 5px; }
.dsh-rk-stat-pill { flex: none; display: inline-flex; align-items: center; gap: 6px; height: 26px; padding: 0 10px; border-radius: 6px; border: 1px solid rgba(91, 208, 166, .2); background: var(--rk-good-soft); color: #91e8cb; font: 500 10.5px var(--rk-mono); white-space: nowrap; }
.dsh-rk-stat-pill::before { content: ""; width: 5px; height: 5px; border-radius: 50%; background: #6adeb9; flex: none; }
.dsh-rk-muted { color: var(--rk-faint); font-size: 11.5px; }

/* ── Settings ────────────────────────────────────────── */
.dsh-rk-settings { flex: 1 1 auto; }
.dsh-rk-settings-card { display: flex; flex-direction: column; flex: 0 0 auto; }
.dsh-rk-settings-section { display: flex; flex-direction: column; gap: 10px; padding: 6px 20px 18px; }
.dsh-rk-settings-section h3 { margin: 0; color: var(--rk-faint); font-size: 11px; font-weight: 620; letter-spacing: .06em; line-height: 1.4; }
.dsh-rk-setting-row { display: flex; align-items: center; justify-content: space-between; gap: 24px; padding-top: 12px; border-top: 1px solid var(--rk-line-soft); }
.dsh-rk-setting-text { min-width: 0; }
.dsh-rk-setting-label { display: inline-flex; align-items: center; gap: 7px; color: var(--rk-text); font-size: 13px; font-weight: 600; cursor: pointer; }
.dsh-rk-setting-label svg { color: var(--rk-brand); }
.dsh-rk-setting-hint { margin: 4px 0 0; max-width: 560px; color: var(--rk-faint); font-size: 11.5px; line-height: 1.55; }
.dsh-rk-setting-control { display: flex; align-items: center; gap: 10px; flex: none; }
.dsh-rk-range { width: 190px; height: 32px; min-width: 0; margin: 0; accent-color: var(--rk-brand); cursor: pointer; }
.dsh-rk-zoom-value { min-width: 48px; text-align: right; color: var(--rk-text); font: 600 12.5px var(--rk-mono); font-variant-numeric: tabular-nums; }

/* ── Buttons, spinners and status ────────────────────── */
.dsh-rk-btn { appearance: none; display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 34px; padding: 3px 12px; border-radius: var(--rk-radius-control); border: 1px solid #262932; background: #13151a; color: var(--rk-text); font-weight: 560; font-size: 12.5px; line-height: 1.4; white-space: nowrap; box-shadow: none; transition: background-color .16s, border-color .16s, color .16s, transform .12s, opacity .16s; }
.dsh-rk-btn:hover:not(:disabled) { background: #191c22; border-color: var(--rk-line-strong); }
.dsh-rk-btn:active:not(:disabled) { transform: translateY(1px); }
.dsh-rk-btn:disabled { opacity: .45; }
.dsh-rk-btn.is-primary { background: var(--rk-brand); color: var(--rk-on-brand); border-color: transparent; font-weight: 650; }
.dsh-rk-btn.is-primary:hover:not(:disabled) { background: var(--rk-brand-hover); border-color: transparent; }
.dsh-rk-btn.is-ghost { background: transparent; border-color: transparent; color: var(--rk-sub); }
.dsh-rk-btn.is-ghost:hover:not(:disabled) { background: var(--rk-hover); border-color: transparent; color: var(--rk-text); }
.dsh-rk-btn.is-danger { background: var(--rk-bad); color: #1c080c; border-color: transparent; font-weight: 650; }
.dsh-rk-btn.is-danger:hover:not(:disabled) { background: #f59097; border-color: transparent; }
.dsh-rk-btn.is-danger-ghost { background: transparent; border-color: transparent; color: var(--rk-bad); }
.dsh-rk-btn.is-danger-ghost:hover:not(:disabled) { background: var(--rk-bad-soft); border-color: transparent; color: #ff9ca2; }
.dsh-rk-btn.is-small { min-height: 27px; padding: 3px 9px; font-size: 12px; border-radius: var(--rk-radius-small); }
.dsh-rk-btn.is-add { background: var(--rk-hue-tint, var(--rk-brand-soft)); border-color: var(--rk-hue-line, var(--rk-brand-line-soft)); color: var(--rk-hue-ink, var(--rk-brand-strong)); font-size: 11.5px; font-weight: 620; box-shadow: none; }
.dsh-rk-btn.is-add:hover:not(:disabled) { background: var(--rk-hue, var(--rk-brand)); border-color: var(--rk-hue, var(--rk-brand)); color: var(--rk-hue-solid-ink, var(--rk-on-brand)); }
.dsh-rk-icon-btn { appearance: none; width: 26px; height: 26px; border-radius: 6px; border: 0; background: transparent; color: var(--rk-sub); display: inline-flex; align-items: center; justify-content: center; flex: none; padding: 0; transition: background-color .15s, color .15s; }
.dsh-rk-icon-btn:hover:not(:disabled) { background: var(--rk-hover); color: var(--rk-text); }
.dsh-rk-icon-btn.is-danger:hover:not(:disabled) { color: #ff9ca2; background: var(--rk-bad-soft); }
.dsh-rk-icon-btn:disabled { opacity: .4; }
.dsh-rk-spinner { display: inline-block; width: 15px; height: 15px; border-radius: 50%; border: 2px solid rgba(139, 148, 255, .22); border-top-color: var(--rk-brand); animation: dsh-rk-spin .8s linear infinite; flex: none; }
.dsh-rk-spinner.is-small { width: 11px; height: 11px; border-width: 1.5px; }
@keyframes dsh-rk-spin { to { transform: rotate(360deg); } }
.dsh-rk-write-status { display: inline-flex; align-items: center; gap: 6px; min-height: 32px; padding: 5px 11px; border-radius: 7px; border: 1px solid #23262d; background: #13151a; font-size: 11.5px; font-weight: 600; white-space: nowrap; }
.dsh-rk-write-status.is-ok { color: var(--rk-good); border-color: var(--rk-good-line); background: var(--rk-good-soft); }
.dsh-rk-write-status.is-working { color: var(--rk-brand-strong); border-color: rgba(139, 148, 255, .3); background: var(--rk-brand-soft); }
.dsh-rk-write-status.is-error { color: var(--rk-bad); border-color: var(--rk-bad-line); background: var(--rk-bad-soft); }
.dsh-rk-write-status.is-idle { color: var(--rk-sub); }
.dsh-rk-write-dot { width: 5px; height: 5px; border-radius: 50%; background: currentColor; display: inline-block; box-shadow: none; }
.dsh-rk-write-detail { color: var(--rk-bad); font-size: 10.5px; max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* ── Rule 1 toolbar ──────────────────────────────────── */
.dsh-rk-toolbar { flex: none; min-height: 52px; display: flex; align-items: center; gap: 14px; background: #111317; border: 1px solid #22252c; border-radius: var(--rk-radius-toolbar); padding: 8px 10px 8px 16px; flex-wrap: wrap; box-shadow: none; }
.dsh-rk-toolbar-label { font-weight: 600; white-space: nowrap; font-size: 12px; color: var(--rk-sub); letter-spacing: .01em; }
.dsh-rk-toolbar-flow { display: flex; align-items: center; gap: 7px; min-width: 0; flex: 1 1 auto; flex-wrap: wrap; }
.dsh-rk-select-wrap { position: relative; display: inline-flex; align-items: center; gap: 7px; min-width: 0; height: 34px; padding: 0 8px 0 10px; border-radius: var(--rk-radius-control); border: 1px solid #242830; background: #13151a; color: var(--rk-text); transition: border-color .16s, background-color .16s; }
.dsh-rk-select-wrap:hover { background: #181b21; border-color: #343946; }
.dsh-rk-select-wrap:focus-within { border-color: var(--rk-brand-line); }
.dsh-rk-select-wrap select { appearance: none; background: transparent; border: 0; outline: 0; padding: 0 18px 0 0; max-width: 230px; height: 100%; font-weight: 560; font-size: 12.5px; color: var(--rk-text); cursor: pointer; text-overflow: ellipsis; }
.dsh-rk-select-wrap select:disabled { opacity: .8; cursor: default; }
.dsh-rk-select-icon { color: var(--rk-sub); display: inline-flex; }
.dsh-rk-select-icon.is-file { color: #6dd4b5; }
.dsh-rk-select-caption { color: var(--rk-faint); font-size: 10.5px; white-space: nowrap; }
.dsh-rk-select-caret { position: absolute; right: 7px; pointer-events: none; color: var(--rk-faint); }
.dsh-rk-flow-arrow { color: var(--rk-faint); display: inline-flex; flex: none; opacity: .8; }
.dsh-rk-filecount { color: var(--rk-faint); font: 500 10.5px var(--rk-mono); letter-spacing: .02em; white-space: nowrap; padding-left: 2px; }
.dsh-rk-toolbar-tail { display: flex; align-items: center; gap: 8px; margin-left: auto; flex: none; flex-wrap: wrap; justify-content: flex-end; }

/* ── Self-drawn select ──────────────────────────────── */
.dsh-rk-select { position: relative; display: inline-flex; min-width: 0; flex: none; }
.dsh-rk-select-trigger { appearance: none; display: inline-flex; align-items: center; gap: 7px; height: 34px; min-width: 0; max-width: 280px; padding: 0 8px 0 10px; border-radius: var(--rk-radius-control); border: 1px solid #242830; background: #13151a; color: var(--rk-text); font-weight: 560; box-shadow: none; transition: border-color .16s, background-color .16s; }
.dsh-rk-select-trigger:hover { background: #181b21; border-color: #343946; }
.dsh-rk-select.is-open .dsh-rk-select-trigger { border-color: var(--rk-brand-line); }
.dsh-rk-select-leading { display: inline-flex; align-items: center; justify-content: center; color: var(--rk-sub); flex: none; }
.dsh-rk-select.is-file .dsh-rk-select-leading { color: var(--rk-good); }
.dsh-rk-select-caption { color: var(--rk-faint); font-size: 10.5px; white-space: nowrap; }
.dsh-rk-select-value { display: inline-flex; align-items: center; gap: 6px; min-width: 0; }
.dsh-rk-select-label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 210px; }
.dsh-rk-select-chevron { display: inline-flex; align-items: center; justify-content: center; margin-left: 2px; color: var(--rk-faint); transition: transform .2s cubic-bezier(.22, .8, .3, 1), color .16s; }
.dsh-rk-select.is-open .dsh-rk-select-chevron { transform: rotate(180deg); color: var(--rk-sub); }
.dsh-rk-select-option-leading { display: inline-flex; align-items: center; }
.dsh-rk-select.is-disabled .dsh-rk-select-trigger { opacity: .68; }
.dsh-rk-select.is-disabled.has-hint .dsh-rk-select-trigger { cursor: help; opacity: .82; }
.dsh-rk-select.is-disabled.has-hint .dsh-rk-select-trigger:hover { border-color: var(--rk-brand-line); }
.dsh-rk-toolbar-select .dsh-rk-select-trigger { height: 34px; max-width: 270px; }
.dsh-rk-select.is-workspace .dsh-rk-select-trigger { min-width: 158px; }
.dsh-rk-select.is-file .dsh-rk-select-trigger { min-width: 190px; }
.dsh-rk-select.is-tag-filter .dsh-rk-select-trigger { height: 34px; max-width: 165px; font-size: 11.5px; color: var(--rk-sub); padding-left: 10px; }
.dsh-rk-select.is-sort .dsh-rk-select-trigger { height: 34px; max-width: 132px; font-size: 11.5px; color: var(--rk-sub); padding-left: 10px; }
.dsh-rk-select.is-field { display: flex; width: 100%; }
.dsh-rk-select.is-field .dsh-rk-select-trigger { width: 100%; max-width: none; height: 36px; justify-content: flex-start; border-radius: var(--rk-radius-control); font-size: 12px; font-weight: 500; }
.dsh-rk-select.is-field .dsh-rk-select-chevron { margin-left: auto; }
.dsh-rk-select.is-field .dsh-rk-select-label { max-width: none; }
.dsh-rk-select.is-small { display: flex; width: 100%; }
.dsh-rk-select.is-small .dsh-rk-select-trigger { width: 100%; height: 30px; font-size: 11.5px; padding: 0 8px 0 9px; }
.dsh-rk-select.is-small .dsh-rk-select-chevron { margin-left: auto; }
.dsh-rk-select-hint { position: absolute; left: 50%; bottom: calc(100% + 10px); transform: translateX(-50%) translateY(4px); padding: 5px 10px; border-radius: var(--rk-radius-small); white-space: nowrap; pointer-events: none; z-index: 30; color: var(--rk-text); font-size: 11.5px; font-weight: 600; background: var(--rk-surface-3); border: 1px solid var(--rk-line-strong); box-shadow: 0 8px 20px rgba(0, 0, 0, .35); opacity: 0; transition: opacity .16s ease, transform .16s cubic-bezier(.22, .8, .3, 1); }
.dsh-rk-select-hint.is-visible { opacity: 1; transform: translateX(-50%) translateY(0); }
.dsh-rk-select-hint::after { content: ""; position: absolute; left: 50%; top: 100%; transform: translateX(-50%); border: 5px solid transparent; border-top-color: var(--rk-surface-3); }
.dsh-rk-menu { position: fixed; z-index: 4800; padding: 4px; max-height: 300px; overflow-y: auto; overscroll-behavior: contain; outline: none; border-radius: var(--rk-radius-control); border: 1px solid #2f333c; background: #14161a; box-shadow: 0 16px 42px rgba(0, 0, 0, .56); animation: dsh-rk-menu-in .14s ease-out; }
.dsh-rk-menu.is-up { animation-name: dsh-rk-menu-up; }
.dsh-rk-menu-item { display: flex; align-items: center; gap: 7px; min-height: 32px; padding: 5px 8px; border-radius: var(--rk-radius-small); color: var(--rk-sub); font-size: 12px; cursor: pointer; transition: background-color .12s, color .12s; }
.dsh-rk-menu-item.is-active { color: var(--rk-text); background: var(--rk-brand-soft); }
.dsh-rk-menu-item.is-selected { color: var(--rk-text); font-weight: 600; }
.dsh-rk-menu-item.is-disabled { opacity: .42; cursor: default; }
.dsh-rk-menu-leading { display: inline-flex; align-items: center; flex: none; }
.dsh-rk-menu-text { display: flex; flex-direction: column; min-width: 0; flex: 1; gap: 1px; }
.dsh-rk-menu-label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsh-rk-menu-hint { color: var(--rk-faint); font-size: 10.5px; font-weight: 400; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsh-rk-menu-check { display: inline-flex; align-items: center; color: var(--rk-brand); margin-left: auto; flex: none; }
@keyframes dsh-rk-menu-in { from { opacity: 0; transform: translateY(-3px); } to { opacity: 1; transform: none; } }
@keyframes dsh-rk-menu-up { from { opacity: 0; transform: translateY(3px); } to { opacity: 1; transform: none; } }

/* ── Rule 1 two-pane layout ──────────────────────────── */
.dsh-rk-two-col { flex: 0 0 auto; min-height: 330px; max-height: min(calc(64vh / var(--rk-zoom)), 680px); display: grid; grid-template-columns: minmax(0, .94fr) minmax(0, 1.06fr); gap: 14px; }
.dsh-rk-stage, .dsh-rk-candidates { display: flex; flex-direction: column; overflow: hidden; }
.dsh-rk-stage.is-dragover { border-color: var(--rk-brand-line); background: #121419; box-shadow: none; }
.dsh-rk-candidates.is-dragover { border-color: var(--rk-good-line); background: #101415; box-shadow: none; }
.dsh-rk-stage-scroll, .dsh-rk-candidate-scroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; overscroll-behavior: contain; }
.dsh-rk-stage-scroll { padding: 2px 12px 12px; gap: 13px; }
.dsh-rk-candidate-scroll { padding: 0 12px 14px; }
.dsh-rk-stage-group { display: flex; flex-direction: column; gap: 2px; }
.dsh-rk-group-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 2px 8px 5px; flex-wrap: wrap; }
.dsh-rk-group-title { display: inline-flex; align-items: center; gap: 7px; color: var(--rk-sub); font-size: 11.5px; font-weight: 600; }
.dsh-rk-stage-group.is-inherited .dsh-rk-group-title { color: #c5cbff; }
.dsh-rk-stage-group.is-local .dsh-rk-group-title { color: #b9e8da; }
.dsh-rk-group-head small { color: var(--rk-faint); font-size: 10.5px; }
.dsh-rk-group-dot { width: 5px; height: 5px; border-radius: 50%; display: inline-block; flex: none; box-shadow: none; }
.dsh-rk-group-dot.is-blue { background: #8b94ff; }
.dsh-rk-group-dot.is-green { background: #5bd0aa; }
.dsh-rk-group-empty { margin: 0; padding: 11px 12px; border: 1px dashed var(--rk-line-strong); border-radius: var(--rk-radius-item); color: var(--rk-faint); font-size: 11.5px; text-align: center; }

/* five category hues: blue / mint / amber / rose / violet */
.dsh-rk-cat-tone-0,
.dsh-rk-rulecard:has(.dsh-rk-cat-tone-0),
.dsh-rk-lib-item:has(.dsh-rk-cat-tone-0),
.dsh-rk-popover:has(.dsh-rk-cat-tone-0),
.dsh-rk-lib-editor[data-cat-tone="0"],
.dsh-rk-filter-chip[data-tone="0"],
.dsh-rk-tax-filter[data-tone="0"] { --rk-hue: #8794ff; --rk-hue-ink: #b9c1ff; --rk-hue-tint: rgba(135, 148, 255, .135); --rk-hue-tint-strong: rgba(135, 148, 255, .23); --rk-hue-line: rgba(135, 148, 255, .34); --rk-hue-solid-ink: #0b0d1c; }
.dsh-rk-cat-tone-1,
.dsh-rk-rulecard:has(.dsh-rk-cat-tone-1),
.dsh-rk-lib-item:has(.dsh-rk-cat-tone-1),
.dsh-rk-popover:has(.dsh-rk-cat-tone-1),
.dsh-rk-lib-editor[data-cat-tone="1"],
.dsh-rk-filter-chip[data-tone="1"],
.dsh-rk-tax-filter[data-tone="1"] { --rk-hue: #5bd0ad; --rk-hue-ink: #9debd3; --rk-hue-tint: rgba(91, 208, 173, .125); --rk-hue-tint-strong: rgba(91, 208, 173, .21); --rk-hue-line: rgba(91, 208, 173, .32); --rk-hue-solid-ink: #061713; }
.dsh-rk-cat-tone-2,
.dsh-rk-rulecard:has(.dsh-rk-cat-tone-2),
.dsh-rk-lib-item:has(.dsh-rk-cat-tone-2),
.dsh-rk-popover:has(.dsh-rk-cat-tone-2),
.dsh-rk-lib-editor[data-cat-tone="2"],
.dsh-rk-filter-chip[data-tone="2"],
.dsh-rk-tax-filter[data-tone="2"] { --rk-hue: #efbb61; --rk-hue-ink: #f6d597; --rk-hue-tint: rgba(239, 187, 97, .125); --rk-hue-tint-strong: rgba(239, 187, 97, .21); --rk-hue-line: rgba(239, 187, 97, .32); --rk-hue-solid-ink: #1b1204; }
.dsh-rk-cat-tone-3,
.dsh-rk-rulecard:has(.dsh-rk-cat-tone-3),
.dsh-rk-lib-item:has(.dsh-rk-cat-tone-3),
.dsh-rk-popover:has(.dsh-rk-cat-tone-3),
.dsh-rk-lib-editor[data-cat-tone="3"],
.dsh-rk-filter-chip[data-tone="3"],
.dsh-rk-tax-filter[data-tone="3"] { --rk-hue: #f08394; --rk-hue-ink: #ffb4bf; --rk-hue-tint: rgba(240, 131, 148, .125); --rk-hue-tint-strong: rgba(240, 131, 148, .21); --rk-hue-line: rgba(240, 131, 148, .32); --rk-hue-solid-ink: #1d090e; }
.dsh-rk-cat-tone-4,
.dsh-rk-rulecard:has(.dsh-rk-cat-tone-4),
.dsh-rk-lib-item:has(.dsh-rk-cat-tone-4),
.dsh-rk-popover:has(.dsh-rk-cat-tone-4),
.dsh-rk-lib-editor[data-cat-tone="4"],
.dsh-rk-filter-chip[data-tone="4"],
.dsh-rk-tax-filter[data-tone="4"] { --rk-hue: #b995ff; --rk-hue-ink: #dcc8ff; --rk-hue-tint: rgba(185, 149, 255, .125); --rk-hue-tint-strong: rgba(185, 149, 255, .21); --rk-hue-line: rgba(185, 149, 255, .32); --rk-hue-solid-ink: #150a24; }

/* rule cards: flat tinted slips with a category spine */
.dsh-rk-rulecard { position: relative; display: flex; align-items: stretch; gap: 10px; min-width: 0; background: #15171c; border: 1px solid #202329; border-left: 3px solid var(--rk-hue, var(--rk-brand)); border-radius: var(--rk-radius-item); padding: 10px 12px 10px 13px; outline: none; box-shadow: none; transition: border-color .16s, background-color .16s, opacity .16s; }
.dsh-rk-rulecard.is-inherited, .dsh-rk-rulecard.is-local { cursor: pointer; }
.dsh-rk-rulecard.is-inherited { background: linear-gradient(100deg, var(--rk-hue-tint, var(--rk-brand-soft)) 0%, transparent 42%), #121419; border-color: #1e2026; border-left-color: var(--rk-hue, var(--rk-brand)); }
.dsh-rk-rulecard.is-inherited:hover { background: linear-gradient(100deg, var(--rk-hue-tint-strong, rgba(139, 148, 255, .19)) 0%, transparent 52%), #191c22; border-top-color: var(--rk-hue-line, var(--rk-brand-line-soft)); border-right-color: var(--rk-hue-line, var(--rk-brand-line-soft)); border-bottom-color: var(--rk-hue-line, var(--rk-brand-line-soft)); }
.dsh-rk-rulecard.is-local { background: linear-gradient(100deg, var(--rk-hue-tint-strong, rgba(139, 148, 255, .19)) 0%, transparent 52%), #17191e; }
.dsh-rk-rulecard.is-local:hover { background: linear-gradient(100deg, var(--rk-hue-tint-strong, rgba(139, 148, 255, .19)) 0%, transparent 58%), #1a1d23; border-top-color: var(--rk-hue-line, var(--rk-brand-line-soft)); border-right-color: var(--rk-hue-line, var(--rk-brand-line-soft)); border-bottom-color: var(--rk-hue-line, var(--rk-brand-line-soft)); }
.dsh-rk-rulecard.is-local.is-paused { opacity: .58; filter: saturate(.65); }
.dsh-rk-rulecard.is-local.is-paused:hover { opacity: .8; }
.dsh-rk-rulecard:focus-visible, .dsh-rk-lib-item:focus-visible { outline: none; border-color: var(--rk-brand-line); }
.dsh-rk-rulecard-main { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; justify-content: center; gap: 4px; }
.dsh-rk-rulecard-title { display: flex; align-items: center; gap: 7px; min-width: 0; flex-wrap: wrap; }
.dsh-rk-rulecard-title h3 { margin: 0; min-width: 0; color: #f5f6fa; font-size: 13px; font-weight: 640; line-height: 1.45; letter-spacing: -.005em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsh-rk-rulecard-summary { margin: 0; color: var(--rk-sub); font-size: 12px; line-height: 1.55; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow-wrap: anywhere; }
.dsh-rk-card-meta { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; min-width: 0; margin-top: 1px; }
.dsh-rk-rulecard-side { flex: none; display: flex; flex-direction: column; align-items: flex-end; justify-content: space-between; gap: 8px; }
.dsh-rk-rulecard-controls { display: flex; align-items: center; gap: 5px; }
.dsh-rk-card-state { display: inline-flex; align-items: center; gap: 5px; color: var(--rk-muted); font-size: 10.5px; white-space: nowrap; }
.dsh-rk-card-state i { width: 5px; height: 5px; border-radius: 50%; display: inline-block; background: currentColor; }
.dsh-rk-card-state.is-on { color: #6fdcb9; }
.dsh-rk-pill { display: inline-flex; align-items: center; gap: 5px; max-width: 180px; padding: 2px 7px 2px 6px; border-radius: var(--rk-radius-chip); border: 1px solid var(--rk-hue-line, transparent); background: var(--rk-hue-tint, transparent); color: var(--rk-hue-ink, var(--rk-faint)); font-size: 10px; font-weight: 650; line-height: 1.45; letter-spacing: .015em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dsh-rk-pill::before { content: ""; width: 5px; height: 5px; border-radius: 50%; background: var(--rk-hue, var(--rk-faint)); flex: none; }
.dsh-rk-pill.is-muted { color: var(--rk-faint); background: transparent; border-color: var(--rk-line); }
.dsh-rk-pill.is-muted::before { display: none; }
.dsh-rk-tags { display: inline-flex; align-items: center; gap: 6px; flex-wrap: wrap; min-width: 0; }
.dsh-rk-tag { display: inline-flex; align-items: center; gap: 4px; color: var(--rk-muted); font-size: 10.5px; white-space: nowrap; }
.dsh-rk-tag i { display: none; }
.dsh-rk-tag-more { color: var(--rk-muted); font-size: 10px; }
.dsh-rk-badge { display: inline-flex; align-items: center; padding: 1px 6px; border-radius: 4px; font-size: 9.5px; font-weight: 600; line-height: 1.65; white-space: nowrap; }
.dsh-rk-badge.is-inherit { color: var(--rk-hue-ink, var(--rk-brand-strong)); background: var(--rk-hue-tint, var(--rk-brand-soft)); border: 1px solid var(--rk-hue-line, var(--rk-brand-line-soft)); }
.dsh-rk-badge.is-success { color: var(--rk-good); background: var(--rk-good-soft); border: 1px solid rgba(91, 208, 166, .24); }
.dsh-rk-switch { appearance: none; position: relative; width: 34px; height: 19px; border-radius: 999px; border: 1px solid #2d3038; background: #1d2026; padding: 0; box-shadow: none; flex: none; transition: background-color .2s, border-color .2s; }
.dsh-rk-switch-knob { position: absolute; top: 2px; left: 2px; width: 13px; height: 13px; border-radius: 50%; background: #7b818f; box-shadow: none; transition: transform .2s cubic-bezier(.22, .8, .3, 1), background-color .2s; }
.dsh-rk-switch.is-on { background: var(--rk-hue, var(--rk-brand)); border-color: transparent; box-shadow: none; }
.dsh-rk-switch.is-on .dsh-rk-switch-knob { transform: translateX(15px); background: var(--rk-hue-solid-ink, #101118); box-shadow: none; }
.dsh-rk-switch:disabled { opacity: .45; }
.dsh-rk-remove-btn { appearance: none; width: 23px; height: 23px; border-radius: 5px; border: 1px solid transparent; background: transparent; color: var(--rk-muted); display: inline-flex; align-items: center; justify-content: center; padding: 0; flex: none; transition: background-color .15s, color .15s, border-color .15s; }
.dsh-rk-remove-btn:hover:not(:disabled) { color: #ff9ca2; background: var(--rk-bad-soft); border-color: transparent; }
.dsh-rk-grip { flex: none; width: 16px; display: inline-flex; align-items: center; justify-content: center; color: #5f6571; opacity: .9; margin-left: 0; }
.dsh-rk-rulecard.is-candidate:hover .dsh-rk-grip { color: var(--rk-hue-ink, var(--rk-sub)); }
.dsh-rk-rulecard.is-candidate { align-items: stretch; gap: 8px; background: transparent; border: 0; border-bottom: 1px solid var(--rk-line-soft); border-left: 3px solid transparent; border-radius: 0; padding: 12px 8px 12px 5px; cursor: grab; box-shadow: none; }
.dsh-rk-rulecard.is-candidate:last-child { border-bottom-color: transparent; }
.dsh-rk-rulecard.is-candidate:hover { background: linear-gradient(95deg, var(--rk-hue-tint, var(--rk-brand-soft)) 0%, transparent 78%), #14161a; border: 1px solid var(--rk-hue-line, #23262d); border-left: 3px solid var(--rk-hue, var(--rk-brand)); border-radius: var(--rk-radius-item); padding: 12px 8px 12px 5px; transform: none; box-shadow: none; }
.dsh-rk-rulecard.is-candidate:active { cursor: grabbing; }
.dsh-rk-rulecard.is-candidate.is-dragging { opacity: .45; border-color: var(--rk-brand-line); box-shadow: none; transform: none; }
.dsh-rk-rulecard.is-local[draggable="true"] { cursor: grab; }
.dsh-rk-rulecard.is-local[draggable="true"]:active { cursor: grabbing; }
.dsh-rk-rulecard.is-local.is-dragging { opacity: .45; border-color: var(--rk-brand-line); box-shadow: none; }
.dsh-rk-rulecard.is-drop-before { box-shadow: 0 -2px 0 0 var(--rk-hue, var(--rk-brand)); border-color: var(--rk-hue-line, var(--rk-brand-line-soft)); }
.dsh-rk-rulecard.is-drop-after { box-shadow: 0 2px 0 0 var(--rk-hue, var(--rk-brand)); border-color: var(--rk-hue-line, var(--rk-brand-line-soft)); }
.dsh-rk-drop-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; min-height: 128px; border: 1px dashed var(--rk-line-strong); border-radius: var(--rk-radius-item); color: var(--rk-faint); font-size: 12px; text-align: center; padding: 16px; background: rgba(9, 10, 13, .4); }
.dsh-rk-drop-icon { width: 34px; height: 34px; border-radius: 9px; display: flex; align-items: center; justify-content: center; background: var(--rk-brand-soft); color: var(--rk-brand); }

/* candidate filters */
.dsh-rk-filters { display: flex; align-items: center; gap: 8px; padding: 0 16px; flex: none; }
.dsh-rk-search { flex: 1; min-width: 0; height: 34px; display: flex; align-items: center; gap: 7px; border-radius: var(--rk-radius-control); border: 1px solid var(--rk-line); background: #0a0b0e; padding: 0 9px; color: var(--rk-faint); transition: border-color .16s; }
.dsh-rk-search:focus-within { border-color: var(--rk-brand-line); }
.dsh-rk-search input { appearance: none; flex: 1; min-width: 0; height: 100%; background: transparent; border: 0; outline: 0; padding: 0; color: var(--rk-text); font-size: 12px; }
.dsh-rk-search input::placeholder { color: var(--rk-faint); }
.dsh-rk-search input::-webkit-search-cancel-button { display: none; }
.dsh-rk-search-clear { appearance: none; border: 0; background: transparent; color: var(--rk-faint); width: 20px; height: 20px; padding: 0; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; flex: none; }
.dsh-rk-search-clear:hover { color: var(--rk-text); background: var(--rk-hover-soft); }
.dsh-rk-select-wrap.is-tag-filter { height: 34px; flex: none; padding: 0 8px 0 10px; background: #13151a; border-color: #23262d; }
.dsh-rk-select-wrap.is-tag-filter select { max-width: 130px; font-size: 11.5px; color: var(--rk-sub); padding-right: 16px; }
.dsh-rk-cat-filters { display: flex; align-items: center; gap: 3px; flex-wrap: wrap; padding: 11px 16px 9px; flex: none; }
.dsh-rk-cat-filters .dsh-rk-filter-chip { appearance: none; display: inline-flex; align-items: center; gap: 6px; border: 1px solid transparent; background: transparent; color: var(--rk-sub); padding: 5px 9px; border-radius: var(--rk-radius-small); font-size: 11.5px; font-weight: 560; line-height: 1.5; white-space: nowrap; transition: background-color .15s, color .15s, border-color .15s; }
.dsh-rk-cat-filters .dsh-rk-filter-chip[data-tone]::before { content: ""; width: 5px; height: 5px; border-radius: 50%; background: var(--rk-hue, var(--rk-faint)); flex: none; }
.dsh-rk-cat-filters .dsh-rk-filter-chip:hover { background: var(--rk-hue-tint, var(--rk-hover)); color: var(--rk-hue-ink, var(--rk-text)); }
.dsh-rk-cat-filters .dsh-rk-filter-chip.is-active { background: var(--rk-hue-tint-strong, rgba(139, 148, 255, .14)); border-color: var(--rk-hue-line, rgba(139, 148, 255, .25)); color: var(--rk-hue-ink, var(--rk-text)); font-weight: 620; box-shadow: none; }

/* ── Library: filters / list / editor ────────────────── */
.dsh-rk-library { display: grid; grid-template-columns: 188px minmax(280px, .82fr) minmax(390px, 1.18fr); gap: 12px; flex: 0 0 auto; align-items: start; min-height: 0; max-height: none; }
.dsh-rk-lib-filters, .dsh-rk-lib-list, .dsh-rk-lib-editor { display: flex; flex-direction: column; overflow: hidden; min-height: 0; }
.dsh-rk-lib-filters { padding: 14px 10px 12px; gap: 4px; min-height: 280px; }
.dsh-rk-lib-list, .dsh-rk-lib-editor { min-height: 520px; }
.dsh-rk-lib-list { max-height: min(calc(68vh / var(--rk-zoom)), 690px); }
.dsh-rk-lib-editor { max-height: min(calc(74vh / var(--rk-zoom)), 760px); }
.dsh-rk-filter-block { display: flex; flex-direction: column; gap: 2px; padding: 9px 2px 10px; border-bottom: 1px solid var(--rk-line-soft); }
.dsh-rk-filter-block:last-of-type { border-bottom: 0; }
.dsh-rk-filter-block h3 { margin: 3px 8px 5px; color: var(--rk-faint); font-size: 10.5px; font-weight: 600; letter-spacing: .06em; }
.dsh-rk-status-filter, .dsh-rk-tax-filter { appearance: none; width: 100%; min-height: 30px; display: flex; align-items: center; gap: 8px; padding: 4px 8px; border: 1px solid transparent; border-radius: var(--rk-radius-small); background: transparent; color: var(--rk-sub); text-align: left; font-size: 12px; line-height: 1.5; transition: background-color .15s, color .15s, border-color .15s; }
.dsh-rk-status-filter:hover, .dsh-rk-tax-filter:hover { background: var(--rk-hover); color: var(--rk-text); }
.dsh-rk-status-filter.is-active { background: rgba(139, 148, 255, .1); color: var(--rk-text); font-weight: 600; }
.dsh-rk-status-filter span { flex: 1; min-width: 0; }
.dsh-rk-status-filter b { color: var(--rk-faint); font: 500 10.5px var(--rk-mono); font-variant-numeric: tabular-nums; }
.dsh-rk-status-filter.is-active b { color: #c2c8ff; }
.dsh-rk-status-dot { width: 5px; height: 5px; border-radius: 50%; display: inline-block; flex: none; background: var(--rk-faint); }
.dsh-rk-status-dot.is-all { visibility: hidden; }
.dsh-rk-status-dot.is-active { background: var(--rk-good); }
.dsh-rk-status-dot.is-disabled { background: var(--rk-warn); }
.dsh-rk-status-dot.is-archived { background: var(--rk-faint); }
.dsh-rk-status-dot.is-deleted { background: var(--rk-bad); }
.dsh-rk-tax-filter[data-tone] { gap: 8px; }
.dsh-rk-tax-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--rk-hue, var(--rk-faint)); flex: none; }
.dsh-rk-tax-filter[data-tone]:hover { background: var(--rk-hue-tint); color: var(--rk-text); }
.dsh-rk-tax-filter[data-tone].is-active { background: var(--rk-hue-tint-strong); border-color: var(--rk-hue-line); color: var(--rk-hue-ink); font-weight: 620; }
.dsh-rk-taxonomy-filter-tags { display: flex; flex-wrap: wrap; gap: 5px; padding: 0 4px; }
.dsh-rk-taxonomy-filter-tags .dsh-rk-filter-chip { appearance: none; display: inline-flex; align-items: center; height: 25px; padding: 0 8px; border: 1px solid var(--rk-line); border-radius: var(--rk-radius-chip); background: rgba(9, 10, 13, .45); color: var(--rk-faint); font-size: 10.5px; white-space: nowrap; line-height: 1.5; transition: background-color .15s, color .15s, border-color .15s; }
.dsh-rk-taxonomy-filter-tags .dsh-rk-filter-chip:hover { color: var(--rk-sub); border-color: var(--rk-line-strong); }
.dsh-rk-taxonomy-filter-tags .dsh-rk-filter-chip.is-active { background: var(--rk-brand-soft); border-color: rgba(139, 148, 255, .3); color: #c7ccff; font-weight: 600; }
.dsh-rk-btn.is-ghost.dsh-rk-manage-tax { margin-top: auto; align-self: flex-start; justify-content: flex-start; height: 32px; min-height: 32px; padding: 0 8px; color: var(--rk-faint); font-size: 11.5px; text-align: left; white-space: normal; }
.dsh-rk-btn.is-ghost.dsh-rk-manage-tax:hover:not(:disabled) { color: var(--rk-text); background: var(--rk-hover); }
.dsh-rk-lib-list-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; padding: 17px 18px 12px; flex: none; }
.dsh-rk-lib-list-head .dsh-rk-btn.is-primary { flex: none; min-height: 32px; padding: 3px 11px; font-size: 12px; }
.dsh-rk-lib-tools { display: flex; gap: 8px; padding: 0 14px 10px; flex: none; }
.dsh-rk-select-wrap.is-sort { flex: none; height: 34px; padding: 0 8px 0 10px; background: #13151a; border-color: #23262d; }
.dsh-rk-select-wrap.is-sort select { max-width: 96px; font-size: 11.5px; color: var(--rk-sub); padding-right: 14px; }
.dsh-rk-lib-list-scroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 0 10px 14px; display: flex; flex-direction: column; gap: 5px; overscroll-behavior: contain; }
.dsh-rk-lib-item { appearance: none; width: 100%; min-width: 0; display: flex; flex-direction: column; gap: 4px; padding: 10px 11px 9px; border: 1px solid transparent; border-radius: var(--rk-radius-item); background: transparent; color: var(--rk-text); text-align: left; cursor: pointer; outline: none; box-shadow: none; transition: background-color .15s, border-color .15s; }
.dsh-rk-lib-item:hover { background: linear-gradient(100deg, var(--rk-hue-tint, var(--rk-brand-soft)) 0%, transparent 80%), #14161a; border-color: var(--rk-hue-line, #23262d); }
.dsh-rk-lib-item.is-selected { background: linear-gradient(100deg, var(--rk-hue-tint-strong, rgba(139, 148, 255, .19)) 0%, rgba(0, 0, 0, 0) 78%), #15171d; border-color: var(--rk-hue-line, var(--rk-line-strong)); box-shadow: inset 3px 0 0 var(--rk-hue, var(--rk-brand)); }
.dsh-rk-lib-item.is-selected:hover { background: linear-gradient(100deg, var(--rk-hue-tint-strong, rgba(139, 148, 255, .19)) 0%, rgba(0, 0, 0, 0) 80%), #181b21; border-color: var(--rk-hue-line, var(--rk-line-strong)); }
.dsh-rk-lib-item-top { display: flex; align-items: center; justify-content: space-between; gap: 7px; min-width: 0; }
.dsh-rk-lib-item h3 { margin: 0; min-width: 0; color: var(--rk-text); font-size: 12.5px; font-weight: 640; line-height: 1.45; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsh-rk-lib-item p { margin: 0; color: var(--rk-sub); font-size: 11.5px; line-height: 1.5; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow-wrap: anywhere; }
.dsh-rk-lib-item.is-muted h3 { color: var(--rk-sub); }
.dsh-rk-lib-item .dsh-rk-card-meta { margin-top: 2px; }
.dsh-rk-status-inline { display: inline-flex; align-items: center; gap: 5px; color: var(--rk-sub); font-size: 10.5px; white-space: nowrap; flex: none; }
.dsh-rk-status-inline i { width: 5px; height: 5px; border-radius: 50%; background: currentColor; display: inline-block; }
.dsh-rk-status-inline.is-active { color: var(--rk-good); }
.dsh-rk-status-inline.is-disabled { color: var(--rk-warn); }
.dsh-rk-status-inline.is-archived { color: var(--rk-faint); }
.dsh-rk-status-inline.is-deleted { color: var(--rk-bad); }

/* editor */
.dsh-rk-lib-editor { outline: none; }
.dsh-rk-editor-head { padding: 17px 18px 11px; border-bottom: 1px solid var(--rk-line-soft); align-items: flex-start; }
.dsh-rk-lib-editor .dsh-rk-card-head h2::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: var(--rk-hue, var(--rk-faint)); flex: none; }
.dsh-rk-editor-head-right { display: flex; align-items: center; justify-content: flex-end; flex-wrap: wrap; gap: 8px; flex: none; padding-top: 1px; }
.dsh-rk-save-state { display: inline-flex; align-items: center; gap: 5px; color: var(--rk-faint); font-size: 10.5px; white-space: nowrap; }
.dsh-rk-save-state i { width: 5px; height: 5px; border-radius: 50%; background: var(--rk-good); display: inline-block; }
.dsh-rk-save-state svg { display: none !important; }
.dsh-rk-save-state.is-dirty { color: var(--rk-warn); }
.dsh-rk-save-state.is-dirty i { background: var(--rk-warn); }
.dsh-rk-editor-head-right .dsh-rk-btn.is-ghost.is-small { gap: 5px; padding: 3px 7px; color: var(--rk-sub); font-size: 11px; }
.dsh-rk-editor-scroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 14px 18px 16px; display: flex; flex-direction: column; gap: 12px; overscroll-behavior: contain; }
.dsh-rk-field { display: flex; flex-direction: column; gap: 5px; min-width: 0; color: var(--rk-sub); font-size: 11px; font-weight: 550; }
.dsh-rk-field > span { color: var(--rk-faint); font-size: 10.5px; font-weight: 600; letter-spacing: .04em; }
.dsh-rk-field > input, .dsh-rk-field textarea, .dsh-rk-taxonomy-add input, .dsh-rk-taxonomy-row input, .dsh-rk-native-select select { width: 100%; border: 1px solid var(--rk-line); border-radius: var(--rk-radius-control); background: var(--rk-well); color: var(--rk-text); outline: 0; box-shadow: none; transition: border-color .16s, background-color .16s; }
.dsh-rk-field > input { height: 36px; padding: 0 11px; font-size: 13.5px; font-weight: 600; }
.dsh-rk-field textarea { padding: 10px 11px; line-height: 1.7; font-family: var(--rk-mono); font-size: 11.8px; tab-size: 2; }
.dsh-rk-field > input::placeholder, .dsh-rk-field textarea::placeholder, .dsh-rk-taxonomy input::placeholder { color: var(--rk-faint); }
.dsh-rk-field > input:focus, .dsh-rk-field textarea:focus, .dsh-rk-taxonomy-add input:focus, .dsh-rk-taxonomy-row input:focus, .dsh-rk-native-select select:focus { border-color: var(--rk-hue, var(--rk-brand-line)); background: #0f1217; box-shadow: none; }
.dsh-rk-field > input:disabled, .dsh-rk-field textarea:disabled, .dsh-rk-tag-toggle:disabled, .dsh-rk-native-select select:disabled { opacity: .56; }
.dsh-rk-field-row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.dsh-rk-native-select { position: relative; display: flex; align-items: center; }
.dsh-rk-native-select select { appearance: none; width: 100%; height: 36px; padding: 0 28px 0 10px; font-size: 12px; font-weight: 500; cursor: pointer; }
.dsh-rk-native-select svg { position: absolute; right: 9px; pointer-events: none; color: var(--rk-faint); }
.dsh-rk-tag-editor { display: flex; flex-wrap: wrap; gap: 6px; }
.dsh-rk-tag-toggle { appearance: none; display: inline-flex; align-items: center; gap: 5px; height: 25px; padding: 0 8px; border: 1px solid var(--rk-line); border-radius: 5px; background: transparent; color: var(--rk-faint); font-size: 11px; line-height: 1.55; white-space: nowrap; transition: background-color .15s, color .15s, border-color .15s; }
.dsh-rk-tag-toggle:hover:not(:disabled) { color: var(--rk-sub); border-color: var(--rk-line-strong); }
.dsh-rk-tag-toggle.is-on { color: var(--rk-hue-ink, var(--rk-brand-strong)); border-color: var(--rk-hue-line, rgba(139, 148, 255, .35)); background: var(--rk-hue-tint-strong, var(--rk-brand-soft)); font-weight: 600; box-shadow: none; }
.dsh-rk-tag-toggle i { width: 4px; height: 4px; border-radius: 50%; background: currentColor; display: inline-block; }
.dsh-rk-field-between { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.dsh-rk-field-between small { color: var(--rk-faint); font-size: 10px; font-weight: 400; letter-spacing: 0; }
.dsh-rk-body-field textarea { resize: vertical; min-height: 208px; max-height: calc(46vh / var(--rk-zoom)); background: var(--rk-well); }
.dsh-rk-editor-usage { display: flex; flex-direction: column; gap: 4px; border-top: 1px solid var(--rk-hue-line, var(--rk-line-soft)); padding-top: 11px; }
.dsh-rk-editor-usage h3 { margin: 0; color: var(--rk-faint); font-size: 10.5px; font-weight: 600; letter-spacing: .04em; }
.dsh-rk-editor-usage p { margin: 0; color: var(--rk-sub); font-size: 11.5px; line-height: 1.6; overflow-wrap: anywhere; }
.dsh-rk-editor-foot { flex: none; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 16px; border-top: 1px solid var(--rk-line-soft); background: #0d0e11; }
.dsh-rk-editor-save { display: flex; align-items: center; gap: 10px; margin-left: auto; }
.dsh-rk-editor-save .dsh-rk-muted { font-size: 10.5px; }
.dsh-rk-editor-foot .dsh-rk-btn.is-primary { min-height: 34px; padding: 3px 14px; font-size: 12.5px; }

/* ── Empty states, alerts, modal helpers ─────────────── */
.dsh-rk-empty { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 7px; padding: 30px 20px; text-align: center; color: var(--rk-sub); }
.dsh-rk-empty-mark { width: 42px; height: 42px; border-radius: 9px; display: flex; align-items: center; justify-content: center; margin-bottom: 2px; color: var(--rk-faint); background: rgba(139, 148, 255, .08); border: 1px solid rgba(139, 148, 255, .16); }
.dsh-rk-empty-title { color: var(--rk-sub); font-size: 12.5px; font-weight: 620; }
.dsh-rk-empty-hint { max-width: 280px; color: var(--rk-faint); font-size: 11.5px; line-height: 1.6; }
.dsh-rk-alert { margin: 0 0 10px; padding: 9px 11px; border: 1px solid var(--rk-line); border-radius: var(--rk-radius-control); background: var(--rk-well); color: var(--rk-sub); font-size: 12px; line-height: 1.6; overflow-wrap: anywhere; }
.dsh-rk-alert.is-error { color: var(--rk-bad); border-color: var(--rk-bad-line); background: var(--rk-bad-soft); }
.dsh-rk-alert.is-warn { color: var(--rk-warn); border-color: var(--rk-warn-line); background: var(--rk-warn-soft); }
.dsh-rk-dialog-text { margin: 0; color: var(--rk-sub); line-height: 1.7; }

/* ── Markdown ───────────────────────────────────────── */
.dsh-rk-mdpane { border: 1px solid var(--rk-line); border-radius: var(--rk-radius-control); background: var(--rk-well); overflow: hidden; }
.dsh-rk-mdpane-bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 30px; padding: 4px 6px 4px 10px; border-bottom: 1px solid var(--rk-line-soft); background: #0d0e11; }
.dsh-rk-mdpane-mode { display: inline-flex; align-items: center; gap: 6px; color: var(--rk-faint); font-size: 10.5px; font-weight: 600; letter-spacing: .04em; }
.dsh-rk-mdpane-mode::before { content: ""; width: 5px; height: 5px; border-radius: 50%; background: var(--rk-brand); }
.dsh-rk-mdpane-body { padding: 10px 12px; overflow-y: auto; }
.dsh-rk-mdpane.is-popover .dsh-rk-mdpane-body { max-height: 230px; }
.dsh-rk-mdpane.is-history { margin-top: 8px; background: #0d0e11; }
.dsh-rk-mdpane.is-history .dsh-rk-mdpane-body { max-height: 220px; }
.dsh-rk-md-toggle { appearance: none; display: inline-flex; align-items: center; gap: 5px; padding: 4px 9px; border-radius: var(--rk-radius-small); border: 1px solid var(--rk-line-strong); background: var(--rk-surface-2); color: var(--rk-sub); font-size: 10.5px; font-weight: 600; white-space: nowrap; transition: background-color .15s, border-color .15s, color .15s; }
.dsh-rk-md-toggle:hover { background: var(--rk-surface-3); color: var(--rk-text); }
.dsh-rk-md-toggle.is-active { background: var(--rk-brand-soft); border-color: var(--rk-brand-line-soft); color: var(--rk-brand-strong); }
.dsh-rk-md-raw { margin: 0; padding: 0; white-space: pre-wrap; overflow-wrap: anywhere; color: var(--rk-sub); font-family: var(--rk-mono); font-size: 11.5px; line-height: 1.7; }
.dsh-rk-md-empty { margin: 0; color: var(--rk-faint); font-size: 12px; }
.dsh-rk-md { color: var(--rk-sub); font-size: 12.5px; line-height: 1.72; overflow-wrap: anywhere; }
.dsh-rk-md > :first-child { margin-top: 0; }
.dsh-rk-md > :last-child { margin-bottom: 0; }
.dsh-rk-md h1, .dsh-rk-md h2, .dsh-rk-md h3, .dsh-rk-md h4, .dsh-rk-md h5, .dsh-rk-md h6 { margin: 14px 0 7px; color: var(--rk-text); font-weight: 650; line-height: 1.35; }
.dsh-rk-md h1 { font-size: 20px; }
.dsh-rk-md h2 { font-size: 16px; padding-bottom: 5px; border-bottom: 1px solid var(--rk-line); }
.dsh-rk-md h3 { font-size: 14px; }
.dsh-rk-md h4, .dsh-rk-md h5, .dsh-rk-md h6 { font-size: 12.5px; color: var(--rk-sub); }
.dsh-rk-md p { margin: 8px 0; }
.dsh-rk-md strong { color: var(--rk-text); font-weight: 650; }
.dsh-rk-md em { color: inherit; }
.dsh-rk-md del { color: var(--rk-faint); }
.dsh-rk-md a { color: var(--rk-brand-strong); text-decoration: underline; text-decoration-color: var(--rk-brand-line-soft); text-underline-offset: 2px; }
.dsh-rk-md a:hover { color: var(--rk-brand-hover); }
.dsh-rk-md-inline-code { padding: 1px 5px; border-radius: 4px; background: var(--rk-surface-2); border: 1px solid var(--rk-line); color: var(--rk-text); font-family: var(--rk-mono); font-size: .92em; }
.dsh-rk-md-code { margin: 10px 0; padding: 11px 12px; border-radius: var(--rk-radius-control); background: var(--rk-well); border: 1px solid var(--rk-line); color: var(--rk-text); font-family: var(--rk-mono); font-size: 11.5px; line-height: 1.65; overflow-x: auto; white-space: pre; }
.dsh-rk-md blockquote { margin: 9px 0; padding: 5px 12px; border-left: 3px solid var(--rk-brand); border-radius: 0 var(--rk-radius-small) var(--rk-radius-small) 0; background: var(--rk-hover-soft); color: var(--rk-sub); }
.dsh-rk-md blockquote p { margin: 4px 0; }
.dsh-rk-md ul, .dsh-rk-md ol { margin: 8px 0; padding-left: 22px; }
.dsh-rk-md li { margin: 3px 0; }
.dsh-rk-md li::marker { color: var(--rk-brand); font-weight: 650; }
.dsh-rk-md hr { border: 0; height: 1px; margin: 14px 0; background: var(--rk-line-strong); }
.dsh-rk-mdeditor { border: 1px solid var(--rk-line); border-radius: var(--rk-radius-control); overflow: hidden; background: var(--rk-well); transition: border-color .16s; }
.dsh-rk-mdeditor:focus-within { border-color: var(--rk-brand-line); }
.dsh-rk-md-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 6px 7px 6px 8px; border-bottom: 1px solid var(--rk-line-soft); background: #0d0e11; flex-wrap: wrap; }
.dsh-rk-md-tools { display: flex; align-items: center; gap: 3px; flex-wrap: wrap; min-width: 0; }
.dsh-rk-md-tool { appearance: none; border: 1px solid transparent; background: transparent; color: var(--rk-sub); min-width: 27px; height: 27px; padding: 0 6px; border-radius: var(--rk-radius-small); display: inline-flex; align-items: center; justify-content: center; font-size: 11.5px; font-weight: 600; transition: background-color .13s, color .13s; }
.dsh-rk-md-tool.is-text { font-weight: 560; padding: 0 8px; }
.dsh-rk-md-tool:hover:not(:disabled) { color: var(--rk-text); background: var(--rk-hover); }
.dsh-rk-md-tool:active:not(:disabled) { transform: translateY(1px); }
.dsh-rk-md-tool:disabled { opacity: .38; }
.dsh-rk-md-tool-sep { width: 1px; height: 15px; background: var(--rk-line); margin: 0 3px; }
.dsh-rk-md-preview-label { color: var(--rk-faint); font-size: 11px; font-weight: 600; padding-left: 4px; }
.dsh-rk-mdeditor textarea.dsh-rk-md-textarea { display: block; width: 100%; min-height: 230px; max-height: calc(50vh / var(--rk-zoom)); resize: vertical; border: 0; border-radius: 0; outline: 0; background: transparent; box-shadow: none; color: var(--rk-text); padding: 12px 13px; line-height: 1.7; font-family: var(--rk-mono); font-size: 12px; tab-size: 2; }
.dsh-rk-mdeditor textarea.dsh-rk-md-textarea:focus { border: 0; background: transparent; box-shadow: none; }
.dsh-rk-md-textarea::placeholder { color: var(--rk-faint); }
.dsh-rk-md-textarea:disabled { opacity: .56; }
.dsh-rk-md-preview { min-height: 230px; max-height: calc(50vh / var(--rk-zoom)); padding: 12px 14px; overflow-y: auto; background: var(--rk-well); }
.dsh-rk-mdeditor.is-disabled .dsh-rk-md-toolbar { opacity: .75; }

/* ── Detail popover ──────────────────────────────────── */
.dsh-rk-popover { position: fixed; z-index: 4200; max-height: min(calc(78vh / var(--rk-zoom)), 560px); overflow-y: auto; display: flex; flex-direction: column; background: #14161a; color: var(--rk-text); border: 1px solid #2f333c; border-radius: var(--rk-radius-panel); padding: 15px 16px 13px; box-shadow: 0 16px 42px rgba(0, 0, 0, .56); animation: dsh-rk-pop .18s ease-out; }
.dsh-rk-popover-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.dsh-rk-popover-kicker { display: flex; align-items: center; gap: 8px; min-width: 0; flex-wrap: wrap; }
.dsh-rk-popover h2 { margin: 10px 0 5px; color: var(--rk-text); font-size: 17px; font-weight: 640; line-height: 1.35; overflow-wrap: anywhere; }
.dsh-rk-popover-meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.dsh-rk-popover-section { margin-top: 13px; min-height: 0; }
.dsh-rk-popover-section h3 { margin: 0 0 6px; color: var(--rk-faint); font-size: 10.5px; font-weight: 600; letter-spacing: .05em; }
.dsh-rk-popover-body { max-height: 190px; overflow-y: auto; white-space: pre-wrap; overflow-wrap: anywhere; color: var(--rk-sub); font-size: 12px; line-height: 1.65; padding: 9px 10px; border: 1px solid var(--rk-line); border-radius: var(--rk-radius-control); background: #0b0c0f; }
.dsh-rk-usage-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 5px; color: var(--rk-sub); font-size: 11.5px; }
.dsh-rk-usage-list li span { display: block; padding-left: 10px; color: var(--rk-faint); font-size: 10.5px; overflow-wrap: anywhere; }
.dsh-rk-popover-foot { display: flex; justify-content: flex-end; flex: none; margin-top: 14px; padding-top: 11px; border-top: 1px solid var(--rk-line-soft); }
@keyframes dsh-rk-pop { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }

/* ── Modals, preview, history, taxonomy ──────────────── */
.dsh-rk-modal-backdrop { position: fixed; inset: 0; z-index: 4600; display: flex; align-items: center; justify-content: center; padding: calc(16px / var(--rk-zoom)); background: rgba(4, 5, 8, .68); backdrop-filter: blur(5px); animation: dsh-rk-fade .16s ease-out; }
.dsh-rk-modal { max-height: min(calc(86vh / var(--rk-zoom)), 820px); display: flex; flex-direction: column; overflow: hidden; background: #111316; color: var(--rk-text); border: 1px solid #2e323b; border-radius: var(--rk-radius-panel); box-shadow: 0 24px 64px rgba(0, 0, 0, .6); animation: dsh-rk-modal-in .18s ease-out; }
.dsh-rk-modal-head { flex: none; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 16px 18px 12px; border-bottom: 1px solid var(--rk-line-soft); }
.dsh-rk-modal-head h2 { margin: 0; color: var(--rk-text); font-size: 16px; font-weight: 640; }
.dsh-rk-modal-body { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 14px 18px; }
.dsh-rk-modal-foot { flex: none; display: flex; align-items: center; justify-content: flex-end; gap: 8px; padding: 11px 18px; border-top: 1px solid var(--rk-line-soft); }
@keyframes dsh-rk-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes dsh-rk-modal-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }

.dsh-rk-preview-loading { display: flex; align-items: center; justify-content: center; gap: 8px; padding: 32px; color: var(--rk-sub); }
.dsh-rk-preview-path { display: flex; align-items: center; gap: 7px; margin-bottom: 10px; color: var(--rk-faint); font: 500 10.5px var(--rk-mono); overflow-wrap: anywhere; }
.dsh-rk-preview-sync { display: inline-flex; align-items: center; gap: 6px; margin-bottom: 11px; padding: 4px 9px; border-radius: var(--rk-radius-small); border: 1px solid var(--rk-line); color: var(--rk-sub); font-size: 11px; font-weight: 560; }
.dsh-rk-preview-sync span { display: inline-flex; }
.dsh-rk-preview-sync.is-synced { color: var(--rk-good); border-color: var(--rk-good-line); background: var(--rk-good-soft); }
.dsh-rk-preview-sync.is-pending { color: var(--rk-warn); border-color: var(--rk-warn-line); background: var(--rk-warn-soft); }
.dsh-rk-preview-tabs, .dsh-rk-taxonomy-tabs { display: flex; width: max-content; max-width: 100%; align-self: flex-start; gap: 3px; margin-bottom: 10px; padding: 3px; border-radius: var(--rk-radius-control); border: 1px solid var(--rk-line); background: var(--rk-well); }
.dsh-rk-preview-tabs button, .dsh-rk-taxonomy-tabs button { appearance: none; display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px; border: 0; border-radius: var(--rk-radius-small); background: transparent; color: var(--rk-sub); font-size: 11.5px; font-weight: 560; }
.dsh-rk-preview-tabs button:hover, .dsh-rk-taxonomy-tabs button:hover { color: var(--rk-text); }
.dsh-rk-preview-tabs button.is-active, .dsh-rk-taxonomy-tabs button.is-active { background: rgba(139, 148, 255, .15); color: #f2f3ff; font-weight: 600; box-shadow: none; }
.dsh-rk-taxonomy-tabs button span { color: var(--rk-faint); font: 500 10px var(--rk-mono); }
.dsh-rk-preview-code { margin: 0; padding: 12px 13px; min-height: 220px; max-height: calc(44vh / var(--rk-zoom)); overflow: auto; white-space: pre-wrap; overflow-wrap: anywhere; tab-size: 2; color: var(--rk-text); background: var(--rk-well); border: 1px solid var(--rk-line); border-radius: var(--rk-radius-control); font: 11.5px/1.65 var(--rk-mono); }
.dsh-rk-preview-bar { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-bottom: 10px; }
.dsh-rk-preview-bar .dsh-rk-preview-tabs { margin-bottom: 0; }
.dsh-rk-preview-rendered { min-height: 220px; max-height: calc(44vh / var(--rk-zoom)); overflow: auto; padding: 13px 15px; border-radius: var(--rk-radius-control); border: 1px solid var(--rk-line); background: var(--rk-well); }
.dsh-rk-preview-note { margin: 9px 0 0; color: var(--rk-faint); font-size: 10.5px; }

.dsh-rk-history-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
.dsh-rk-history-head strong { font-size: 13px; overflow-wrap: anywhere; }
.dsh-rk-history-head span { color: var(--rk-faint); font-size: 10.5px; white-space: nowrap; }
.dsh-rk-history-note { margin: 6px 0 12px; color: var(--rk-faint); font-size: 11px; line-height: 1.6; }
.dsh-rk-history-list { display: flex; flex-direction: column; gap: 8px; }
.dsh-rk-history-item { padding: 10px 11px; border: 1px solid var(--rk-line); border-radius: var(--rk-radius-item); background: #0a0b0e; }
.dsh-rk-history-line { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
.dsh-rk-history-seq { font-weight: 650; font-size: 12.5px; }
.dsh-rk-reason { padding: 1px 6px; border-radius: 4px; background: var(--rk-hover-soft); color: var(--rk-sub); font-size: 9.5px; }
.dsh-rk-reason.is-create { color: var(--rk-good); background: var(--rk-good-soft); }
.dsh-rk-reason.is-save { color: var(--rk-brand-strong); background: var(--rk-brand-soft); }
.dsh-rk-reason.is-restore { color: var(--rk-warn); background: var(--rk-warn-soft); }
.dsh-rk-history-line time { margin-left: auto; color: var(--rk-faint); font-size: 10px; white-space: nowrap; }
.dsh-rk-history-title { margin-top: 5px; color: var(--rk-sub); font-size: 12px; font-weight: 550; overflow-wrap: anywhere; }
.dsh-rk-history-sub { margin-top: 2px; color: var(--rk-faint); font-size: 10.5px; }
.dsh-rk-history-sub:empty { display: none; }
.dsh-rk-history-body { margin: 8px 0 0; padding: 9px 10px; max-height: 170px; overflow-y: auto; white-space: pre-wrap; overflow-wrap: anywhere; color: var(--rk-sub); background: #14161a; border: 1px solid var(--rk-line-soft); border-radius: var(--rk-radius-small); font: 10.8px/1.6 var(--rk-mono); }
.dsh-rk-history-actions { display: flex; align-items: center; justify-content: flex-end; gap: 6px; margin-top: 8px; flex-wrap: wrap; }
.dsh-rk-history-actions .dsh-rk-btn.is-small { min-height: 27px; }

.dsh-rk-taxonomy-add { display: flex; gap: 7px; margin-bottom: 11px; }
.dsh-rk-taxonomy-add input { flex: 1; min-width: 0; height: 34px; padding: 0 10px; font-size: 12.5px; }
.dsh-rk-taxonomy-list { display: flex; flex-direction: column; gap: 4px; max-height: 300px; overflow-y: auto; }
.dsh-rk-taxonomy-row { display: flex; align-items: center; gap: 5px; min-height: 36px; padding: 3px 5px 3px 10px; border: 1px solid transparent; border-radius: var(--rk-radius-control); background: #0a0b0e; }
.dsh-rk-taxonomy-row:focus-within { border-color: var(--rk-line-strong); }
.dsh-rk-taxonomy-name { flex: 1; min-width: 0; font-size: 12.5px; overflow-wrap: anywhere; }
.dsh-rk-taxonomy-row input { flex: 1; min-width: 0; height: 29px; padding: 4px 8px; font-size: 12px; }
.dsh-rk-taxonomy-empty { padding: 25px 10px; text-align: center; color: var(--rk-faint); font-size: 12px; }
.dsh-rk-taxonomy-confirm { display: flex; flex-direction: column; gap: 8px; margin-top: 12px; padding: 10px 11px; border: 1px solid var(--rk-bad-line); border-radius: var(--rk-radius-control); background: var(--rk-bad-soft); color: var(--rk-sub); font-size: 12px; }
.dsh-rk-taxonomy-confirm > div { display: flex; justify-content: flex-end; gap: 6px; }

/* ── Toast ───────────────────────────────────────────── */
.dsh-rk-toast { position: fixed; right: 22px; bottom: 22px; z-index: 5200; display: flex; align-items: center; gap: 9px; max-width: min(480px, calc((100vw - 32px) / var(--rk-zoom))); min-height: 44px; padding: 9px 12px 11px; overflow: hidden; border: 1px solid #30343d; border-radius: 10px; background: #14161b; color: var(--rk-text); box-shadow: 0 12px 34px rgba(0, 0, 0, .46); animation: dsh-rk-toast-in .22s cubic-bezier(.22, .8, .3, 1); }
.dsh-rk-toast-mark { width: 21px; height: 21px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; flex: none; color: var(--rk-good); background: var(--rk-good-soft); }
.dsh-rk-toast-text { font-size: 12px; overflow-wrap: anywhere; }
.dsh-rk-toast-undo { appearance: none; margin-left: 6px; padding: 3px 7px; border: 0; border-radius: 5px; background: transparent; color: var(--rk-brand-strong); font-size: 12px; font-weight: 650; white-space: nowrap; }
.dsh-rk-toast-undo:hover:not(:disabled) { background: var(--rk-brand-soft); }
.dsh-rk-toast-undo:disabled { opacity: .45; }
.dsh-rk-toast-timer { position: absolute; left: 0; bottom: 0; width: 100%; height: 2px; background: var(--rk-brand); transform-origin: left center; animation: dsh-rk-toast-timer 8s linear forwards; }
@keyframes dsh-rk-toast-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
@keyframes dsh-rk-toast-timer { from { transform: scaleX(1); } to { transform: scaleX(0); } }

/* ── AGENTS.md management + rule split ──────────────── */
.dsh-rk-agents-manage-wrap { display: inline-flex; }
.dsh-rk-agents-manage { gap: 5px; min-height: 32px; padding: 3px 9px; font-size: 12px; border: 1px solid #23262d; background: #13151a; color: var(--rk-sub); }
.dsh-rk-agents-manage:hover:not(:disabled) { color: var(--rk-text); border-color: var(--rk-line-strong); background: #191c22; }
.dsh-rk-agents-manage-caret { display: inline-flex; transition: transform .2s cubic-bezier(.22, .8, .3, 1); }
.dsh-rk-agents-manage-caret.is-open { transform: rotate(180deg); }
.dsh-rk-agents-menu { position: fixed; z-index: 4900; width: 264px; padding: 5px; border-radius: var(--rk-radius-control); border: 1px solid #2f333c; background: #14161a; box-shadow: 0 16px 42px rgba(0, 0, 0, .56); outline: none; animation: dsh-rk-menu-in .14s ease-out; display: flex; flex-direction: column; gap: 2px; }
.dsh-rk-agents-menu-item { appearance: none; display: flex; align-items: flex-start; gap: 8px; width: 100%; text-align: left; padding: 8px 9px; border: 0; border-radius: var(--rk-radius-small); background: transparent; color: var(--rk-sub); transition: background-color .12s, color .12s; }
.dsh-rk-agents-menu-item.is-active, .dsh-rk-agents-menu-item:hover { background: var(--rk-brand-soft); color: var(--rk-text); }
.dsh-rk-agents-menu-icon { display: inline-flex; padding-top: 2px; color: var(--rk-faint); }
.dsh-rk-agents-menu-text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.dsh-rk-agents-menu-text > span { font-size: 12px; font-weight: 600; color: var(--rk-text); }
.dsh-rk-agents-menu-text small { color: var(--rk-faint); font-size: 10.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 200px; }
.dsh-rk-agents-modal { width: min(780px, calc((100vw - 32px) / var(--rk-zoom))); max-height: min(calc(88vh / var(--rk-zoom)), 840px); transition: width .34s cubic-bezier(.22, .8, .3, 1); container-type: inline-size; }
.dsh-rk-agents-modal.is-split { width: min(1180px, calc((100vw - 32px) / var(--rk-zoom))); }
.dsh-rk-agents-head { flex: none; display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; padding: 15px 18px 12px; border-bottom: 1px solid var(--rk-line-soft); }
.dsh-rk-agents-heading { min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.dsh-rk-agents-kicker { display: inline-flex; align-items: center; gap: 6px; color: #9aa2ff; font-size: 10.5px; font-weight: 600; letter-spacing: .02em; }
.dsh-rk-agents-heading h2 { margin: 0; font-size: 17px; font-weight: 650; line-height: 1.3; color: var(--rk-text); }
.dsh-rk-agents-path { color: var(--rk-faint); font: 10.5px/1.4 var(--rk-mono); overflow-wrap: anywhere; }
.dsh-rk-agents-head-actions { flex: none; display: flex; align-items: center; gap: 7px; flex-wrap: wrap; justify-content: flex-end; }
.dsh-rk-agents-global-banner { flex: none; display: flex; align-items: center; gap: 7px; padding: 8px 18px; color: var(--rk-warn); background: var(--rk-warn-soft); border-bottom: 1px solid var(--rk-warn-line); font-size: 11.5px; font-weight: 600; }
.dsh-rk-agents-body { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 14px 18px; display: flex; flex-direction: column; gap: 10px; }
.dsh-rk-agents-body.is-split { overflow: hidden; padding: 12px 14px 10px; }
.dsh-rk-agents-notice { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 0; flex: none; }
.dsh-rk-alert.is-ok { color: var(--rk-good); border-color: var(--rk-good-line); background: var(--rk-good-soft); }
.dsh-rk-agents-load-error { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; }
.dsh-rk-agents-load-error .dsh-rk-alert { width: 100%; }
.dsh-rk-agents-single { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; gap: 10px; }
.dsh-rk-agents-view-bar { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex: none; }
.dsh-rk-agents-view-tabs { display: inline-flex; gap: 2px; padding: 3px; border-radius: var(--rk-radius-control); border: 1px solid var(--rk-line); background: var(--rk-well); }
.dsh-rk-agents-view-tabs button { appearance: none; border: 0; background: transparent; color: var(--rk-sub); padding: 4px 11px; border-radius: var(--rk-radius-small); font-size: 11.5px; font-weight: 560; }
.dsh-rk-agents-view-tabs button:hover { color: var(--rk-text); }
.dsh-rk-agents-view-tabs button.is-active { background: rgba(139, 148, 255, .15); color: #f2f3ff; font-weight: 600; }
.dsh-rk-agents-mode { display: inline-flex; align-items: center; gap: 6px; color: var(--rk-faint); font-size: 11px; font-weight: 560; }
.dsh-rk-agents-mode i { width: 5px; height: 5px; border-radius: 50%; background: currentColor; }
.dsh-rk-agents-mode.is-editing { color: var(--rk-brand-strong); }
.dsh-rk-agents-mode.is-editing i { background: var(--rk-brand); }
.dsh-rk-agents-editor-pane { flex: 1 1 auto; min-height: 280px; max-height: min(calc(58vh / var(--rk-zoom)), 600px); overflow-y: auto; padding: 14px 16px; border: 1px solid var(--rk-line); border-radius: var(--rk-radius-control); background: var(--rk-well); }
.dsh-rk-agents-editor-pane.is-editing { padding: 0; overflow: hidden; display: flex; }
.dsh-rk-agents-textarea { flex: 1 1 auto; width: 100%; min-height: 340px; resize: none; border: 0; outline: 0; background: transparent; color: var(--rk-text); padding: 13px 15px; font: 12px/1.7 var(--rk-mono); tab-size: 2; }
.dsh-rk-agents-textarea:focus { outline: none; }
.dsh-rk-agents-pre { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; color: var(--rk-sub); font: 11.5px/1.7 var(--rk-mono); }
.dsh-rk-agents-foot { flex-direction: column; align-items: stretch; gap: 8px; padding: 10px 18px; }
.dsh-rk-agents-foot.is-split { gap: 7px; padding: 9px 14px; }
.dsh-rk-agents-foot-row { display: flex; align-items: center; gap: 9px; width: 100%; flex-wrap: wrap; }
.dsh-rk-agents-foot-spacer { flex: 1 1 auto; }
.dsh-rk-agents-save-state { color: var(--rk-faint); font-size: 11px; }
.dsh-rk-agents-foot-note { display: flex; align-items: flex-start; gap: 6px; color: var(--rk-faint); font-size: 10.5px; line-height: 1.55; }
.dsh-rk-agents-foot-note svg { margin-top: 2px; flex: none; }
.dsh-rk-agents-included-count { font-size: 10.5px; }
.dsh-rk-agents-split { flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) 34px minmax(0, 1.08fr); align-items: stretch; gap: 0; }
.dsh-rk-agents-source, .dsh-rk-agents-candidates { min-width: 0; min-height: 0; display: flex; flex-direction: column; border: 1px solid var(--rk-line); border-radius: var(--rk-radius-panel); background: var(--rk-surface); overflow: hidden; }
.dsh-rk-agents-source { animation: dsh-rk-agents-source-in .34s cubic-bezier(.22, .8, .3, 1) both; }
.dsh-rk-agents-candidates { animation: dsh-rk-agents-fade-in .3s ease-out .08s both; }
.dsh-rk-agents-pane-head { flex: none; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 11px 13px 9px; border-bottom: 1px solid var(--rk-line-soft); flex-wrap: wrap; }
.dsh-rk-agents-pane-head h3 { margin: 0; display: flex; align-items: center; gap: 7px; font-size: 13px; font-weight: 640; color: var(--rk-text); }
.dsh-rk-agents-frozen { display: inline-flex; align-items: center; gap: 5px; margin-top: 3px; color: var(--rk-faint); font-size: 10px; }
.dsh-rk-agents-frozen i { width: 4px; height: 4px; border-radius: 50%; background: var(--rk-good); }
.dsh-rk-agents-source-body { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 12px 14px; }
.dsh-rk-agents-arrow { display: flex; align-items: center; justify-content: center; animation: dsh-rk-agents-arrow-in .34s ease-out .12s both; }
.dsh-rk-agents-arrow span { width: 26px; height: 26px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; color: var(--rk-brand-strong); background: var(--rk-brand-soft); border: 1px solid var(--rk-brand-line-soft); }
.dsh-rk-agents-candidate-scroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 10px 11px 12px; display: flex; flex-direction: column; gap: 9px; overscroll-behavior: contain; }
.dsh-rk-agents-uncovered { padding: 9px 10px; border: 1px dashed var(--rk-warn-line); border-radius: var(--rk-radius-item); background: rgba(230, 182, 96, .05); color: var(--rk-sub); font-size: 11px; flex: none; }
.dsh-rk-agents-uncovered strong { color: var(--rk-warn); font-size: 11.5px; }
.dsh-rk-agents-uncovered p { margin: 3px 0 6px; color: var(--rk-faint); font-size: 10.5px; line-height: 1.55; }
.dsh-rk-agents-uncovered ul { list-style: none; margin: 0 0 4px; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.dsh-rk-agents-uncovered li { padding: 6px 7px; border-radius: var(--rk-radius-small); background: rgba(9, 10, 13, .5); border: 1px solid var(--rk-line-soft); min-width: 0; }
.dsh-rk-agents-uncovered-meta { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; color: var(--rk-faint); font-size: 10px; }
.dsh-rk-agents-uncovered-meta .dsh-rk-badge { color: var(--rk-warn); background: var(--rk-warn-soft); border: 1px solid var(--rk-warn-line); }
.dsh-rk-agents-uncovered-text { margin-top: 3px; white-space: pre-wrap; overflow-wrap: anywhere; font: 10.5px/1.55 var(--rk-mono); color: var(--rk-muted); display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.dsh-rk-agentcard { position: relative; flex: none; min-width: 0; display: flex; flex-direction: column; gap: 7px; padding: 10px 11px 8px; border: 1px solid #202329; border-left: 3px solid var(--rk-brand); border-radius: var(--rk-radius-item); background: #15171c; animation: dsh-rk-agentcard-in .3s cubic-bezier(.22, .8, .3, 1) backwards; transition: opacity .18s ease, filter .18s ease, border-color .18s ease, background-color .18s ease; }
.dsh-rk-agentcard.is-excluded { opacity: .42; filter: saturate(.25); border-left-color: var(--rk-faint); }
.dsh-rk-agentcard.is-excluded .dsh-rk-agentcard-editor, .dsh-rk-agentcard.is-excluded .dsh-rk-agentcard-meta { opacity: .7; }
.dsh-rk-agentcard-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 9px; min-width: 0; }
.dsh-rk-agentcard-title-row { display: flex; align-items: flex-start; gap: 7px; min-width: 0; flex: 1 1 auto; }
.dsh-rk-agentcard-index { flex: none; min-width: 20px; height: 20px; padding: 0 5px; border-radius: 5px; display: inline-flex; align-items: center; justify-content: center; background: var(--rk-brand-soft); border: 1px solid var(--rk-brand-line-soft); color: #c2c8ff; font: 600 10px var(--rk-mono); }
.dsh-rk-agentcard-title-row h3 { margin: 1px 0 0; min-width: 0; color: #f5f6fa; font-size: 12.5px; font-weight: 640; line-height: 1.5; overflow-wrap: anywhere; }
.dsh-rk-agentcard-controls { flex: none; display: flex; align-items: center; gap: 6px; }
.dsh-rk-agentcard-summary { margin: 0; color: var(--rk-sub); font-size: 11.5px; line-height: 1.6; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow-wrap: anywhere; }
.dsh-rk-agentcard-editor { display: flex; flex-direction: column; gap: 9px; padding-top: 2px; }
.dsh-rk-agentcard-editor .dsh-rk-field > input { height: 32px; font-size: 12.5px; }
.dsh-rk-agentcard-body .dsh-rk-mdeditor textarea.dsh-rk-md-textarea { min-height: 160px; max-height: 320px; }
.dsh-rk-agentcard-body .dsh-rk-md-preview { min-height: 160px; max-height: 320px; }
.dsh-rk-agentcard-meta { display: flex; flex-direction: column; gap: 6px; padding-top: 7px; border-top: 1px solid var(--rk-line-soft); }
.dsh-rk-agentcard-select > span:first-child, .dsh-rk-agentcard-tags > span:first-child { display: block; margin-bottom: 3px; color: var(--rk-faint); font-size: 10px; font-weight: 600; letter-spacing: .04em; }
.dsh-rk-agentcard-select { display: flex; flex-direction: column; min-width: 0; }
.dsh-rk-native-select.is-small select { height: 30px; font-size: 11.5px; padding: 0 26px 0 9px; }
.dsh-rk-native-select.is-small svg { right: 8px; }
.dsh-rk-agentcard-tags { min-width: 0; }
.dsh-rk-agentcard-tags .dsh-rk-tag-editor { gap: 5px; }
.dsh-rk-agentcard-tags .dsh-rk-tag-toggle { height: 23px; font-size: 10.5px; }
.dsh-rk-agentcard-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-width: 0; }
.dsh-rk-agentcard-foot .dsh-rk-btn.is-ghost.is-small { min-height: 24px; padding: 2px 6px; font-size: 10.5px; color: var(--rk-sub); }
.dsh-rk-agentcard-foot .dsh-rk-btn.is-ghost.is-small:hover:not(:disabled) { color: var(--rk-text); background: var(--rk-hover); }
.dsh-rk-portal select option { background: #111316; color: var(--rk-text); }
@keyframes dsh-rk-agents-source-in { from { opacity: .7; transform: translateX(28px); } to { opacity: 1; transform: none; } }
@keyframes dsh-rk-agents-fade-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes dsh-rk-agents-arrow-in { from { opacity: 0; transform: translateX(-8px); } to { opacity: 1; transform: none; } }
@keyframes dsh-rk-agentcard-in { from { opacity: 0; transform: translateX(14px); } to { opacity: 1; transform: none; } }

/* ── Responsive (container = zoomed effective width) ─── */
@container (max-width: 1260px) {
  .dsh-rk-library { grid-template-columns: 176px minmax(256px, .8fr) minmax(360px, 1.2fr); }
}
@container (max-width: 1120px) {
  .dsh-rk-select-caption { display: none; }
}
@container (max-width: 1080px) {
  .dsh-rk-pagehead { padding: 18px 20px 12px; }
  .dsh-rk-workarea { padding: 0 18px 18px; }
  .dsh-rk-library { grid-template-columns: 152px minmax(228px, .82fr) minmax(330px, 1.18fr); gap: 10px; }
  .dsh-rk-card-head { padding: 15px 16px 10px; }
  .dsh-rk-stage-scroll { padding: 2px 10px 12px; }
  .dsh-rk-candidate-scroll { padding: 0 9px 12px; }
  .dsh-rk-filters { padding: 0 12px; }
  .dsh-rk-cat-filters { padding: 10px 12px 8px; }
  .dsh-rk-lib-list-head { padding: 15px 14px 11px; }
  .dsh-rk-lib-tools { padding: 0 11px 10px; }
  .dsh-rk-lib-list-scroll { padding: 0 7px 12px; }
  .dsh-rk-editor-head { padding: 15px 14px 10px; }
  .dsh-rk-editor-scroll { padding: 12px 14px 14px; }
  .dsh-rk-editor-foot { padding: 10px 12px; }
  .dsh-rk-editor-save .dsh-rk-muted { display: none; }
  .dsh-rk-lib-filters { padding: 11px 7px 10px; }
}
@container (max-width: 900px) {
  .dsh-rk-pagehead { padding: 16px 14px 12px; }
  .dsh-rk-workarea { padding: 0 12px 12px; overflow-y: auto; }
  .dsh-rk-view { overflow-y: auto; }
  .dsh-rk-two-col { grid-template-columns: 1fr; min-height: auto; max-height: none; flex: none; }
  .dsh-rk-stage, .dsh-rk-candidates { min-height: 320px; max-height: 520px; }
  .dsh-rk-library { display: flex; flex-direction: column; overflow-y: auto; min-height: auto; max-height: none; align-items: stretch; }
  .dsh-rk-lib-filters { flex: none; max-height: none; overflow: visible; min-height: 0; }
  .dsh-rk-lib-list, .dsh-rk-lib-editor { flex: none; max-height: none; overflow: visible; }
  .dsh-rk-lib-list-scroll { max-height: 360px; overflow-y: auto; }
  .dsh-rk-toolbar-tail { margin-left: 0; }
  .dsh-rk-agents-body.is-split { overflow-y: auto; }
  .dsh-rk-agents-split { flex: none; grid-template-columns: 1fr; gap: 8px; }
  .dsh-rk-agents-arrow { height: 26px; transform: rotate(90deg); }
  .dsh-rk-agents-source { max-height: 280px; }
  .dsh-rk-agents-candidates { overflow: visible; }
  .dsh-rk-agents-candidate-scroll { max-height: 380px; overflow-y: auto; }
}
@container (max-width: 620px) {
  .dsh-rk-pagehead { flex-wrap: wrap; row-gap: 10px; }
  .dsh-rk-pagehead-left { gap: 8px; }
  .dsh-rk-pagehead h1 { font-size: 21px; }
  .dsh-rk-segment { width: min(276px, 100%); }
  .dsh-rk-segment button { padding: 7px 4px; }
  .dsh-rk-toolbar { padding: 8px 10px; }
  .dsh-rk-toolbar-label { width: 100%; }
  .dsh-rk-select-wrap select { max-width: 170px; }
  .dsh-rk-select-trigger { max-width: 210px; }
  .dsh-rk-toolbar-select .dsh-rk-select-trigger { max-width: 210px; }
  .dsh-rk-select-label { max-width: 140px; }
  .dsh-rk-field-row { grid-template-columns: 1fr; }
  .dsh-rk-editor-save { gap: 6px; }
  .dsh-rk-settings-section { padding: 6px 14px 16px; }
  .dsh-rk-setting-row { flex-direction: column; align-items: stretch; gap: 12px; }
  .dsh-rk-setting-control { flex-wrap: wrap; }
  .dsh-rk-range { flex: 1 1 140px; width: auto; }
  .dsh-rk-agents-head { flex-wrap: wrap; padding: 13px 13px 10px; }
  .dsh-rk-agents-head-actions { width: 100%; justify-content: flex-start; }
  .dsh-rk-agents-body { padding: 11px 12px; }
  .dsh-rk-agents-foot { padding: 9px 12px; }
}
/* Portal surfaces that are sized from the real viewport. */
@media (max-width: 900px) {
  .dsh-rk-agents-modal.is-split { width: min(1180px, calc((100vw - 20px) / var(--rk-zoom))); }
}
@media (max-width: 620px) {
  .dsh-rk-toast { right: 12px; bottom: 12px; }
}
@media (prefers-reduced-motion: reduce) {
  .dsh-rk-root *, .dsh-rk-root *::before, .dsh-rk-root *::after, .dsh-rk-portal *, .dsh-rk-portal *::before, .dsh-rk-portal *::after, .dsh-rk-popover, .dsh-rk-modal, .dsh-rk-modal-backdrop, .dsh-rk-toast, .dsh-rk-toast-timer { animation-duration: .001ms !important; animation-iteration-count: 1 !important; transition-duration: .001ms !important; }
}
`
