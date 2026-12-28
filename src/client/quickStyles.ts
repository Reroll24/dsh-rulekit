export const QUICK_CSS = `
/* Rulekit quick entry · lives in the DSH composer toolbar and follows host theme tokens. */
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

.dsh-rk-qe-panel {
  box-sizing: border-box;
  position: fixed;
  z-index: 900;
  display: flex;
  flex-direction: column;
  width: 392px;
  max-width: calc(100vw - 24px);
  max-height: min(520px, calc(100vh - 24px));
  overflow: hidden;
  border: 1px solid var(--dsw-alias-border-l2, #33363f);
  border-radius: 14px;
  background: var(--dsw-alias-bg-overlay, var(--dsw-alias-bg-layer-1, #15171b));
  color: var(--dsw-alias-label-primary, #f3f4f7);
  box-shadow: 0 16px 48px rgba(0, 0, 0, .38);
  font-family: var(--dsw-font-family, "Segoe UI", "Noto Sans SC", sans-serif);
  font-size: 13px;
  line-height: 20px;
  animation: dsh-rk-qe-enter .16s cubic-bezier(.2, .8, .2, 1);
}
.dsh-rk-qe-panel *, .dsh-rk-qe-panel *::before, .dsh-rk-qe-panel *::after { box-sizing: border-box; }
.dsh-rk-qe-panel button,
.dsh-rk-qe-trigger { -webkit-tap-highlight-color: transparent; }
.dsh-rk-qe-panel button:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary, #8b94ff); outline-offset: 2px; }
.dsh-rk-qe-trigger:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary, #8b94ff); outline-offset: 2px; }

.dsh-rk-qe-head {
  flex: none;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  padding: 13px 12px 11px 14px;
  border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, .18));
}
.dsh-rk-qe-title-row { display: flex; align-items: center; gap: 10px; min-width: 0; }
.dsh-rk-qe-title-icon { display: inline-flex; flex: none; color: var(--dsw-alias-brand-primary, #8b94ff); }
.dsh-rk-qe-title-text { min-width: 0; }
.dsh-rk-qe-title {
  margin: 0;
  color: var(--dsw-alias-label-primary, #f3f4f7);
  font-size: 14px;
  font-weight: 650;
  line-height: 19px;
  letter-spacing: -.01em;
}
.dsh-rk-qe-subtitle {
  margin: 3px 0 0;
  color: var(--dsw-alias-label-secondary, #a7acb7);
  font-size: 11.5px;
  line-height: 16px;
  overflow-wrap: anywhere;
}
.dsh-rk-qe-icon-btn {
  appearance: none;
  flex: none;
  width: 26px;
  height: 26px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #a7acb7);
  cursor: pointer;
  transition: background-color .14s ease, color .14s ease;
}
.dsh-rk-qe-icon-btn:hover { background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, .14)); color: var(--dsw-alias-label-primary, #f3f4f7); }

.dsh-rk-qe-banner {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin: 8px 12px 0;
  padding: 7px 10px;
  border-radius: 8px;
  color: var(--dsw-alias-state-error-primary, #ef7c84);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #ef7c84) 12%, transparent);
  font-size: 12px;
  line-height: 18px;
}
.dsh-rk-qe-banner.is-note {
  display: block;
  color: var(--dsw-alias-state-warn-primary, #e6b660);
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #e6b660) 11%, transparent);
}
.dsh-rk-qe-tags {
  flex: none;
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  max-height: 68px;
  overflow-y: auto;
  padding: 9px 12px 2px;
}
.dsh-rk-qe-chip {
  appearance: none;
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 9px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, .28));
  border-radius: 999px;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #a7acb7);
  font: inherit;
  font-size: 11px;
  line-height: 17px;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color .14s ease, border-color .14s ease, color .14s ease;
}
.dsh-rk-qe-chip:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, .12)); color: var(--dsw-alias-label-primary, #f3f4f7); }
.dsh-rk-qe-chip[aria-pressed="true"] {
  border-color: transparent;
  background: var(--dsw-alias-brand-primary, #8b94ff);
  color: var(--dsw-alias-bg-base, #0b0c0f);
  font-weight: 650;
}

.dsh-rk-qe-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 7px 8px 6px;
  scrollbar-width: thin;
  scrollbar-color: rgba(136, 143, 160, .35) transparent;
}
.dsh-rk-qe-group { display: flex; flex-direction: column; gap: 2px; }
.dsh-rk-qe-group + .dsh-rk-qe-group { padding-top: 6px; border-top: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, .16)); }
.dsh-rk-qe-group-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 3px 7px 3px;
  color: var(--dsw-alias-label-secondary, #a7acb7);
  font-size: 11px;
  line-height: 16px;
}
.dsh-rk-qe-group-title { display: inline-flex; align-items: center; gap: 6px; font-weight: 650; letter-spacing: .01em; }
.dsh-rk-qe-group-title i { display: inline-block; width: 5px; height: 5px; border-radius: 50%; background: var(--dsw-alias-brand-primary, #8b94ff); flex: none; }
.dsh-rk-qe-group-title.is-local i { background: var(--dsw-alias-state-success-primary, #5bd0a6); }
.dsh-rk-qe-group-note { color: var(--dsw-alias-label-secondary, #a7acb7); font-size: 10.5px; opacity: .78; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dsh-rk-qe-row {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 46px;
  padding: 6px 7px 6px 9px;
  border-radius: 9px;
  transition: background-color .12s ease;
}
.dsh-rk-qe-row:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, .1)); }
.dsh-rk-qe-row.is-paused .dsh-rk-qe-row-main { opacity: .62; }
.dsh-rk-qe-row-main { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
.dsh-rk-qe-row-title {
  margin: 0;
  color: var(--dsw-alias-label-primary, #f3f4f7);
  font-size: 13px;
  font-weight: 600;
  line-height: 19px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dsh-rk-qe-row-summary {
  margin: 0;
  color: var(--dsw-alias-label-secondary, #a7acb7);
  font-size: 11.5px;
  line-height: 17px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dsh-rk-qe-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 5px; margin-top: 2px; }
.dsh-rk-qe-pill {
  display: inline-flex;
  align-items: center;
  max-width: 140px;
  height: 18px;
  padding: 0 6px;
  border-radius: 5px;
  background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, .16));
  color: var(--dsw-alias-label-secondary, #a7acb7);
  font-size: 10.5px;
  line-height: 18px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dsh-rk-qe-pill.is-category {
  color: var(--dsw-alias-brand-primary, #8b94ff);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary, #8b94ff) 12%, transparent);
}
.dsh-rk-qe-badge-inherit {
  display: inline-flex;
  align-items: center;
  flex: none;
  height: 20px;
  padding: 0 7px;
  border-radius: 6px;
  background: color-mix(in srgb, var(--dsw-alias-brand-primary, #8b94ff) 13%, transparent);
  color: var(--dsw-alias-brand-primary, #8b94ff);
  font-size: 10.5px;
  line-height: 20px;
  font-weight: 600;
  white-space: nowrap;
}
.dsh-rk-qe-side { flex: none; display: flex; align-items: center; gap: 7px; }
.dsh-rk-qe-state { color: var(--dsw-alias-label-secondary, #a7acb7); font-size: 10.5px; line-height: 16px; white-space: nowrap; }
.dsh-rk-qe-state.is-on { color: var(--dsw-alias-state-success-primary, #5bd0a6); }
.dsh-rk-qe-switch {
  appearance: none;
  box-sizing: border-box;
  position: relative;
  flex: none;
  width: 34px;
  height: 20px;
  padding: 2px;
  border: 0;
  border-radius: 10px;
  background: var(--dsw-alias-border-l2, #5a5f6b);
  cursor: pointer;
  transition: background-color .14s ease, opacity .14s ease;
}
.dsh-rk-qe-switch[aria-checked="true"] { background: var(--dsw-alias-brand-primary, #8b94ff); }
.dsh-rk-qe-switch:disabled { opacity: .45; cursor: default; }
.dsh-rk-qe-switch-thumb {
  display: block;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--dsw-alias-label-primary-foreground, #fff);
  box-shadow: 0 1px 2px rgba(0, 0, 0, .24);
  transition: transform .14s cubic-bezier(.2, .8, .2, 1);
}
.dsh-rk-qe-switch[aria-checked="true"] .dsh-rk-qe-switch-thumb { transform: translateX(14px); }
.dsh-rk-qe-empty { padding: 24px 14px; text-align: center; color: var(--dsw-alias-label-secondary, #a7acb7); font-size: 12px; line-height: 18px; }
.dsh-rk-qe-hint-line { margin: 0; padding: 4px 7px 3px; color: var(--dsw-alias-label-secondary, #a7acb7); font-size: 11.5px; line-height: 17px; }
.dsh-rk-qe-loading { display: flex; align-items: center; justify-content: center; gap: 8px; padding: 26px 12px; color: var(--dsw-alias-label-secondary, #a7acb7); font-size: 12px; line-height: 18px; }
.dsh-rk-qe-spinner { width: 14px; height: 14px; border-radius: 50%; border: 2px solid rgba(139, 148, 255, .22); border-top-color: var(--dsw-alias-brand-primary, #8b94ff); animation: dsh-rk-qe-spin .8s linear infinite; flex: none; }
.dsh-rk-qe-foot {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 12px 10px 14px;
  border-top: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, .18));
  color: var(--dsw-alias-label-secondary, #a7acb7);
  font-size: 11px;
  line-height: 16px;
}
.dsh-rk-qe-hint { flex: 1 1 auto; min-width: 0; }
.dsh-rk-qe-link {
  appearance: none;
  flex: none;
  padding: 2px 4px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--dsw-alias-brand-primary, #8b94ff);
  font: inherit;
  font-weight: 650;
  white-space: nowrap;
  cursor: pointer;
}
.dsh-rk-qe-link:hover { text-decoration: underline; }
.dsh-rk-qe-banner .dsh-rk-qe-link { color: inherit; text-decoration: underline; }
@keyframes dsh-rk-qe-enter { from { opacity: 0; transform: translateY(5px) scale(.99); } to { opacity: 1; transform: translateY(0) scale(1); } }
@keyframes dsh-rk-qe-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) {
  .dsh-rk-qe-panel { animation: none; }
  .dsh-rk-qe-trigger, .dsh-rk-qe-chip, .dsh-rk-qe-row, .dsh-rk-qe-switch, .dsh-rk-qe-switch-thumb, .dsh-rk-qe-icon-btn { transition: none; }
  .dsh-rk-qe-spinner { animation-duration: 1.6s; }
}
`
