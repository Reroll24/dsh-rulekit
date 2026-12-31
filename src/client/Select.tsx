import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import { Icon, Portal, cx } from './ui.tsx'
import { useUiZoomFactor } from './zoom.ts'

export interface SelectOption {
  value: string
  label: string
  hint?: string
  leading?: ReactNode
  disabled?: boolean
}

export interface SelectMenuProps {
  value: string
  options: readonly SelectOption[]
  onChange: (value: string) => void
  ariaLabel: string
  disabled?: boolean
  disabledHint?: string
  onDisabledClick?: () => void
  className?: string
  icon?: ReactNode
  caption?: string
  placeholder?: string
}

interface MenuPlacement {
  left: number
  top: number
  width: number
  up: boolean
}

/**
 * Scroll the menu itself just enough to reveal one option. Using
 * scrollIntoView here would also scroll ancestor scrollers (and fire window
 * scroll events), which used to dismiss the menu while using the keyboard.
 */
function scrollIndexIntoView(menu: HTMLDivElement | null, index: number, zoom: number): void {
  const item = menu?.querySelector<HTMLElement>(`[data-index="${index}"]`)
  if (!menu || !item) return
  const menuRect = menu.getBoundingClientRect()
  const itemRect = item.getBoundingClientRect()
  const inset = (menu.clientTop + 4) * zoom
  const viewTop = menuRect.top + inset
  const viewBottom = menuRect.bottom - inset
  if (itemRect.top < viewTop) menu.scrollTop = Math.max(0, menu.scrollTop - (viewTop - itemRect.top) / zoom)
  else if (itemRect.bottom > viewBottom) menu.scrollTop += (itemRect.bottom - viewBottom) / zoom
}

/**
 * Self-drawn select replacing the native OS popup. The trigger looks like a
 * compact pill/field and the options open in a themed, animated listbox that
 * is portalled so cards with overflow:hidden never clip it.
 */
export function SelectMenu({
  value,
  options,
  onChange,
  ariaLabel,
  disabled = false,
  disabledHint,
  onDisabledClick,
  className,
  icon,
  caption,
  placeholder,
}: SelectMenuProps): ReactNode {
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const hintTimer = useRef<number | null>(null)
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const [placement, setPlacement] = useState<MenuPlacement>({ left: 0, top: 0, width: 200, up: false })
  const [hintOpen, setHintOpen] = useState(false)
  const zoom = useUiZoomFactor()
  const zoomRef = useRef(zoom)

  useEffect(() => {
    if (zoomRef.current === zoom) return
    zoomRef.current = zoom
    setOpen(false)
  }, [zoom])

  const selectedIndex = options.findIndex((item) => item.value === value)
  const selected = selectedIndex >= 0 ? options[selectedIndex] : options[0]

  const close = (returnFocus: boolean) => {
    setOpen(false)
    if (returnFocus) window.requestAnimationFrame(() => triggerRef.current?.focus({ preventScroll: true }))
  }

  const showHint = () => {
    if (!disabledHint) return
    setHintOpen(true)
    if (hintTimer.current !== null) window.clearTimeout(hintTimer.current)
    hintTimer.current = window.setTimeout(() => {
      setHintOpen(false)
      hintTimer.current = null
    }, 1900)
  }

  const positionMenu = () => {
    const trigger = triggerRef.current
    if (!trigger) return
    const rect = trigger.getBoundingClientRect()
    const estimated = Math.min(320, options.length * 38 + 16) * zoom
    const spaceBelow = window.innerHeight - rect.bottom
    const up = spaceBelow < estimated + 10 && rect.top > estimated + 10
    const width = Math.max(rect.width, 196 * zoom)
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8))
    const top = up
      ? Math.max(8, rect.top - estimated - 8)
      : Math.min(Math.max(8, window.innerHeight - estimated - 8), rect.bottom + 7)
    setPlacement({ left: left / zoom, top: top / zoom, width: width / zoom, up })
  }

  const openMenu = () => {
    positionMenu()
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0)
    setOpen(true)
  }

  const handleTrigger = () => {
    if (disabled) {
      showHint()
      onDisabledClick?.()
      return
    }
    if (open) close(false)
    else openMenu()
  }

  const choose = (index: number) => {
    const option = options[index]
    if (!option || option.disabled) return
    if (option.value !== value) onChange(option.value)
    close(true)
  }

  const moveActive = (direction: 1 | -1) => {
    if (options.length === 0) return
    let next = activeIndex
    for (let step = 0; step < options.length; step += 1) {
      next = (next + direction + options.length) % options.length
      if (!options[next]?.disabled) {
        setActiveIndex(next)
        scrollIndexIntoView(menuRef.current, next, zoom)
        return
      }
    }
  }

  const onTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      if (disabled) {
        showHint()
        onDisabledClick?.()
        return
      }
      if (open) close(false)
      else openMenu()
    } else if (event.key === 'Escape' && open) {
      event.preventDefault()
      close(true)
    }
  }

  const onMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      moveActive(1)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      moveActive(-1)
    } else if (event.key === 'Home') {
      event.preventDefault()
      setActiveIndex(0)
      scrollIndexIntoView(menuRef.current, 0, zoom)
    } else if (event.key === 'End') {
      event.preventDefault()
      setActiveIndex(options.length - 1)
      scrollIndexIntoView(menuRef.current, options.length - 1, zoom)
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      choose(activeIndex)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      close(true)
    } else if (event.key === 'Tab') {
      close(false)
    }
  }

  useEffect(() => {
    if (!open) return
    const menu = menuRef.current
    const frame = window.requestAnimationFrame(() => {
      menu?.focus({ preventScroll: true })
      scrollIndexIntoView(menu, activeIndex, zoom)
    })
    const onPointer = (event: MouseEvent) => {
      const target = event.target as Node
      if (rootRef.current?.contains(target) || menuRef.current?.contains(target)) return
      setOpen(false)
    }
    const onScroll = (event: Event) => {
      const target = event.target
      // Scrolling the menu body or dragging its own scrollbar must not count
      // as an outside scroll that dismisses the menu.
      if (target instanceof Node && menuRef.current?.contains(target)) return
      setOpen(false)
    }
    const onDismiss = () => setOpen(false)
    document.addEventListener('mousedown', onPointer)
    window.addEventListener('resize', onDismiss)
    window.addEventListener('scroll', onScroll, true)
    return () => {
      window.cancelAnimationFrame(frame)
      document.removeEventListener('mousedown', onPointer)
      window.removeEventListener('resize', onDismiss)
      window.removeEventListener('scroll', onScroll, true)
    }
  }, [open, zoom])

  useEffect(() => () => {
    if (hintTimer.current !== null) window.clearTimeout(hintTimer.current)
  }, [])

  // Keep the active row inside range when options change while open.
  useEffect(() => {
    if (activeIndex >= options.length) setActiveIndex(Math.max(0, options.length - 1))
  }, [activeIndex, options.length])

  return (
    <div ref={rootRef} className={cx('dsh-rk-select', className, disabled && 'is-disabled', disabledHint && 'has-hint', open && 'is-open')}>
      <button
        ref={triggerRef}
        type="button"
        className="dsh-rk-select-trigger"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-disabled={disabled || undefined}
        tabIndex={disabled && !disabledHint ? -1 : 0}
        onClick={handleTrigger}
        onKeyDown={onTriggerKeyDown}
      >
        {icon ? <span className="dsh-rk-select-leading">{icon}</span> : null}
        {caption ? <span className="dsh-rk-select-caption">{caption}</span> : null}
        <span className="dsh-rk-select-value">
          {selected?.leading ? <span className="dsh-rk-select-option-leading">{selected.leading}</span> : null}
          <span className="dsh-rk-select-label">{selected?.label ?? placeholder ?? ''}</span>
        </span>
        <span className="dsh-rk-select-chevron" aria-hidden="true"><Icon name="chevron" size={12} /></span>
      </button>
      {disabledHint ? (
        <div className={cx('dsh-rk-select-hint', hintOpen && 'is-visible')} role="status" aria-live="polite">
          {hintOpen ? disabledHint : ''}
        </div>
      ) : null}
      {open ? (
        <Portal>
          <div
            ref={menuRef}
            className={cx('dsh-rk-menu', placement.up && 'is-up')}
            role="listbox"
            aria-label={ariaLabel}
            tabIndex={-1}
            style={{ left: placement.left, top: placement.top, width: placement.width }}
            onKeyDown={onMenuKeyDown}
          >
            {options.map((option, index) => {
              const active = index === activeIndex
              const chosen = option.value === value
              return (
                <div
                  key={option.value}
                  data-index={index}
                  role="option"
                  aria-selected={chosen}
                  aria-disabled={option.disabled || undefined}
                  className={cx('dsh-rk-menu-item', active && 'is-active', chosen && 'is-selected', option.disabled && 'is-disabled')}
                  onMouseEnter={() => { if (!option.disabled) setActiveIndex(index) }}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(index)}
                >
                  {option.leading ? <span className="dsh-rk-menu-leading">{option.leading}</span> : null}
                  <span className="dsh-rk-menu-text">
                    <span className="dsh-rk-menu-label">{option.label}</span>
                    {option.hint ? <span className="dsh-rk-menu-hint">{option.hint}</span> : null}
                  </span>
                  {chosen ? <span className="dsh-rk-menu-check" aria-hidden="true"><Icon name="check" size={13} /></span> : null}
                </div>
              )
            })}
          </div>
        </Portal>
      ) : null}
    </div>
  )
}
