import { beforeAll, describe, expect, it } from 'vitest'
import * as general from '../src/commands/general'
import { setupVault } from './helpers'

/** Matches semver-like version strings */
const SEMVER_PREFIX_REGEX = /^\d+\.\d+\.\d+/v

beforeAll(() => {
	setupVault()
})

describe('version', () => {
	it('returns an object with version and installer', async () => {
		const result = await general.version()
		expect(result).toHaveProperty('version')
		expect(result).toHaveProperty('installer')
		expect(result.version).toMatch(SEMVER_PREFIX_REGEX)
		expect(result.installer).toMatch(SEMVER_PREFIX_REGEX)
	})

	it.runIf(process.env.OBSIDIAN_TEST_VERSION)(
		'uses the desktop and installer versions selected for CI',
		async () => {
			const expected = process.env.OBSIDIAN_TEST_VERSION
			expect(await general.version()).toEqual({ installer: expected, version: expected })
		},
	)
})
