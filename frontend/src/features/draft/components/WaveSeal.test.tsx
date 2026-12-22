import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import WaveSeal from './WaveSeal'

const seal = (count: number) => renderToStaticMarkup(<WaveSeal count={count} />)

describe('WaveSeal', () => {
  it('fills half per waveclear hero, full at two', () => {
    expect(seal(0)).toContain('class="wave-seal"')
    expect(seal(1)).toContain('class="wave-seal half"')
    expect(seal(1)).toContain('height:50%')
    expect(seal(2)).toContain('class="wave-seal full"')
    expect(seal(2)).toContain('Waveclear : 2 héros sur 2')
  })
})
