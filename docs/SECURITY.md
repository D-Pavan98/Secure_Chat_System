# Security notes

## 1. Scope and accuracy

This document records security mechanisms claimed by the supplied project README and highlights items that must be verified in the implementation. It is not a security audit or a claim that the application is production-secure.

## 2. Controls described in the README

| Area | README description | Verification needed |
|---|---|---|
| Authentication | JWT-based login/register | Verify signing, verification, expiry, and error handling |
| Token storage | JWT in `httpOnly` cookies | Verify `secure`, `sameSite`, `path`, and cookie expiry |
| Password storage | bcrypt password hashing | Verify hashing occurs before persistence and compare is used at login |
| Protected endpoints | Authentication middleware | Verify every protected route and ownership checks |
| Messaging | Optional Base64-based “secure mode” | Base64 is encoding, not encryption |
| CORS | `CLIENT_URL` configuration | Verify exact allowed origin and credential behavior |

## 3. Important: Base64 is not encryption

Base64 is a reversible encoding format. It does not provide confidentiality, integrity, authentication, or key management. Anyone who obtains a Base64-encoded message can decode it without a secret key.

Therefore, if the current `encryption.js` only applies Base64 encoding/decoding, describe the feature as **encoding**, not encryption. Do not claim that it protects message confidentiality.

If message confidentiality at rest or in transit is a requirement, select and implement a cryptographic design appropriate to the threat model. Authenticated encryption (for example, AES-GCM) can protect data when used correctly, but key generation, storage, distribution, rotation, nonce handling, and recovery are also essential.

End-to-end encryption is a stronger and different property: message plaintext should be available only to intended endpoints, not the application server. It requires a suitable client-side key agreement and messaging protocol. Merely encrypting a field in the backend does not establish end-to-end encryption.

## 4. Production security checklist

Treat this as a review checklist, not a list of features already implemented.

### Authentication and sessions

- [ ] Use a high-entropy JWT secret stored outside source control.
- [ ] Verify the accepted JWT algorithm and token expiry.
- [ ] Set cookie `httpOnly` and `secure` appropriately for deployment.
- [ ] Choose a deliberate `sameSite` policy based on frontend/backend origins.
- [ ] Implement CSRF protection appropriate to cookie-authenticated state-changing requests.
- [ ] Ensure logout invalidates or expires the session according to the chosen design.
- [ ] Avoid returning password hashes or sensitive authentication data in API responses.

### Authorization

- [ ] Verify users can access only conversations in which they are participants.
- [ ] Verify message reads, sends, and seen updates enforce conversation membership.
- [ ] Verify profile/account operations apply to the authenticated account, not an arbitrary user ID.
- [ ] Apply equivalent authentication and authorization to Socket.IO events.

### Input and abuse controls

- [ ] Validate request bodies, query parameters, and route parameters on the server.
- [ ] Enforce message length and request size limits.
- [ ] Rate-limit login, registration, and other abuse-prone endpoints.
- [ ] Avoid logging passwords, JWTs, cookies, or message plaintext.
- [ ] Review file upload handling if uploads are added later.

### Transport and deployment

- [ ] Use HTTPS in production.
- [ ] Configure CORS with explicit trusted origins; do not use wildcard origins with credentials.
- [ ] Review security headers.
- [ ] Keep dependencies patched and audit dependency changes.
- [ ] Keep `.env` files and secrets out of Git.
- [ ] Restrict database network access and use least-privilege database credentials.
- [ ] Define backup, retention, and incident-response procedures.

## 5. Environment variable handling

The README provides these example variables:

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/telegram-clone
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRE=7d
NODE_ENV=development
CLIENT_URL=http://localhost:5173
```

The example JWT secret is a placeholder and must never be used in a real deployment. Keep real credentials in environment configuration or a secrets manager, not in committed files.

## 6. Reporting a vulnerability

Until a private security contact or disclosure process is configured, do not publish secrets, exploit details, or personal data in public issue reports. Add a monitored private reporting channel before inviting external security reports.

## 7. Files to review

- `backend/middleware/auth.js`
- `backend/controllers/authController.js`
- `backend/controllers/userController.js`
- `backend/controllers/chatController.js`
- `backend/sockets/socketHandler.js`
- `backend/server.js`
- `frontend/src/services/encryption.js`
- `frontend/src/services/api.js`
- `.env.example`
