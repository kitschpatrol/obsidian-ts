import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import * as base from '../src/commands/base'
import * as file from '../src/commands/file'
import { backupVault, restoreVault, setupVault } from './helpers'

beforeAll(() => {
	setupVault()
	backupVault()
})

afterAll(async () => {
	await restoreVault()
})

describe('list', () => {
	it('returns an array of base files', async () => {
		const bases = await base.list()
		expect(Array.isArray(bases)).toBe(true)
		for (const b of bases) {
			expect(typeof b).toBe('string')
		}
	})
})

describe('views', () => {
	it('lists the views of the active base file', async () => {
		await file.create({
			content:
				'views:\n  - type: table\n    name: Everything\n  - type: cards\n    name: Gallery\n',
			overwrite: true,
			path: '_test_views.base',
		})
		await file.open({ path: '_test_views.base' })
		const result = await base.views()
		expect(result).toEqual([
			{ name: 'Everything', type: 'table' },
			{ name: 'Gallery', type: 'cards' },
		])
	})
})

describe('views by file', () => {
	it('lists the views of a base file by path without opening it', async () => {
		await file.create({
			content: 'views:\n  - type: table\n    name: By Path\n',
			overwrite: true,
			path: '_test_views_path.base',
		})
		const result = await base.views({ path: '_test_views_path.base' })
		expect(result).toEqual([{ name: 'By Path', type: 'table' }])
	})

	it('lists the views of a base file by name', async () => {
		await file.create({
			content: 'views:\n  - type: cards\n    name: By Name\n',
			overwrite: true,
			path: '_test_views_name.base',
		})
		const result = await base.views({ file: '_test_views_name.base' })
		expect(result).toEqual([{ name: 'By Name', type: 'cards' }])
	})
})
