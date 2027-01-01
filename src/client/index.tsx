import type { ReactNode } from 'react'
import { PLUGIN_ID } from '../shared/constants.ts'
import { hasCurrentSession, type SessionListLike } from '../shared/session.ts'
import { App, type LocaleContext } from './App.tsx'
import { QuickEntry } from './QuickEntry.tsx'
import { translate } from './i18n.ts'
import { RulekitIcon } from './ui.tsx'

export const inject = ['slots', 'layout']

interface SlotContext extends LocaleContext {
  slots: {
    inject(key: string, callback: () => unknown): () => void
    register(options: Record<string, unknown>, component: (props: Record<string, unknown>) => ReactNode): () => void
  }
}

type UseSessions = <T>(selector: (state: SessionListLike) => T) => T

const EMPTY_SESSION_LIST: SessionListLike = { byId: {} }

function selectEmptySessions<T>(selector: (state: SessionListLike) => T): T {
  return selector(EMPTY_SESSION_LIST)
}

function MainPage(props: {
  clientContext?: SlotContext
  useSessions?: UseSessions
} & Record<string, unknown>): ReactNode {
  const ctx = props.clientContext
  const selectSessions = props.useSessions ?? selectEmptySessions
  const canReturnToSession = selectSessions((state) => hasCurrentSession(state))
  if (!ctx) return <div />
  return <App ctx={ctx} canReturnToSession={canReturnToSession} />
}

function EntryIcon(props: { size?: number; active?: boolean }): ReactNode {
  return <RulekitIcon size={props.size ?? 20} active={props.active === true} />
}

export function apply(ctx: SlotContext): void {
  ctx.slots.inject('main', () => ctx.slots.register(
    {
      name: 'main',
      key: PLUGIN_ID,
      label: () => translate(ctx, 'app.title'),
      inject: () => ({ clientContext: ctx }),
    },
    MainPage,
  ))
  ctx.slots.inject('sidebar.panellist', () => ctx.slots.register(
    {
      name: 'sidebar.panellist',
      id: PLUGIN_ID,
      order: 7,
      label: () => translate(ctx, 'app.title'),
    },
    EntryIcon,
  ))
  ctx.slots.inject('conversation.input.left', () => ctx.slots.register(
    {
      name: 'conversation.input.left',
      id: `${PLUGIN_ID}-quick`,
      order: 60,
      label: () => translate(ctx, 'quick.trigger'),
      inject: () => ({ clientContext: ctx }),
    },
    QuickEntry,
  ))
}

export const name = PLUGIN_ID
