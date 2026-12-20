# Security

Campus Flow is a local browser demo. It has no server, account system, access control, or security boundary between organizers. Data stored in `localStorage` can be read by anyone with access to the same browser profile, and CSV exports contain attendee details.

Do not use real or sensitive attendee information in this demo. For production use, add a secure backend, authentication, authorization, input validation, retention controls, and a privacy review.

If you find a security issue in the source code, please report it privately to the repository owner through GitHub’s security advisory feature instead of posting real personal data in a public issue.
