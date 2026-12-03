import { satisfies, valid } from 'semver'
import { NonZeroExitError, x } from 'tinyexec'
import { log } from './log'

const OBSIDIAN_CLI_DOCS_URL = 'https://obsidian.md/help/cli'
const OBSIDIAN_CLI_VERSION = '^1.15.1'
const VERSION_REGEX = /^(\S+)\s+\(installer\s+(\S+)\)$/v

/**
 * Error thrown when the Obsidian CLI returns a non-zero exit code or when CLI
 * command reports a logical error in stdout e.g. (the process exits 0 but
 * output starts with `Error:`).
 */
export class ObsidianError extends Error {
	readonly exitCode: number | undefined
	readonly stderr: string
	readonly stdout: string

	constructor(
		message: string,
		stderr: string,
		stdout: string,
		exitCode: number | undefined,
		options?: { cause?: unknown },
	) {
		super(
			[message, stderr, stdout].find((text) => text !== '') ?? 'Obsidian CLI command failed',
			options,
		)
		this.name = 'ObsidianError'
		this.stderr = stderr
		this.stdout = stdout
		this.exitCode = exitCode
	}
}

/**
 * Error thrown when the Obsidian CLI binary is not found on the system PATH.
 */
export class ObsidianNotFoundError extends Error {
	constructor(binary: string) {
		super(
			`Obsidian CLI binary "${binary}" was not found on your PATH. Install and register the Obsidian CLI: ${OBSIDIAN_CLI_DOCS_URL}`,
		)
		this.name = 'ObsidianNotFoundError'
	}
}

/**
 * Error thrown when the installed Obsidian CLI version is not compatible with
 * the version range required by this library.
 */
export class ObsidianVersionError extends Error {
	readonly cliVersion: string
	readonly requiredRange: string

	constructor(cliVersion: string, requiredRange: string) {
		super(
			`Obsidian CLI version ${cliVersion} is not compatible with required range ${requiredRange}`,
		)
		this.name = 'ObsidianVersionError'
		this.cliVersion = cliVersion
		this.requiredRange = requiredRange
	}
}

export type VersionInfo = { installer: string; version: string }

/** Parse the desktop and installer versions reported by the CLI. */
export function parseVersion(output: string): VersionInfo {
	const [, version = '', installer = ''] = VERSION_REGEX.exec(output) ?? []
	if (valid(version) === null || valid(installer) === null) {
		throw new ObsidianError(`Invalid version string: ${output}`, '', output, undefined)
	}

	return { installer, version }
}

let globalVault: string | undefined
let globalBinary = 'obsidian'
let cachedVersion: undefined | { binary: string; vault?: string; version: Promise<string> }

/**
 * Check whether the installed Obsidian CLI version is semver-compatible with
 * the version range required by this library ({@link OBSIDIAN_CLI_VERSION}).
 *
 * The version is cached for the current binary and vault. A failed probe can be
 * retried on the next call.
 *
 * @returns `true` if the CLI version satisfies the required range, `false`
 *   otherwise.
 * @throws {ObsidianNotFoundError} If the Obsidian CLI binary is not on PATH.
 * @throws {ObsidianError} If the CLI fails or reports an unrecognized version.
 */
export async function isCompatible(): Promise<boolean> {
	return satisfies(await getCliVersion(globalBinary, globalVault), OBSIDIAN_CLI_VERSION)
}

async function getCliVersion(binary: string, vault?: string): Promise<string> {
	if (cachedVersion?.binary === binary && cachedVersion.vault === vault) {
		return cachedVersion.version
	}

	const entry = { binary, vault, version: readCliVersion(binary, vault) }
	cachedVersion = entry
	try {
		return await entry.version
	} catch (error) {
		if (cachedVersion === entry) {
			cachedVersion = undefined
		}

		throw error
	}
}

async function readCliVersion(binary: string, vault?: string): Promise<string> {
	const args = vault === undefined || vault === '' ? ['version'] : [`vault=${vault}`, 'version']
	const deadline = Date.now() + 5000
	for (;;) {
		try {
			const output = await runCli(binary, args)
			return valid(output) ?? parseVersion(output).version
		} catch (error) {
			// A newly opened vault can accept CLI requests before registering its commands.
			if (
				!(error instanceof ObsidianError) ||
				!error.stdout.startsWith('Error: Command "version" not found.') ||
				Date.now() >= deadline
			) {
				throw error
			}

			await new Promise<void>((resolve) => {
				setTimeout(resolve, 100)
			})
		}
	}
}

/**
 * Set global defaults for vault name and binary path.
 *
 * @param options - Command options.
 * @param options.vault - Default vault name to use for all commands. Pass
 *   `null` to clear.
 * @param options.binary - Path or name of the Obsidian CLI binary (default:
 *   `"obsidian"`).
 */
// eslint-disable-next-line ts/no-restricted-types -- null is intentional for unsetting vault
export function configure(options: { binary?: string; vault?: null | string }): void {
	if (options.vault === null) {
		globalVault = undefined
	} else if (options.vault !== undefined) {
		globalVault = options.vault
	}

	if (options.binary === undefined || options.binary === globalBinary) {
		return
	}

	if (options.binary === '') {
		throw new Error('binary must be a non-empty string')
	}

	globalBinary = options.binary
	cachedVersion = undefined
}

/**
 * Get the currently configured global vault name.
 */
export function getVault(): string | undefined {
	return globalVault
}

/**
 * Execute an Obsidian CLI command.
 *
 * Builds args in the CLI's `key=value` / bare-flag syntax and calls the
 * `obsidian` binary via tinyexec, returning trimmed stdout.
 *
 * @param command - The CLI command to execute (e.g. `"files"`, `"daily:read"`).
 * @param parameters - Key-value parameters appended as `key=value` args.
 * @param flags - Bare-word boolean flags (e.g. `["total", "verbose"]`).
 * @param options - Per-call options.
 * @param options.skipErrorCheck - Skip the `Error:` prefix check on stdout
 *   (used by content-returning commands).
 * @param options.vault - Override the default vault name.
 * @param retryTimeout - For a repeatable read, kill a stalled CLI process after
 *   this many milliseconds and retry it once.
 *
 * @returns Trimmed stdout from the CLI.
 * @throws {ObsidianNotFoundError} If the binary is not on PATH.
 * @throws {ObsidianVersionError} If the CLI version is not compatible.
 * @throws {ObsidianError} If the CLI returns an error.
 */
export async function exec(
	command: string,
	parameters?: Record<string, number | string>,
	flags?: string[],
	options?: { skipErrorCheck?: boolean; vault?: string },
	retryTimeout?: number,
): Promise<string> {
	const binary = globalBinary
	const vault = options?.vault ?? globalVault
	const version = await getCliVersion(binary, vault)
	if (!satisfies(version, OBSIDIAN_CLI_VERSION)) {
		throw new ObsidianVersionError(version, OBSIDIAN_CLI_VERSION)
	}

	const args: string[] = []

	if (vault !== undefined && vault !== '') {
		args.push(`vault=${vault}`)
	}

	args.push(command)

	if (parameters) {
		if ('file' in parameters && 'path' in parameters) {
			throw new ObsidianError(
				'Options "file" and "path" are mutually exclusive — provide one or the other, not both.',
				'',
				'',
				undefined,
			)
		}

		for (const [key, value] of Object.entries(parameters)) {
			args.push(`${key}=${value}`)
		}
	}

	if (flags) {
		args.push(...flags)
	}

	return runCli(binary, args, { retryTimeout, skipErrorCheck: options?.skipErrorCheck })
}

async function runCli(
	binary: string,
	args: string[],
	{
		retryTimeout,
		skipErrorCheck = false,
	}: { retryTimeout?: number; skipErrorCheck?: boolean } = {},
): Promise<string> {
	try {
		const result = await runProcess(binary, args, retryTimeout)
		const output = result.stdout.trim()

		// Instead of returning a non-zero value and logging an error to `stderr`,
		// some errors return a string-based description on `stdout` and swallow the
		// error with a `0` return value. In these cases, `obsidian-ts` fishes the
		// error message out of the string and throws.
		if (!skipErrorCheck && output.startsWith('Error:')) {
			throw new ObsidianError(
				output.slice('Error:'.length).trim(),
				result.stderr,
				result.stdout,
				result.exitCode,
			)
		}

		return output
	} catch (error) {
		if (isSpawnError(error) || isNotFoundError(error)) {
			throw new ObsidianNotFoundError(binary)
		}

		if (error instanceof NonZeroExitError && error.output) {
			throw new ObsidianError(
				error.output.stderr.trim(),
				error.output.stderr,
				error.output.stdout,
				error.output.exitCode,
				{ cause: error },
			)
		}

		throw error
	}
}

async function runProcess(binary: string, args: string[], retryTimeout?: number) {
	for (let attempt = 1; ; attempt++) {
		log.debug(`${binary} ${args.join(' ')}`)
		const signal = retryTimeout === undefined ? undefined : AbortSignal.timeout(retryTimeout)
		try {
			return await x(binary, args, {
				nodeOptions: signal && { killSignal: 'SIGKILL', signal },
				throwOnError: true,
			})
		} catch (error) {
			if (!signal?.aborted) {
				throw error
			}

			if (attempt === 2) {
				throw new ObsidianError(
					`Obsidian CLI timed out after two attempts: ${binary} ${args.join(' ')}`,
					'',
					'',
					undefined,
					{ cause: error },
				)
			}
		}
	}
}

function isSpawnError(error: unknown): error is NodeJS.ErrnoException {
	return error instanceof Error && 'code' in error && error.code === 'ENOENT'
}

/**
 * On Windows, cross-spawn runs the binary through `cmd.exe` which exits with
 * code 1 instead of ENOENT when the binary is not found.
 */
function isNotFoundError(error: unknown): boolean {
	return (
		error instanceof NonZeroExitError && error.output?.stderr.includes('is not recognized') === true
	)
}
