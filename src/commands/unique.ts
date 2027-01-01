import type { Simplify } from 'type-fest'
import type { PaneType, Vault } from '../types'
import { exec } from '../exec'

export type UniqueCreateOptions = Simplify<
	Vault & {
		content?: string
		name?: string
		open?: boolean
		paneType?: PaneType
		raw?: boolean
	}
>

/**
 * Create a new note with a unique name.
 *
 * CLI command: `unique`
 *
 * @param options - Command options.
 * @param options.name - Note name.
 * @param options.content - Initial content. The CLI turns the literal sequences
 *   `\n` and `\t` into a newline and a tab unless `raw` is set.
 * @param options.paneType - Pane type to open in: `tab`, `split`, or `window`.
 * @param options.open - Open file after creating.
 * @param options.raw - Keep backslashes in `content` as typed, so `\n` and `\t`
 *   are not converted.
 * @throws {ObsidianError} If the CLI returns an error.
 */
export async function create(options?: UniqueCreateOptions): Promise<void> {
	const parameters: Record<string, number | string> = {}
	if (options?.name !== undefined && options.name !== '') {
		parameters.name = options.name
	}

	if (options?.content !== undefined && options.content !== '') {
		parameters.content = options.content
	}

	if (options?.paneType !== undefined) {
		parameters.paneType = options.paneType
	}

	const flags: string[] = []
	if (options?.open) {
		flags.push('open')
	}

	if (options?.raw) {
		flags.push('raw')
	}

	await exec('unique', parameters, flags.length > 0 ? flags : undefined, options)
}
