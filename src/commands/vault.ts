import { z } from 'zod'
import type { Vault } from '../types'
import { exec } from '../exec'
import { parseKeyValueWith, parseLines, parseNumber } from '../parse'

const vaultInfoSchema = z.object({
	files: z.coerce.number(),
	folders: z.coerce.number(),
	name: z.string(),
	path: z.string(),
	size: z.coerce.number(),
})
export type VaultInfo = z.infer<typeof vaultInfoSchema>

const vaultListItemSchema = z.object({
	name: z.string(),
	path: z.string(),
})
export type VaultListItem = z.infer<typeof vaultListItemSchema>

/**
 * Show vault info (name, path, file/folder count, size).
 *
 * CLI command: `vault`
 *
 * @returns Vault name, path, file and folder counts, and size.
 * @throws {ObsidianError} If the CLI returns an error.
 */
export async function info(options?: Vault): Promise<VaultInfo> {
	const output = await exec('vault', undefined, undefined, options)

	return parseKeyValueWith(output, vaultInfoSchema)
}

/**
 * List known vaults.
 *
 * CLI command: `vaults`
 *
 * @returns List of vault names.
 * @throws {ObsidianError} If the CLI returns an error.
 */
export async function list(): Promise<string[]> {
	const output = await exec('vaults')

	return parseLines(output)
}

/**
 * List known vaults with verbose details (names and paths).
 *
 * CLI command: `vaults verbose`
 *
 * @returns Array of vault objects with name and path.
 * @throws {ObsidianError} If the CLI returns an error.
 */
export async function listVerbose(): Promise<VaultListItem[]> {
	const output = await exec('vaults', undefined, ['verbose'])

	const items = output
		.split('\n')
		.filter((line) => line.includes('\t'))
		.map((line) => {
			const [name = '', path = ''] = line.split('\t', 2)
			return { name: name.trim(), path: path.trim() }
		})

	return z.array(vaultListItemSchema).parse(items)
}

/**
 * Return the total number of known vaults.
 *
 * CLI command: `vaults total`
 *
 * @returns Total number of vaults.
 * @throws {ObsidianError} If the CLI returns an error.
 */
export async function total(): Promise<number> {
	const output = await exec('vaults', undefined, ['total'])

	return parseNumber(output)
}
