# Decisions

## Authentication and credential storage

- **Decision:** Hash passwords with bcryptjs at cost 12 and sign stateless JWT access tokens using the environment-configured secret and expiry.
- **Alternatives:** Store plaintext or reversibly encrypted passwords; keep server-side session records; use a different password-hashing package.
- **Reason:** Bcrypt is explicitly required, its cost exceeds the minimum policy, and signed tokens avoid adding a session store to the initial API. Credentials are compared through bcrypt and password hashes are excluded from normal queries and response objects.
