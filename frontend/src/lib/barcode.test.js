import { describe, expect, it } from 'vitest'
import { cameraErrorMessage, cleanBarcode } from './barcode'

describe('cleanBarcode', () => {
  it('accepts 8 to 14 digits, ignoring spaces and dashes', () => {
    expect(cleanBarcode('045496590048')).toBe('045496590048')
    expect(cleanBarcode(' 0454 9659-0048 ')).toBe('045496590048')
    expect(cleanBarcode('12345678')).toBe('12345678')
  })

  it('rejects anything else', () => {
    for (const bad of ['', null, undefined, '1234567', '123456789012345', 'abc12345678', '1234 5678 x']) {
      expect(cleanBarcode(bad)).toBeNull()
    }
  })
})

describe('cameraErrorMessage', () => {
  it('explains a denied permission', () => {
    Object.defineProperty(globalThis.navigator, 'mediaDevices', { value: { getUserMedia: () => {} }, configurable: true })
    expect(cameraErrorMessage({ name: 'NotAllowedError' })).toMatch(/permission/i)
    expect(cameraErrorMessage({ name: 'NotFoundError' })).toMatch(/no camera/i)
    expect(cameraErrorMessage(new Error('x'))).toMatch(/could not start/i)
  })
})
