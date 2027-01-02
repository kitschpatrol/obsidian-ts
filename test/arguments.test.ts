import { x } from 'tinyexec'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import * as base from '../src/commands/base'
import * as daily from '../src/commands/daily'
import * as file from '../src/commands/file'
import * as folder from '../src/commands/folder'
import * as property from '../src/commands/property'
import * as publish from '../src/commands/publish'
import * as tag from '../src/commands/tag'
import * as task from '../src/commands/task'
import * as unique from '../src/commands/unique'
import * as vault from '../src/commands/vault'
import { configure } from '../src/exec'

// Checks how options map to CLI arguments without a running Obsidian instance

vi.mock('tinyexec')

beforeEach(() => {
	// Use a fresh binary name so every test probes the (mocked) version first
	configure({ binary: `test-obsidian-${crypto.randomUUID()}` })
	vi.mocked(x)
		.mockResolvedValueOnce({ exitCode: 0, stderr: '', stdout: '1.16.2 (installer 1.16.2)' })
		.mockResolvedValue({ exitCode: 0, stderr: '', stdout: '' })
})

afterEach(() => {
	configure({ binary: 'obsidian' })
	vi.resetAllMocks()
})

function commandArguments(): readonly string[] | undefined {
	return vi.mocked(x).mock.calls.at(-1)?.[1]
}

function respond(stdout: string) {
	vi.mocked(x).mockResolvedValue({ exitCode: 0, stderr: '', stdout })
}

it.each([
	[
		'file.create',
		async () => file.create({ content: String.raw`C:\new`, path: 'a.md', raw: true }),
		['create', 'path=a.md', String.raw`content=C:\new`, 'raw'],
	],
	[
		'file.append',
		async () => file.append({ content: 'x', path: 'a.md', raw: true }),
		['append', 'content=x', 'path=a.md', 'raw'],
	],
	[
		'file.prepend',
		async () => file.prepend({ content: 'x', path: 'a.md', raw: true }),
		['prepend', 'content=x', 'path=a.md', 'raw'],
	],
	[
		'unique.create',
		async () => unique.create({ content: 'x', raw: true }),
		['unique', 'content=x', 'raw'],
	],
	[
		'base.create',
		async () => base.create({ content: 'x', path: 'a.base', raw: true }),
		['base:create', 'path=a.base', 'content=x', 'raw'],
	],
	[
		'daily.append',
		async () => daily.append({ content: 'x', raw: true }),
		['daily:append', 'content=x', 'raw'],
	],
	[
		'daily.prepend',
		async () => daily.prepend({ content: 'x', raw: true }),
		['daily:prepend', 'content=x', 'raw'],
	],
	['task.show', async () => task.show({ daily: true, line: 3 }), ['task', 'line=3', 'daily']],
	['tag.info', async () => tag.info({ name: 'a' }), ['tag', 'name=a', 'verbose']],
])('maps %s options to CLI arguments', async (_name, run, expected) => {
	await run()
	expect(commandArguments()).toEqual(expected)
})

it('returns every vault and folder info field', async () => {
	respond('name\tv\npath\t/v\nfiles\t3\nfolders\t2\nsize\t10')
	expect(await vault.info()).toEqual({ files: 3, folders: 2, name: 'v', path: '/v', size: 10 })
	expect(commandArguments()).toEqual(['vault'])

	respond('path\tnotes\nfiles\t3\nfolders\t0\nsize\t10')
	expect(await folder.info({ path: 'notes' })).toEqual({
		files: 3,
		folders: 0,
		path: 'notes',
		size: 10,
	})
	expect(commandArguments()).toEqual(['folder', 'path=notes'])
})

it('omits raw unless requested', async () => {
	await file.create({ content: 'x', path: 'a.md' })
	expect(commandArguments()).toEqual(['create', 'path=a.md', 'content=x'])
})

it('passes file and path to base:views', async () => {
	respond('Everything\ttable')
	expect(await base.views({ path: 'a.base' })).toEqual([{ name: 'Everything', type: 'table' }])
	expect(commandArguments()).toEqual(['base:views', 'path=a.base'])
	await base.views({ file: 'a' })
	expect(commandArguments()).toEqual(['base:views', 'file=a'])
	await base.views()
	expect(commandArguments()).toEqual(['base:views'])
})

it.each([
	[
		'file.total',
		async () => file.total({ ext: 'md', folder: 'notes' }),
		['files', 'folder=notes', 'ext=md', 'total'],
	],
	[
		'folder.total',
		async () => folder.total({ folder: 'deep' }),
		['folders', 'folder=deep', 'total'],
	],
	[
		'task.total',
		async () =>
			task.total({
				active: true,
				daily: true,
				done: true,
				path: 'a.md',
				status: '?',
				todo: true,
			}),
		['tasks', 'path=a.md', 'status=?', 'total', 'done', 'todo', 'active', 'daily'],
	],
	[
		'tag.total',
		async () => tag.total({ active: true, file: 'a' }),
		['tags', 'file=a', 'total', 'active'],
	],
	[
		'property.aliasTotal',
		async () => property.aliasTotal({ active: true, path: 'a.md' }),
		['aliases', 'path=a.md', 'total', 'active'],
	],
	[
		'publish.statusTotal',
		async () => publish.statusTotal({ changed: true, deleted: true, new: true }),
		['publish:status', 'total', 'new', 'changed', 'deleted'],
	],
])('forwards %s filters', async (_name, run, expected) => {
	respond('4')
	expect(await run()).toBe(4)
	expect(commandArguments()).toEqual(expected)
})

it('keeps unfiltered totals unchanged', async () => {
	respond('7')
	expect(await task.total()).toBe(7)
	expect(commandArguments()).toEqual(['tasks', 'total'])
})

it('returns zero for filtered totals with no matches', async () => {
	respond('No tasks found.')
	expect(await task.total({ path: 'empty.md' })).toBe(0)
	respond('No tags found.')
	expect(await tag.total({ path: 'empty.md' })).toBe(0)
})
