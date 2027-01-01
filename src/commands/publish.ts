import type { Simplify } from 'type-fest'
import { z } from 'zod'
import type { FileOrPath, Vault, VaultFile } from '../types'
import { exec } from '../exec'
import { parseKeyValueWith, parseLines, parseNumber, stripPrefix } from '../parse'

const publishSiteInfoSchema = z.object({
	slug: z.string(),
	url: z.string(),
})
export type PublishSiteInfo = z.infer<typeof publishSiteInfoSchema>

export type PublishStatusOptions = Simplify<
	Vault & {
		changed?: boolean
		deleted?: boolean
		new?: boolean
	}
>

export type PublishAddOptions = Simplify<FileOrPath & Vault & { changed?: boolean }>

/**
 * Show Obsidian Publish site info.
 *
 * CLI command: `publish:site`
 *
 * @returns Publish site info as key-value pairs.
 * @throws {ObsidianError} If the CLI returns an error.
 */
export async function site(options?: Vault): Promise<PublishSiteInfo> {
	const output = await exec('publish:site', undefined, undefined, options)

	return parseKeyValueWith(output, publishSiteInfoSchema)
}

/**
 * List published notes.
 *
 * CLI command: `publish:list`
 *
 * @returns List of published note paths.
 * @throws {ObsidianError} If the CLI returns an error.
 */
export async function list(options?: Vault): Promise<string[]> {
	const output = await exec('publish:list', undefined, undefined, options)

	return output.startsWith('No ') ? [] : parseLines(output)
}

/**
 * Return the total number of published notes.
 *
 * CLI command: `publish:list total`
 *
 * @returns Total number of published notes.
 * @throws {ObsidianError} If the CLI returns an error.
 */
export async function listTotal(options?: Vault): Promise<number> {
	const output = await exec('publish:list', undefined, ['total'], options)

	return parseNumber(output)
}

/**
 * List publish changes.
 *
 * CLI command: `publish:status`
 *
 * @param options - Command options.
 * @param options.new - Show new files only.
 * @param options.changed - Show changed files only.
 * @param options.deleted - Show deleted files only.
 *
 * @returns Publish status details.
 * @throws {ObsidianError} If the CLI returns an error.
 */
export async function status(options?: PublishStatusOptions): Promise<string> {
	const flags = statusFlags(options)
	const result = await exec(
		'publish:status',
		undefined,
		flags.length > 0 ? flags : undefined,
		options,
	)

	return result
}

/**
 * Return the total number of publish status entries.
 *
 * CLI command: `publish:status total`
 *
 * @param options - Command options.
 * @param options.new - Only count new files.
 * @param options.changed - Only count changed files.
 * @param options.deleted - Only count deleted files.
 *
 * @returns Total number of matching publish status entries.
 * @throws {ObsidianError} If the CLI returns an error.
 */
export async function statusTotal(options?: PublishStatusOptions): Promise<number> {
	const output = await exec(
		'publish:status',
		undefined,
		['total', ...statusFlags(options)],
		options,
	)

	return parseNumber(output)
}

/**
 * Publish a file or all changed files.
 *
 * CLI command: `publish:add`
 *
 * @param options - Command options.
 * @param options.file - File name.
 * @param options.path - File path.
 * @param options.changed - Publish all changed files.
 *
 * @returns The published file path.
 * @throws {ObsidianError} If the CLI returns an error.
 */
export async function add(options?: PublishAddOptions): Promise<string> {
	const parameters: Record<string, number | string> = {}
	if (options?.file !== undefined && options.file !== '') {
		parameters.file = options.file
	}

	if (options?.path !== undefined && options.path !== '') {
		parameters.path = options.path
	}

	const flags: string[] = []
	if (options?.changed) {
		flags.push('changed')
	}

	const result = await exec(
		'publish:add',
		parameters,
		flags.length > 0 ? flags : undefined,
		options,
	)

	return stripPrefix(result)
}

/**
 * Unpublish a note from Obsidian Publish.
 *
 * CLI command: `publish:remove`
 *
 * @param options - Command options.
 * @param options.file - File name.
 * @param options.path - File path.
 *
 * @returns The unpublished file path.
 * @throws {ObsidianError} If the CLI returns an error.
 */
export async function remove(options?: VaultFile): Promise<string> {
	const parameters: Record<string, number | string> = {}
	if (options?.file !== undefined && options.file !== '') {
		parameters.file = options.file
	}

	if (options?.path !== undefined && options.path !== '') {
		parameters.path = options.path
	}

	const result = await exec('publish:remove', parameters, undefined, options)

	return stripPrefix(result)
}

/**
 * Open the published version of a note in a browser.
 *
 * CLI command: `publish:open`
 *
 * @param options - Command options.
 * @param options.file - File name.
 * @param options.path - File path.
 *
 * @returns The opened published note URL.
 * @throws {ObsidianError} If the CLI returns an error.
 */
export async function open(options?: VaultFile): Promise<string> {
	const parameters: Record<string, number | string> = {}
	if (options?.file !== undefined && options.file !== '') {
		parameters.file = options.file
	}

	if (options?.path !== undefined && options.path !== '') {
		parameters.path = options.path
	}

	const result = await exec('publish:open', parameters, undefined, options)

	return stripPrefix(result)
}

function statusFlags(options?: PublishStatusOptions): string[] {
	const flags: string[] = []
	if (options?.new) {
		flags.push('new')
	}

	if (options?.changed) {
		flags.push('changed')
	}

	if (options?.deleted) {
		flags.push('deleted')
	}

	return flags
}
