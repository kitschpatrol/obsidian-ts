import type { Simplify } from 'type-fest'
import { z } from 'zod'
import type { FileOrPath, Vault } from '../types'
import { exec } from '../exec'
import { parseJsonWith, parseLines, stripPrefix } from '../parse'

export type BaseCreateOptions = Simplify<
	FileOrPath &
		Vault & {
			content?: string
			name?: string
			newTab?: boolean
			open?: boolean
			view?: string
		}
>

export type BaseQueryOptions = Simplify<
	FileOrPath &
		Vault & {
			view?: string
		}
>

const baseQueryResultSchema = z.object({
	'file name': z.string(),
	path: z.string(),
})
export type BaseQueryResult = z.infer<typeof baseQueryResultSchema>

export type BaseView = {
	name: string
	type: string
}

/**
 * List all base files in the vault.
 *
 * CLI command: `bases`
 *
 * @returns List of base file names.
 */
export async function list(options?: Vault): Promise<string[]> {
	const output = await exec('bases', undefined, undefined, options)

	return output.startsWith('No ') ? [] : parseLines(output)
}

/**
 * List views in the active base file.
 *
 * CLI command: `base:views`
 *
 * The CLI only reads the currently active file, so open the base first (e.g.
 * with `file.open()`).
 *
 * @returns Views in the active base file, each with its name and type.
 * @throws {ObsidianError} If the CLI returns an error, for example when no base
 *   file is active.
 */
export async function views(options?: Vault): Promise<BaseView[]> {
	const output = await exec('base:views', undefined, undefined, options)

	if (output.startsWith('No ')) {
		return []
	}

	return parseLines(output).map((line) => {
		const separatorIndex = line.lastIndexOf('\t')
		return separatorIndex === -1
			? { name: line, type: '' }
			: { name: line.slice(0, separatorIndex), type: line.slice(separatorIndex + 1) }
	})
}

/**
 * Create a new item in a base.
 *
 * CLI command: `base:create`
 *
 * @param options - Command options.
 * @param options.file - Base file name.
 * @param options.path - Base file path.
 * @param options.view - View name.
 * @param options.name - New file name.
 * @param options.content - Initial content.
 * @param options.open - Open file after creating.
 * @param options.newTab - Open in new tab.
 *
 * @returns Path to created file.
 * @throws {ObsidianError} If the CLI returns an error or the response cannot be
 *   parsed.
 */
export async function create(options?: BaseCreateOptions): Promise<string> {
	const parameters: Record<string, number | string> = {}
	if (options?.file !== undefined && options.file !== '') {
		parameters.file = options.file
	}

	if (options?.path !== undefined && options.path !== '') {
		parameters.path = options.path
	}

	if (options?.view !== undefined && options.view !== '') {
		parameters.view = options.view
	}

	if (options?.name !== undefined && options.name !== '') {
		parameters.name = options.name
	}

	if (options?.content !== undefined) {
		parameters.content = options.content
	}

	const flags: string[] = []
	if (options?.open) {
		flags.push('open')
	}

	if (options?.newTab) {
		flags.push('newtab')
	}

	const result = await exec(
		'base:create',
		parameters,
		flags.length > 0 ? flags : undefined,
		options,
	)

	return stripPrefix(result)
}

/**
 * Query a base and return results.
 *
 * CLI command: `base:query`
 *
 * @param options - Command options.
 * @param options.file - Base file name.
 * @param options.path - Base file path.
 * @param options.view - View name to query.
 *
 * @returns Array of objects with file name and path.
 * @throws {ObsidianError} If the CLI returns an error or the response is not
 *   valid JSON.
 */
export async function query(options?: BaseQueryOptions): Promise<BaseQueryResult[]> {
	const parameters: Record<string, number | string> = {}
	if (options?.file !== undefined && options.file !== '') {
		parameters.file = options.file
	}

	if (options?.path !== undefined && options.path !== '') {
		parameters.path = options.path
	}

	if (options?.view !== undefined && options.view !== '') {
		parameters.view = options.view
	}

	parameters.format = 'json'
	const result = await exec('base:query', parameters, undefined, options)

	return parseJsonWith(result, z.array(baseQueryResultSchema))
}
