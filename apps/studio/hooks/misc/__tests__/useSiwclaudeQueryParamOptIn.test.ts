// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useSiwclaudeQueryParamOptIn } from '../useSiwclaudeQueryParamOptIn'
import { customRenderHook } from '@/tests/lib/custom-render'

const mockSetValue = vi.hoisted(() => vi.fn())

vi.mock('../useLocalStorage', () => ({
  useLocalStorageQuery: () => [false, mockSetValue],
}))

describe('useSiwclaudeQueryParamOptIn', () => {
  beforeEach(() => {
    mockSetValue.mockClear()
  })

  it('enables the flag when siwclaude-enabled=1 is present', () => {
    customRenderHook(useSiwclaudeQueryParamOptIn, { initialUrl: '/sign-in?siwclaude-enabled=1' })

    expect(mockSetValue).toHaveBeenCalledWith(true)
  })

  it.each([undefined, '0', 'true', ''])('does nothing for %j', (value) => {
    customRenderHook(useSiwclaudeQueryParamOptIn, {
      initialUrl: value === undefined ? '/sign-up' : `/sign-up?siwclaude-enabled=${value}`,
    })

    expect(mockSetValue).not.toHaveBeenCalled()
  })
})
