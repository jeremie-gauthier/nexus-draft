import { expect, test } from 'vitest'
import { isSearchShortcut } from './useSearchShortcut'

const keys = { key: 'k', metaKey: false, ctrlKey: false, altKey: false, shiftKey: false }

test('takes Cmd+K and Ctrl+K, whatever the caps lock', () => {
  expect(isSearchShortcut({ ...keys, metaKey: true })).toBe(true)
  expect(isSearchShortcut({ ...keys, ctrlKey: true })).toBe(true)
  expect(isSearchShortcut({ ...keys, key: 'K', ctrlKey: true })).toBe(true)
})

test('leaves a typed K, AltGr+K and other keys alone', () => {
  expect(isSearchShortcut(keys)).toBe(false)
  expect(isSearchShortcut({ ...keys, ctrlKey: true, altKey: true })).toBe(false)
  expect(isSearchShortcut({ ...keys, ctrlKey: true, shiftKey: true })).toBe(false)
  expect(isSearchShortcut({ ...keys, key: 'j', metaKey: true })).toBe(false)
})
