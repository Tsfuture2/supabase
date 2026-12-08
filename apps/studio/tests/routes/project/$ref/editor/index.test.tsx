import { screen, waitFor } from '@testing-library/react'
import { LOCAL_STORAGE_KEYS } from 'common'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { ENTITY_TYPE } from '@/data/entity-types/entity-type-constants'
import { Route as EditorLayoutRoute } from '@/routes/project/$ref/editor'
import { Route } from '@/routes/project/$ref/editor/index'
import { createTabsState, TabsStateContext } from '@/state/tabs'
import { CustomWrapper } from '@/tests/lib/custom-render'
import { addAPIMock, mswServer } from '@/tests/lib/msw'
import { mockProjectGrantContext } from '@/tests/lib/project-grant-mocks'
import { renderRoute } from '@/tests/lib/route-render'

const historyKey = LOCAL_STORAGE_KEYS.DASHBOARD_HISTORY('default')

function renderEditorIndex(url: string) {
  const tabs = createTabsState('default')
  // History should win over the first open tab.
  tabs.addTab({
    id: 'r-41',
    type: ENTITY_TYPE.TABLE,
    label: 'posts',
    isPreview: false,
    metadata: { tableId: 41, schema: 'public', name: 'posts' },
  })
  tabs.addTab({
    id: 'r-42',
    type: ENTITY_TYPE.TABLE,
    label: 'users',
    metadata: { tableId: 42, schema: 'public', name: 'users' },
  })
  return renderRoute(Route, {
    routeId: '/project/$ref/editor/',
    url,
    parentSearch: {
      '/project/$ref/editor': {
        validateSearch: EditorLayoutRoute.options.validateSearch,
      },
    },
    renderOptions: {
      wrapper: ({ children }) => (
        <CustomWrapper renderRouter={false}>
          <TabsStateContext.Provider value={tabs}>{children}</TabsStateContext.Provider>
        </CustomWrapper>
      ),
    },
  })
}

describe('/project/$ref/editor index redirect', () => {
  beforeEach(() => {
    mockProjectGrantContext({ ref: 'default' })
    addAPIMock({
      method: 'post',
      path: '/platform/pg-meta/:ref/query',
      response: () => HttpResponse.json<[]>([]),
    })
    mswServer.use(
      http.get('*/api/enabled-features-overrides', () =>
        HttpResponse.json<{ disabled_features: string[] }>({ disabled_features: [] })
      )
    )
    localStorage.setItem(historyKey, JSON.stringify({ editor: '42' }))
  })

  afterEach(() => {
    localStorage.removeItem(historyKey)
    localStorage.removeItem(LOCAL_STORAGE_KEYS.LAST_SELECTED_SCHEMA('default'))
  })

  it('redirects to the last opened table with replace semantics when no explicit schema is given', async () => {
    const { router } = await renderEditorIndex('/project/default/editor')

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/project/default/editor/42')
      expect(router.state.location.search).toEqual({ schema: 'public' })
    })
    expect(router.history.length).toBe(1)
  })

  it('does not redirect to a public table when an explicit different ?schema= is requested', async () => {
    const { router } = await renderEditorIndex('/project/default/editor?schema=auth')
    await waitFor(() => {
      expect(localStorage.getItem(LOCAL_STORAGE_KEYS.LAST_SELECTED_SCHEMA('default'))).toBe('auth')
    })

    expect(screen.getByRole('heading', { name: 'Recent items' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/project/default/editor')
    expect(router.state.location.search).toEqual({ schema: 'auth' })
    expect(router.history.length).toBe(1)
  })

  it('redirects when the explicit ?schema= matches the last opened table schema', async () => {
    const { router } = await renderEditorIndex('/project/default/editor?schema=public')

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/project/default/editor/42')
      expect(router.state.location.search).toEqual({ schema: 'public' })
    })
    expect(router.history.length).toBe(1)
  })
})
