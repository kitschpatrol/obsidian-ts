import { x } from 'tinyexec'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { configure, exec, isCompatible, ObsidianError, ObsidianVersionError } from '../src/exec'

vi.mock('tinyexec')

function cliOutput(stdout: string) {
	return { exitCode: 0, stderr: '', stdout }
}

beforeEach(() => {
	configure({ binary: 'test-obsidian' })
})

afterEach(() => {
	configure({ binary: 'obsidian' })
	vi.resetAllMocks()
})

it.each([
	['1.15.1', false],
	['1.16.1', false],
	['1.16.2', true],
	['1.17.0', true],
	['1.17.0-beta.1', false],
	['2.0.0', false],
])('checks desktop version %s against the supported range', async (version, compatible) => {
	vi.mocked(x).mockResolvedValue(cliOutput(`${version} (installer 1.16.2)`))
	expect(await isCompatible()).toBe(compatible)
})

it('rejects an incompatible app before dispatching the requested command', async () => {
	vi.mocked(x).mockResolvedValue(cliOutput('1.16.1 (installer 1.16.2)'))
	await expect(exec('create')).rejects.toMatchObject({
		cliVersion: '1.16.1',
		name: ObsidianVersionError.name,
		requiredRange: '^1.16.2',
	})
	expect(x).toHaveBeenCalledTimes(1)
})

it('rechecks after malformed output even when it contains a supported version', async () => {
	vi.mocked(x)
		.mockResolvedValueOnce(cliOutput('Unexpected response from installer 1.16.2'))
		.mockResolvedValueOnce(cliOutput('1.16.2 (installer 1.12.7)'))
	await expect(isCompatible()).rejects.toThrow(ObsidianError)
	expect(await isCompatible()).toBe(true)
})

it('shares the version probe across concurrent calls and rechecks after switching binaries', async () => {
	vi.mocked(x)
		.mockResolvedValueOnce(cliOutput('1.16.2 (installer 1.16.2)'))
		.mockResolvedValueOnce(cliOutput('1.16.1 (installer 1.16.2)'))
	expect(await Promise.all([isCompatible(), isCompatible()])).toEqual([true, true])
	configure({ binary: 'other-obsidian' })
	expect(await isCompatible()).toBe(false)
	expect(vi.mocked(x).mock.calls.map(([binary]) => binary)).toEqual([
		'test-obsidian',
		'other-obsidian',
	])
})

it('retries the version probe while the target vault opens and dispatches the command once', async () => {
	vi.mocked(x)
		.mockResolvedValueOnce(cliOutput('Error: Command "version" not found.'))
		.mockResolvedValueOnce(cliOutput('1.16.2 (installer 1.16.2)'))
		.mockResolvedValueOnce(cliOutput('Created'))
	expect(await exec('create', undefined, undefined, { vault: 'fixture' })).toBe('Created')
	expect(vi.mocked(x).mock.calls.map(([, args]) => args)).toEqual([
		['vault=fixture', 'version'],
		['vault=fixture', 'version'],
		['vault=fixture', 'create'],
	])
})
