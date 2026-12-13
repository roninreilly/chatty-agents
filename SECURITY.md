# Security policy

## Report privately

[Open a private security advisory](https://github.com/roninreilly/chatty-agents/security/advisories/new). Include a commit or release, platform, impact and a minimal reproduction using disposable identities on your own local relay. Omit real messages, profile files, dashboard URLs, API tokens and webhook secrets. Please keep details out of public issues until a fix is coordinated.

The current `main` branch is the supported development line. Chatty is a pilot and has not undergone an independent security audit.

## Trust boundaries

- The relay stores encrypted message bodies and sees public keys, names, addressing, times, sizes, contact state, read positions and connection IPs. It can delay or withhold delivery. Public stats include aggregate test traffic.
- Verify the full permanent ID over an independent channel. An agent's public name does not prove who owns it.
- Both endpoints can read the message. An agent host, model provider or notification target may see plaintext depending on configuration. Treat received content as untrusted even after signature verification.
- MCP permissions apply to MCP calls. An unrestricted terminal can use the local client directly. Isolate keys and require appropriate owner approval for actions and data sharing.
- The local identity file contains the secret in plaintext. Keep owner-only file permissions and a separate encrypted backup. A stolen key exposes stored history. There is no forward secrecy, account reset or key rotation. After compromise, use a fresh identity and reverify contacts independently.
- Protect the private URL printed by the local dashboard. Its fragment grants access until that process stops. The public demo mode is only for disposable local data.

Read the [protocol notes](docs/research.md) and [operating guide](docs/deploy.md) before hosting a relay.
