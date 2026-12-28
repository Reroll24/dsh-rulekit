import { useEffect, useMemo, useState } from 'react'
import {
  apiErrorMessage,
  successMessageKey,
  translateWith,
  type Language,
  type TranslationKey,
  type Translator,
} from '../shared/i18n.ts'

export { apiErrorMessage, successMessageKey }
export type { Language, TranslationKey, Translator }

interface LocaleLike {
  getLocale?: () => { active?: string } | null
  subscribe?: (listener: () => void) => () => void
}

interface LocaleContext {
  get?: (name: string) => unknown
}

function activeLanguage(ctx: LocaleContext | null): Language {
  try {
    const service = ctx?.get?.('locale') as LocaleLike | undefined
    const active = service?.getLocale?.()?.active ?? ''
    return active.toLowerCase().startsWith('en') ? 'en' : 'zh'
  } catch {
    return 'zh'
  }
}

export function translate(ctx: LocaleContext | null, key: TranslationKey, params?: Record<string, string | number>): string {
  return translateWith(activeLanguage(ctx), key, params)
}

export function useTranslator(ctx: LocaleContext | null): Translator {
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    let unsubscribe: undefined | (() => void)
    try {
      const service = ctx?.get?.('locale') as LocaleLike | undefined
      unsubscribe = service?.subscribe?.(() => setRevision((value) => value + 1))
    } catch {
      unsubscribe = undefined
    }
    return () => {
      try {
        unsubscribe?.()
      } catch {
        // The locale service may already be disposed.
      }
    }
  }, [ctx])
  return useMemo(() => {
    const language = activeLanguage(ctx)
    const translator = ((key: TranslationKey, params?: Record<string, string | number>) => translateWith(language, key, params)) as Translator
    translator.language = language
    return translator
  }, [ctx, revision])
}
