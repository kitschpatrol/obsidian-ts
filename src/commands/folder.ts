import type { Simplify } from 'type-fest'
import { z } from 'zod'
import type { Vault } from '../types'
import { exec } from '../exec'
import { parseKeyValueWith, parseLines, parseNumber } from '../parse'

const folderInfoSchema = z.object({
	files: z.coerce.number(),
	folders: z.coerce.number(),
	path: z.string(),
	size: z.coerce.number(),
})
export type FolderInfo = z.infer<typeof folderInfoSchema>

export type FolderInfoOptions = Simplify<Vault & { path: string }>

export type FolderListOptions = Simplify<Vault & { folder?: string }>

/**
 * Show folder info.
 *
 * CLI command: `folder`
 *
 * @param options - Command options.
 * @param options.path - Folder path.
 *
 * @returns Folder path, file and folder counts, and size.
 * @throws {ObsidianError} If the CLI returns an error.
 */
export async function info(options: FolderInfoOptions): Promise<FolderInfo> {
	const output = await exec('folder', { path: options.path }, undefined, options)

	return parseKeyValueWith(output, folderInfoSchema)
}

/**
 * List folders in the vault.
 *
 * CLI command: `folders`
 *
 * @param options - Command options.
 * @param options.folder - Filter by parent folder.
 *
 * @returns List of folder paths.
 * @throws {ObsidianError} If the CLI returns an error.
 */
export async function list(options?: FolderListOptions): Promise<string[]> {
	const output = await exec('folders', listParameters(options), undefined, options)

	return output.startsWith('No ') ? [] : parseLines(output)
}

/**
 * Return the total number of folders in the vault.
 *
 * CLI command: `folders total`
 *
 * @param options - Command options.
 * @param options.folder - Only count folders in this parent folder.
 *
 * @returns Total number of matching folders.
 * @throws {ObsidianError} If the CLI returns an error.
 */
export async function total(options?: FolderListOptions): Promise<number> {
	const output = await exec('folders', listParameters(options), ['total'], options)

	return output.startsWith('No ') ? 0 : parseNumber(output)
}

function listParameters(options?: FolderListOptions): Record<string, number | string> {
	const parameters: Record<string, number | string> = {}
	if (options?.folder !== undefined && options.folder !== '') {
		parameters.folder = options.folder
	}

	return parameters
}
