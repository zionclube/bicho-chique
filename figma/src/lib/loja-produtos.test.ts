import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatPrecoCampo, imageKind, parsePrecoReais, slugifyNome, splitDescricao } from './loja-produtos-texto.ts'

test('preço em reais vira centavos', () => {
  assert.equal(parsePrecoReais('46,90'), 4690)
  assert.equal(parsePrecoReais('R$ 1.234,50'), 123450)
  assert.equal(parsePrecoReais('9.90'), 990)
  assert.equal(formatPrecoCampo(4690), '46,90')
})

test('descrição separa parágrafos', () => {
  assert.deepEqual(splitDescricao('Primeiro.\n\nSegundo parágrafo.'), ['Primeiro.', 'Segundo parágrafo.'])
})

test('nome vira endereço curto', () => {
  assert.equal(slugifyNome('Shampoo neutro para cães e gatos'), 'shampoo-neutro-para-caes-e-gatos')
})

test('reconhece jpg, png e webp', () => {
  assert.equal(imageKind(Uint8Array.of(0xff, 0xd8, 0xff, 0x00)), 'image/jpeg')
  assert.equal(imageKind(Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)), 'image/png')
  const webp = new Uint8Array(12)
  webp.set([0x52, 0x49, 0x46, 0x46], 0)
  webp.set([0x57, 0x45, 0x42, 0x50], 8)
  assert.equal(imageKind(webp), 'image/webp')
  assert.equal(imageKind(Uint8Array.of(0x00, 0x01)), null)
})
