import { createContext, useContext, useEffect, useState } from 'react'
import type { Draft, Page } from './types'

export interface UI {
  /** Open the log form, optionally prefilled. */
  openLog: (draft?: Draft) => void
  /** Open the form to edit a book page (or create one when undefined). */
  openPage: (page?: Partial<Page>) => void
  toast: (msg: string) => void
}

export const UICtx = createContext<UI | null>(null)

export function useUI(): UI {
  const u = useContext(UICtx)
  if (!u) throw new Error('useUI must be used inside UICtx')
  return u
}

/** Tiny hash router: #/today, #/book, #/book/<id>, #/menus, #/settings */
export function useRoute(): string[] {
  const read = () => location.hash.replace(/^#\/?/, '').split('/').filter(Boolean)
  const [parts, setParts] = useState(read)
  useEffect(() => {
    const onChange = () => {
      setParts(read())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return parts.length ? parts : ['today']
}

export const go = (path: string) => {
  location.hash = '#/' + path
}
