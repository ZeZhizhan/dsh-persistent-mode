import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import pkg from '../package.json' with { type: 'json' }
import { apply, inject } from '../index.js'

const root = new URL('../', import.meta.url)
const read = (file) => readFileSync(new URL(file, root), 'utf8')

test('包入口、图标与 Cordis 注册名称一致', () => {
  assert.equal(typeof apply, 'function')
  assert.deepEqual(inject, ['agents', 'webServer', 'goals'])
  for (const file of [...Object.values(pkg.exports), pkg.dsh.bundle.patch, ...pkg.files]) {
    assert.ok(existsSync(new URL(file, root)), file)
  }
  assert.ok(read(pkg.dsh.bundle.patch).includes(`name: ${pkg.name}`))
})

test('浏览器入口加载到模型选择器旁的插槽', () => {
  let module, slot
  const load = (value) => { module = value }
  runInNewContext(read(pkg.exports['./client']), { window: { __ModuleLoader__: { load } } })
  assert.equal(module.id, pkg.name)
  const plugin = module.factory((id) => { assert.equal(id, 'react'); return {} })
  plugin.apply({ slots: {
    inject(name, register) { assert.equal(name, 'conversation.input.right'); register() },
    register(options, component) { slot = options; assert.equal(typeof component, 'function') },
  } })
  assert.equal(slot.name, 'conversation.input.right')
  assert.equal(slot.id, 'persistent-mode')
})
