import { LOCAL_STORAGE_KEYS, safeLocalStorage } from 'common'
import { useCallback, useEffect, useMemo } from 'react'

import { createQueryHooks } from './createQueryHooks'
import { useProjectRef } from '@/hooks/misc/routeParams'

const { useQueryState } = createQueryHooks()

export const useQuerySchemaState = () => {
  const ref = useProjectRef()

  // Cache the original default schema per project ref so another tab writing to
  // localStorage cannot silently shift the fallback schema mid-session (e.g. saving a
  // table into the wrong schema).
  const defaultSchema = useMemo(
    () =>
      typeof window === 'undefined'
        ? 'public'
        : safeLocalStorage.getItem(LOCAL_STORAGE_KEYS.LAST_SELECTED_SCHEMA(ref)) || 'public',
    [ref]
  )

  const [urlSchema, setSchema] = useQueryState('schema')
  const selectedSchema = urlSchema || defaultSchema

  const setSelectedSchema = useCallback(
    (nextSchema: string | null) => {
      if (typeof window !== 'undefined') void setSchema(nextSchema)
    },
    [setSchema]
  )

  useEffect(() => {
    if (ref.length > 0) {
      safeLocalStorage.setItem(LOCAL_STORAGE_KEYS.LAST_SELECTED_SCHEMA(ref), selectedSchema)
    }
  }, [selectedSchema, ref])

  return useMemo(() => ({ selectedSchema, setSelectedSchema }), [selectedSchema, setSelectedSchema])
}
