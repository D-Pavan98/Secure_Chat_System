# Project documentation

This directory contains supporting documentation for the Secure Chat Application.

## Documents

| Document | Purpose |
|---|---|
| [Architecture](ARCHITECTURE.md) | High-level application components and request/message flows |
| [API documentation](API_DOCUMENTATION.md) | HTTP endpoint inventory from the project README |
| [Database schema](DATABASE_SCHEMA.md) | Known MongoDB/Mongoose entities and documentation checklist |
| [Security](SECURITY.md) | Describes the security controls claimed by the README and important limitations |
| [Socket events](SOCKET_EVENTS.md) | Real-time capabilities and an event-contract documentation template |

## Accuracy note

These documents are based on the project's supplied README, not on an inspection of its source code. Where the README does not specify implementation details (for example, exact Socket.IO event names, request bodies, response formats, schema fields, or encryption key handling), the documents explicitly identify those details as **to be confirmed**. Do not treat examples or suggested controls as implemented until verified in the code.

## Keeping documentation current

When changing an endpoint, model, socket event, authentication flow, or security behavior:

1. Update the relevant source code and tests.
2. Update the corresponding document in this directory.
3. Verify the documented method, path/event name, payload, response, and authorization rules against the implementation.
4. Avoid documenting a security property (especially end-to-end encryption) unless it is implemented and tested.
