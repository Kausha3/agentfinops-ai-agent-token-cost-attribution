# Security Policy

## Supported Versions

This repository is an early MVP. Security fixes are accepted for the default branch.

## Reporting a Vulnerability

Do not open a public issue for secrets, credential exposure, authentication bypasses, or data leakage.

Email the repository owner or use a private GitHub security advisory if available. Include:

- affected endpoint or file
- reproduction steps
- observed impact
- suggested fix, if known

## Secrets

Do not commit real provider credentials. Use `.env.local` for local development and a deployment secrets manager for hosted environments.
