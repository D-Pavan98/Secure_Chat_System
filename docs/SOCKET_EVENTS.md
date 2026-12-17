# Socket.IO event reference

## 1. Overview

The project README states that Socket.IO provides real-time messaging and presence-related features. It identifies the backend event handler as:

- `backend/sockets/socketHandler.js`

The frontend Socket.IO context is:

- `frontend/src/context/SocketContext.jsx`

The README does not list the actual event names or payload schemas. This document therefore records the supported feature areas without inventing event identifiers.

## 2. Capabilities identified in the README

| Capability | Expected behavior described by README | Event names |
|---|---|---|
| Real-time messages | Deliver messages instantly | To be confirmed in source |
| Presence | Reflect online/offline status | To be confirmed in source |
| Typing indicator | Indicate when a participant is typing | To be confirmed in source |
| Delivery status | Reflect that a message was delivered | To be confirmed in source |
| Seen status | Reflect that a message was seen | To be confirmed in source |

## 3. Event contract template

For every event found in the backend and frontend source, document:

```text
Event name:
Direction: client -> server / server -> client
Purpose:

Authentication required:
Authorization checks:
Room or recipient targeting:

Payload:
Payload validation:
Acknowledgement (if any):

Emitted when:
Expected client behavior:
Failure behavior:
Related tests:
```

## 4. Security and reliability checks

When reviewing each event, verify:

- The socket connection is authenticated using the intended session mechanism.
- The server derives the acting user identity from the authenticated connection, not an untrusted user ID in the payload.
- Users can join or receive events only for conversations they are authorized to access.
- Message send events validate content and enforce size limits.
- Client-provided delivery/seen updates cannot modify another user's messages without authorization.
- Reconnection behavior does not create duplicate message submissions.
- The server defines what happens when a recipient is offline.
- Errors and acknowledgements have consistent, documented behavior.

## 5. Relationship to HTTP endpoints

The README also documents HTTP endpoints for sending messages and marking messages as seen. Inspect the implementation to determine whether Socket.IO events:

- persist messages directly,
- call shared service/controller logic,
- only notify clients after an HTTP operation,
- or use a combination of these approaches.

Document one authoritative persistence path to avoid inconsistent message state.

## 6. Source files to inspect

- `backend/sockets/socketHandler.js`
- `backend/server.js`
- `frontend/src/context/SocketContext.jsx`
- `backend/controllers/chatController.js`
- `backend/models/Message.js`
