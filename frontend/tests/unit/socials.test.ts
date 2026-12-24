import { expect, it } from 'vitest'
import { websiteUrl } from '@/domain/socials'

it('makes links only from web addresses', () => {
  expect(websiteUrl(' fox.example/me ')).toBe('https://fox.example/me')
  expect(websiteUrl('http://fox.example')).toBe('http://fox.example/')
  for (const bad of [
    'javascript:alert(1)',
    ' JavaScript:alert(1)',
    'java\nscript:alert(1)',
    'data:text/html,x',
    'https://bank.example@evil.example',
    'ask me',
    'fox',
    '',
  ])
    expect(websiteUrl(bad), bad).toBeNull()
})
