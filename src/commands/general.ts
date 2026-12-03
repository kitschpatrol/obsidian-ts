import type { VersionInfo } from '../exec'
import type { Vault } from '../types'
import { exec, parseVersion } from '../exec'

export type { VersionInfo } from '../exec'

/**
 * Show the Obsidian version.
 *
 * CLI command: `version`
 *
 * @returns The Obsidian version and installer version.
 * @throws {ObsidianError} If the version string cannot be parsed.
 */
export async function version(): Promise<VersionInfo> {
	return parseVersion(await exec('version'))
}

/**
 * Reload the vault.
 *
 * Takes vault even though undocumented.
 *
 * CLI command: `reload`
 */
export async function reload(options?: Vault): Promise<void> {
	await exec('reload', undefined, undefined, options)
}

/**
 * Restart the Obsidian app.
 *
 * CLI command: `restart`
 */
export async function restart(): Promise<void> {
	await exec('restart')
}
