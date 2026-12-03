import { x } from 'tinyexec'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import * as hotkey from '../src/commands/hotkey'
import { configure, ObsidianError } from '../src/exec'

vi.mock('tinyexec')

const { x: spawn } = await vi.importActual<{ x: typeof x }>('tinyexec')
const timeout = AbortSignal.timeout.bind(AbortSignal)

beforeEach(() => {
	configure({ binary: 'test-obsidian' })
	vi.mocked(x).mockResolvedValueOnce({ exitCode: 0, stderr: '', stdout: '1.15.1' })
	vi.spyOn(AbortSignal, 'timeout').mockImplementation(() => timeout(100))
})

afterEach(() => {
	configure({ binary: 'obsidian' })
	vi.restoreAllMocks()
	vi.resetAllMocks()
})

// Keep a partial response open long enough to exceed the deadline.
const stall: typeof x = (_binary, _args, options) =>
	spawn(process.execPath, ['-e', 'process.stdout.write("["); setTimeout(() => {}, 3000)'], options)

it('retries a stalled listing and parses the complete second response', async () => {
	const rows = [{ custom: 'default', hotkey: '', id: 'test-command' }]
	vi.mocked(x)
		.mockImplementationOnce(stall)
		.mockResolvedValueOnce({ exitCode: 0, stderr: '', stdout: JSON.stringify(rows) })

	expect(await hotkey.list({ vault: 'fixture' })).toEqual(rows)
	const args = ['vault=fixture', 'hotkeys', 'format=json', 'verbose', 'all']
	expect(vi.mocked(x).mock.calls.map(([, argv]) => argv)).toEqual([
		['vault=fixture', 'version'],
		args,
		args,
	])
})

it('reports an error if both listing attempts stall', async () => {
	vi.mocked(x).mockImplementation(stall)
	await expect(hotkey.list()).rejects.toThrow(ObsidianError)
	expect(x).toHaveBeenCalledTimes(3)
})
