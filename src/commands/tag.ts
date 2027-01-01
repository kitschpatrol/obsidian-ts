import type { Simplify } from 'type-fest'
import { z } from 'zod'
import type { FileOrPath, Vault } from '../types'
import { exec } from '../exec'
import { parseJsonWith, parseNumber } from '../parse'

const tagInfoSchema = z.object({
	count: z.coerce.number().optional(),
	tag: z.string(),
})
export type TagInfo = z.infer<typeof tagInfoSchema>

export type TagListOptions = Simplify<
	FileOrPath &
		Vault & {
			active?: boolean
			sort?: 'count'
		}
>

export type TagTotalOptions = Simplify<FileOrPath & Vault & { active?: boolean }>

export type TagInfoOptions = Simplify<Vault & { name: string }>

/**
 * List tags in the vault or for a specific file.
 *
 * CLI command: `tags`
 *
 * @param options - Command options.
 * @param options.file - File name.
 * @param options.path - File path.
 * @param options.sort - Sort by `count` (default: name).
 * @param options.active - Show tags for the active file.
 *
 * @returns Array of tag objects with tag name and optional count.
 * @throws {ObsidianError} If the CLI returns an error.
 */
export async function list(options?: TagListOptions): Promise<TagInfo[]> {
	const parameters: Record<string, number | string> = { ...fileParameters(options), format: 'json' }
	if (options?.sort !== undefined) {
		parameters.sort = options.sort
	}

	const flags: string[] = ['counts']
	if (options?.active) {
		flags.push('active')
	}

	const output = await exec('tags', parameters, flags, options)

	return output.startsWith('No ') ? [] : parseJsonWith(output, z.array(tagInfoSchema))
}

/**
 * Return the total number of tags.
 *
 * CLI command: `tags total`
 *
 * @param options - Command options.
 * @param options.file - Only count tags in this file name.
 * @param options.path - Only count tags in this file path.
 * @param options.active - Only count tags in the active file.
 *
 * @returns Total number of matching tags.
 * @throws {ObsidianError} If the CLI returns an error.
 */
export async function total(options?: TagTotalOptions): Promise<number> {
	const flags: string[] = ['total']
	if (options?.active) {
		flags.push('active')
	}

	const output = await exec('tags', fileParameters(options), flags, options)

	return output.startsWith('No ') ? 0 : parseNumber(output)
}

/**
 * Get tag info (occurrences, files, etc.).
 *
 * CLI command: `tag`
 *
 * @param options - Command options.
 * @param options.name - Tag name (without `#`).
 *
 * @returns Tag info with occurrence details.
 * @throws {ObsidianError} If the CLI returns an error.
 */
export async function info(options: TagInfoOptions): Promise<string> {
	const result = await exec('tag', { name: options.name }, ['verbose'], options)

	return result
}

function fileParameters(options?: FileOrPath): Record<string, number | string> {
	const parameters: Record<string, number | string> = {}
	if (options?.file !== undefined && options.file !== '') {
		parameters.file = options.file
	}

	if (options?.path !== undefined && options.path !== '') {
		parameters.path = options.path
	}

	return parameters
}
