# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

Entries are drafted with LLM assistance via [Chagent](https://github.com/kitschpatrol/chagent).

## [0.5.0] - 2027-01-01

### Added

- Add a `raw` option to `file.create()`, `file.append()`, `file.prepend()`, `daily.append()`, `daily.prepend()`, `base.create()`, and `unique.create()` to preserve literal backslashes in `content`.
- Allow `base.views()` to select a base by `file` or `path` without opening it first, defaulting to the active file. Export `BaseViewsOptions`.
- Add a `daily` option to `task.show()` to look up a task in the daily note.
- Add `folder` and `ext` filters to `file.total()` and a parent `folder` filter to `folder.total()`.
- Allow `task.total()` to filter by `file`, `path`, `active`, `daily`, `done`, `todo`, and `status`, matching `task.list()`.
- Add `file`, `path`, and `active` filters to `tag.total()` and `property.aliasTotal()`, and export `TagTotalOptions`.
- Add `new`, `changed`, and `deleted` filters to `publish.statusTotal()`.

### Changed

- **Breaking:** Require Obsidian Desktop `^1.16.2` because earlier versions silently ignore `raw` and the `file` and `path` options on `base.views()`.
- Update lognow to `^0.9.1` so pretty-printed logs use color and line wrapping only when writing to a terminal.

### Removed

- **Breaking:** Remove the `info` option from `vault.info()` and the exported `VaultInfoOptions` type. Accept an optional `Vault` override and always return the complete `VaultInfo` object.
- **Breaking:** Remove the `info` option from `folder.info()` and `FolderInfoOptions`. Make `path`, `files`, `folders`, and `size` required fields of `FolderInfo`.
- **Breaking:** Remove the `total` option from `tag.info()` and `TagInfoOptions` so tag lookups always return occurrence details.

### Fixed

- Return `0` from `file.total()`, `folder.total()`, `task.total()`, `tag.total()`, and `property.aliasTotal()` when the CLI reports no matches, avoiding a numeric parsing error.
- Require tinyexec `^1.6.0` to fix Windows argument escaping and handling of executable paths containing spaces.

### Documentation

- Update the Obsidian compatibility guidance and API tables for base views, filtered totals, and vault metadata. Explain how the CLI converts literal `\n` and `\t` in `content` unless `raw` is set.
- Clarify that the `file` option on `base.views()`, `base.create()`, and `base.query()` must include the `.base` extension.
- Correct the `bookmark.list()` return documentation to list `title`, `type`, and `value`.
- Remove the README section describing the use of AI-generated code and the extent of human review.

### Maintenance

- Share CLI argument construction between listing and counting functions and extract flag handling for file and base creation.
- Add offline tests for CLI argument handling and expand integration coverage for raw content, base lookups, daily tasks, filtered totals, and folder metadata.
- Update CI and compatibility tests to target Obsidian Desktop `1.16.2`.
- Update pnpm to `12.31.0`, migrate the ESLint 10 exception for `eslint-plugin-jsx-a11y` to a peer override, and remove obsolete build approvals and release-age exemptions.
- Update `tsdown`, `@kitschpatrol/shared-config`, and `@kitschpatrol/chagent`, and refresh the pinned GitHub Actions for CI, releases, repository metadata, and dependency updates.
- Use `git merge-base --is-ancestor` to verify that release tags point to commits on the default branch before creating a GitHub release.

## [0.4.0] - 2026-12-02

### Added

- Add a `heading` option to `file.append()`, `file.prepend()`, `daily.append()`, and `daily.prepend()` to insert content at the end or start of a named heading section.

### Changed

- **Breaking:** Require Obsidian Desktop `^1.15.1` and reject prerelease versions during compatibility checks.
- **Breaking:** Make `base.views()` read the active base file, accept only a vault override, and return the new exported `BaseView` objects with `name` and `type` fields. Return an empty array when the base has no views.
- **Breaking:** Drop the ignored `file` and `path` options from `publish.status()` and `PublishStatusOptions`.
- **Breaking:** Adopt type-fest 6 in the published type declarations, raising the supported TypeScript minimum to 6.0.

### Removed

- **Breaking:** Remove `vault.open()` and `VaultOpenOptions` because `vault:open` is available only in Obsidian’s interactive TUI.

### Fixed

- Check compatibility in the target vault, cache the version for the current binary and vault, and retry the version probe for up to five seconds while a newly opened vault registers its commands.
- Validate semantic versions in compatibility checks and `general.version()`, report malformed output as `ObsidianError`, and consistently report a missing CLI binary as `ObsidianNotFoundError` on Windows.
- Retry `hotkey.list()` once if it stalls for 10 seconds and throw `ObsidianError` if the second attempt also times out.
- Require tinyexec `^1.4.0` to fix Windows batch-script argument escaping and preserve multibyte CLI output split across stream chunks.

### Documentation

- Clarify how to register the CLI and keep Obsidian running, distinguish the desktop app requirement from the installer requirement, and explain when `isCompatible()` rejects.
- Document top-level `await`, multiple statements, and how to return a result from `dev.evaluate()`.
- Document heading syntax and missing-heading errors for note edits, and clarify that `file.prepend()` inserts content after any existing frontmatter.
- Explain that 0.x minor releases can change public APIs or requirements.
- Update the contributor guide’s pull request guidance and document chagent’s role in maintaining the changelog.

### Maintenance

- Retry the Obsidian installer up to three times in Windows CI when it exits without installing the executable.
- Update runtime requirements for lognow and semver.
- Add a maintained changelog and run chagent during the release version bump to generate changelog entries.
- Refresh chagent, shared-config, tsdown, Vitest, pnpm, and GitHub Actions dependencies. Update pnpm’s release-age exceptions and enable installation of the tsdown contributor skill.
- Test against Obsidian 1.15.1 on Linux, macOS, and Windows, and verify that the desktop and installer versions match the CI configuration.
- Add test coverage for heading-targeted edits, active base views, disabled Publish, top-level `await`, compatibility probes, and hotkey listing timeouts.
- Stop tracking local Claude Code settings.

## [0.3.2] - 2026-11-01

### Maintenance

- Update runtime requirements for lognow and Zod.
- Refresh shared-config, tsdown, Vitest, pnpm, and GitHub Actions dependencies, and clean up dependency-installation exceptions.
- Build before lint/fix commands and replace the contributor-skill prepare hook with pnpm-managed skill installation.
- Validate release tags against the repository's default branch and use the triggering tag for the GitHub release.
- Move scheduled dependency updates from weekly to monthly.
- Make link checks ignore loopback URLs and tolerate empty link sets.

## [0.3.1] - 2026-10-06

### Maintenance

- Add a weekly and manually runnable dependency-update workflow that includes Obsidian CLI parity review.
- Update shared-config and pnpm, and add automatic contributor-skill synchronization through a prepare hook.

## [0.3.0] - 2026-10-05

### Changed

- **Breaking:** Change the Node.js requirement to `^24.1.0 || >=26.0.0`, dropping Node.js 25 support.

### Documentation

- Update Node.js installation requirements and Obsidian CLI links in the README and missing-binary error guidance.

### Maintenance

- Refresh runtime requirements for lognow, semver, tinyexec, type-fest, and Zod.
- Upgrade contributor tooling to TypeScript 6, Vitest 5, pnpm 12, and shared-config 8, with Node.js `^24.16.0 || >=26.3.0` and updated compiler/lint checks.
- Add automated repository and homepage link checks, including weekly scheduled runs, and refresh CI/release actions.
- Rename cleanup to `clean-deep` and switch npm publishing to a one-time password from 1Password.

## [0.2.1] - 2026-05-16

### Documentation

- Expand contribution guidance, document ksc/mdat tooling, and refresh README links.

### Maintenance

- Refresh lognow, semver, tinyexec, type-fest, and Zod, adapting `setLogger()` typings to the updated logging API.
- Migrate to pnpm 11 and its `allowBuilds` configuration, refresh development tools and CI actions, and make cleanup cross-platform.
- Pass `NPM_AUTH_TOKEN` directly to the publish command and support GitHub release tags with or without a `v` prefix.

## [0.2.0] - 2026-04-07

### Changed

- **Breaking:** Require Obsidian CLI `^1.12.7` instead of `^1.12.4`.
- Name the default logger `obsidian-ts`.

### Fixed

- Raise `ObsidianNotFoundError` when Windows reports that the Obsidian binary is not recognized.

### Documentation

- Document the Obsidian 1.12.7+ requirement and update CI status and acknowledgments.

### Maintenance

- Update runtime requirements for lognow, tinyexec, and type-fest.
- Add build, lint, and live-Obsidian integration CI on Linux, macOS, and Windows, with installer caching and improved test-vault restoration.
- Refresh development dependencies and pnpm, and remove repository-level npm-token configuration.
- Update release and repository-metadata workflows with pinned actions and explicit permissions.

## [0.1.0] - 2026-03-03

### Added

- Provide an ESM library for Node.js 24.1+ with async command namespaces, default and named imports, exported option/result types, and validated CLI responses.
- Read, create, append to, prepend to, move, rename, and delete vault files, with file/folder listings, counts, and metadata.
- Support daily-note reading and editing, unique-note creation, random-note access, and template listing, reading, and insertion.
- Search vault contents with folder, case, and result-limit options, match counts, and matching-line context.
- Inspect backlinks, outgoing and unresolved links, discover orphan and dead-end notes, and retrieve outlines and word/character counts.
- Read, set, and remove note properties, and list properties, aliases, and tags with counts.
- Query and update tasks by file, line, or reference, with completion, daily-note, and custom-status options.
- List Bases and their views, create items, and query results.
- Discover and open vaults, inspect vault metadata, configure a default vault or custom binary, and override the vault per call.
- Expose workspace and tab inspection, saved-workspace APIs, recent files, bookmarks, and Obsidian web navigation.
- List and execute Obsidian commands, inspect hotkeys, and reload or restart Obsidian.
- Manage core/community plugins, restricted mode, themes, and CSS snippets.
- Inspect, read, restore, and compare local and Sync file versions, control Sync, and list deleted Sync files.
- Access Obsidian Publish site information, published notes, change status, and publishing, removal, and browser-opening operations.
- Expose developer tools for JavaScript evaluation, Chrome DevTools Protocol, console/error capture, DOM/CSS inspection, screenshots, and mobile emulation.
- Check Obsidian CLI compatibility against `^1.12.4` automatically or through `isCompatible()`, with typed errors for missing binaries, incompatible versions, and command failures.
- Expose `setLogger()` for custom logger injection and optional verbose command logging.

### Documentation

- Add npm installation and CLI setup guidance, an API reference, and examples for note editing, search, daily notes, plugins, vaults, logging, and error handling.

### Maintenance

- Set up TypeScript builds and declarations, linting and formatting, parser and live-vault tests, and npm/GitHub release tooling.

[0.1.0]: https://github.com/kitschpatrol/obsidian-ts/releases/tag/v0.1.0
[0.2.0]: https://github.com/kitschpatrol/obsidian-ts/compare/v0.1.0...v0.2.0
[0.2.1]: https://github.com/kitschpatrol/obsidian-ts/compare/v0.2.0...v0.2.1
[0.3.0]: https://github.com/kitschpatrol/obsidian-ts/compare/v0.2.1...v0.3.0
[0.3.1]: https://github.com/kitschpatrol/obsidian-ts/compare/v0.3.0...v0.3.1
[0.3.2]: https://github.com/kitschpatrol/obsidian-ts/compare/v0.3.1...v0.3.2
[0.4.0]: https://github.com/kitschpatrol/obsidian-ts/compare/v0.3.2...v0.4.0
[0.5.0]: https://github.com/kitschpatrol/obsidian-ts/compare/v0.4.0...v0.5.0
