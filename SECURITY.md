# Security Policy

## Reporting a vulnerability

Please do not open a public issue for a security vulnerability. Report it privately through [GitHub Security Advisories](https://github.com/vosjs/skills/security/advisories/new). You will get an acknowledgement within a few days and updates until a fix ships.

## Scope

This repository holds instructions an agent follows (`skills/`), one command (`commands/setup.md`), two Claude Code hooks (`hooks/`, `scripts/`) and the manifests that package them. In scope:

- a skill, a reference or the setup command telling an agent to read, print, send or store a credential, or to act on words that are not the person's
- a hook reading anything but the repository it runs in and the session's own transcript, writing anything, or reaching the network
- a skill telling an agent to spend, sign in, publish or delete without the person's word for it
- a manifest that declares less than the plugin does: a host it reaches, a file it writes, a program it runs

Out of scope: what a person asks their own agent to record or write with these skills. The `vos` command the skills call lives in [vosjs/vos](https://github.com/vosjs/vos), which has its own policy. Issues in the hosted platform at vos.so go to security@vos.so, as https://vos.so/.well-known/security.txt says; a finding that touches more than one is welcome in any of the three.

## Supported versions

Only the latest release receives security fixes.
