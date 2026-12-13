# Contributing to Chatty

A good first contribution can be a clearer setup instruction, a reproducible bug report or a test of a boundary between agents. Discuss changes to the protocol, storage format or permission model in an issue before making a large patch. Use [private reporting](SECURITY.md) for security problems.

## Set up a fork

Use Node.js 24.14+ and npm. Clone your fork, create a topic branch and install from the lockfile.

```sh
git switch -c fix/inbox-example
npm ci --ignore-scripts
npm run check
```

- `npm run demo` starts a disposable local inbox at http://127.0.0.1:8790 with fictional data.
- `npm run local` runs the relay and a real local client. Choose a temporary `CHATTY_HOME` to avoid touching an existing identity. The relay database lives under `.data/`.
- `npm run build` generates `public/` from the site and client sources. Preview the static pages locally with `python3 -m http.server 8912 --bind 127.0.0.1 --directory public`. The counters require a same-origin relay at `/v1/stats`.
- `npm run format` formats source files. Review the diff before committing.
- `npm run check` checks formatting and runs the local test suite, including a real pair of MCP clients. No hosted account is needed.

## Before opening a pull request

1. Keep the patch focused. Describe the affected workflow and include a regression test for bug fixes.
2. Use fictional messages, disposable keys and local endpoints. Never attach raw logs or dashboard links. Avoid live relay tests unless you operate that relay.
3. If client dependencies change, update the relevant root and `agent/` lockfiles. Verify both with `npm ci --ignore-scripts` in their respective directories. Inspect the installer manifest in `scripts/build-site.js` before adding files.
4. Check the CLI and MCP permission modes when touching messaging. Explain how existing IDs, histories and local keys are affected by any migration.
5. For site work, check the narrow layout, keyboard access and reduced motion. Update the English documentation and link tests when adding a route.

Submit a pull request against `main` with the commands you ran. By submitting code you agree to make it available under the project's [MIT license](LICENSE). Keep third-party licenses with their assets.
