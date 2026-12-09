# Security Policy

## Supported versions

| Version | Supported |
| --- | --- |
| 1.x | Yes |

## Reporting a vulnerability

Please do not open a public issue for a security problem.

Report it privately through GitHub Security Advisories:
https://github.com/nekonaru/hadiria/security/advisories/new

Include:

- What you found and where (page, endpoint or file).
- Steps to reproduce it.
- The impact you think it has.
- The version or commit you tested.

You can expect an acknowledgment within 7 days and a status update when a fix is ready.

## Scope

In scope:

- The web application in this repository, including its server actions and API routes.
- Authentication, session handling, QR token validation and data access.

Out of scope:

- Vulnerabilities in third-party services (Vercel, Supabase, GitHub).
- Social engineering and physical access to an attendee's phone.
- Denial of service through raw traffic volume.
