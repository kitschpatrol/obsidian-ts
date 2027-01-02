import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import * as daily from '../src/commands/daily'
import * as file from '../src/commands/file'
import * as task from '../src/commands/task'
import { backupVault, restoreVault, setupVault } from './helpers'

/** Matches "YYYY-MM-DD.md" daily note paths */
const DATE_PATH_REGEX = /^\d{4}-\d{2}-\d{2}\.md$/v

let dailyPath: string | undefined

beforeAll(async () => {
	setupVault()
	backupVault()
	// Capture the daily path early so afterAll can always clean up,
	// even if individual tests fail.
	try {
		dailyPath = await daily.path()
	} catch {
		dailyPath = undefined
	}
})

afterAll(async () => {
	// Clean up the daily note so Obsidian's index doesn't retain a ghost
	// entry after the file is removed by restoreVault.
	if (dailyPath !== undefined && dailyPath !== '') {
		try {
			await file.delete({ path: dailyPath, permanent: true })
		} catch {
			// No op
		}
	}

	await restoreVault()
})

describe('path', () => {
	it('returns a date-formatted file path', async () => {
		dailyPath = await daily.path()
		expect(dailyPath).toMatch(DATE_PATH_REGEX)
	})
})

describe('daily note operations', () => {
	it('creates, reads, appends, and prepends to the daily note', async () => {
		dailyPath = await daily.path()

		// Use overwrite to ensure the file is created on disk even if
		// Obsidian's index has a ghost entry from a previous run.
		await file.create({ content: 'Daily test content', overwrite: true, path: dailyPath })

		// Read it back via CLI
		const content = await daily.read()
		expect(content).toContain('Daily test content')

		// Append content
		await daily.append({ content: 'appended to daily' })
		const afterAppend = await file.read({ path: dailyPath })
		expect(afterAppend).toContain('appended to daily')

		// Prepend content
		await daily.prepend({ content: 'prepended to daily' })
		const afterPrepend = await file.read({ path: dailyPath })
		expect(afterPrepend).toContain('prepended to daily')
	})

	it('appends and prepends to a heading section of the daily note', async () => {
		dailyPath = await daily.path()
		await file.create({
			content: '# Log\n\nfirst entry\n\n# Other\n\nunrelated',
			overwrite: true,
			path: dailyPath,
		})

		await daily.append({ content: 'appended to log', heading: 'Log' })
		const afterAppend = await file.read({ path: dailyPath })
		expect(afterAppend.indexOf('appended to log')).toBeGreaterThan(
			afterAppend.indexOf('first entry'),
		)
		expect(afterAppend.indexOf('appended to log')).toBeLessThan(afterAppend.indexOf('# Other'))

		await daily.prepend({ content: 'prepended to other', heading: 'Other' })
		const afterPrepend = await file.read({ path: dailyPath })
		expect(afterPrepend.indexOf('prepended to other')).toBeGreaterThan(
			afterPrepend.indexOf('# Other'),
		)
		expect(afterPrepend.indexOf('prepended to other')).toBeLessThan(
			afterPrepend.indexOf('unrelated'),
		)
	})
})

describe('raw content', () => {
	it('appends and prepends to the daily note with backslashes kept as typed', async () => {
		dailyPath = await daily.path()
		await file.create({ content: 'raw daily', overwrite: true, path: dailyPath })

		await daily.append({ content: String.raw`C:\new`, raw: true })
		await daily.prepend({ content: String.raw`\theta`, raw: true })
		const content = await file.read({ path: dailyPath })
		expect(content).toContain(String.raw`C:\new`)
		expect(content).toContain(String.raw`\theta`)
	})
})

describe('daily tasks', () => {
	it('shows and counts tasks in the daily note', async () => {
		dailyPath = await daily.path()
		await file.create({
			content: '- [ ] Daily task one\n- [x] Daily task two',
			overwrite: true,
			path: dailyPath,
		})
		// Ensure the file is indexed before querying tasks
		await file.read({ path: dailyPath })

		expect(await task.show({ daily: true, line: 1 })).toContain('Daily task one')
		expect(await task.total({ daily: true })).toBe(2)
		expect(await task.total({ daily: true, done: true })).toBe(1)
	})
})
