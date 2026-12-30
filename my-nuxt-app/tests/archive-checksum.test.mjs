import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash, webcrypto } from 'node:crypto'
import { archiveChecksum } from '../app/utils/archiveChecksum.ts'

for (const name of ['htn-p017', 'htn-g01']) {
  test(name + ' 的浏览器原生校验和 HTTP 兼容校验均与归档一致', async () => {
    const file = readFileSync(new URL('../public/reports/' + name + '.docx', import.meta.url))
    const expected = createHash('sha256').update(file).digest('hex')
    const bytes = Uint8Array.from(file)
    assert.equal(await archiveChecksum(bytes.buffer, webcrypto.subtle), expected)
    assert.equal(await archiveChecksum(bytes.buffer, null), expected)
    bytes[0] ^= 1
    assert.notEqual(await archiveChecksum(bytes.buffer, null), expected)
  })
}
