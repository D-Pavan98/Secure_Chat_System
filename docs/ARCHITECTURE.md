# Application architecture

## 1. Overview

The Secure Chat Application is described as a full-stack, real-time, one-to-one chat application built with:

- **Frontend:** React 18, Vite, React Router, Axios, Tailwind CSS, Framer Motion
- **Backend:** Node.js, Express.js
- **Database:** MongoDB with Mongoose
- **Real-time transport:** Socket.IO
- **Authentication:** JWT in `httpOnly` cookies, with bcryptjs for password hashing

This document describes the architecture visible from the supplied project README. It does not assume internal implementation details that have not been documented.

## 2. Component responsibilities

### Frontend

| Area | Existing location | Responsibility stated in README |
|---|---|---|
| UI components | `frontend/src/components/` | Sidebar, chat window, message bubble, profile, settings, protected route |
| Pages | `frontend/src/pages/` | Login, registration, and main chat views |
| State/context | `frontend/src/context/` | Authentication, Socket.IO connection, and theme state |
| Services | `frontend/src/services/` | Axios API configuration and message encoding/encryption behavior |
| App entry points | `App.jsx`, `main.jsx` | React application setup |

### Backend

| Area | Existing location | Responsibility stated in README |
|---|---|---|
| Configuration | `backend/config/` | MongoDB connection |
| Controllers | `backend/controllers/` | Authentication, user, and chat operations |
| Middleware | `backend/middleware/` | JWT authentication |
| Models | `backend/models/` | User, message, and conversation persistence models |
| Routes | `backend/routes/` | HTTP API route definitions |
| Sockets | `backend/sockets/` | Socket.IO event handlers |
| Server | `backend/server.js` | Express server entry point |

## 3. High-level request flow

The following is a conceptual flow based on the documented technologies and endpoint responsibilities. Confirm the exact middleware order and function calls in `server.js` and the route/controller files.

1. The React application makes an HTTP request through `frontend/src/services/api.js`.
2. The backend Express route receives the request.
3. Protected endpoints use the authentication middleware described in the README.
4. A controller performs the requested operation.
5. Mongoose models provide access to MongoDB.
6. The backend returns an HTTP response to the frontend.

## 4. Real-time messaging flow

The README identifies Socket.IO and these real-time capabilities:

- Instant message delivery
- Online/offline presence
- Typing indicators
- Sent, delivered, and seen message status

The exact event names, payload shapes, room strategy, acknowledgement behavior, and persistence sequence are not specified in the README. Record those contracts in [SOCKET_EVENTS.md](SOCKET_EVENTS.md) after checking `backend/sockets/socketHandler.js` and `frontend/src/context/SocketContext.jsx`.

## 5. Data concepts

The README lists three Mongoose models:

- `User`
- `Message`
- `Conversation`

The exact fields, indexes, references, validation rules, and deletion behavior are implementation-specific. See [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) for a safe documentation checklist.

## 6. Authentication boundary

The README states that JWTs are stored in `httpOnly` cookies and that protected routes use authentication middleware. Verify the following in source code before relying on this description in a deployment:

- Cookie options (`httpOnly`, `secure`, `sameSite`, `path`, and expiry)
- JWT signing algorithm, secret configuration, expiry, and verification
- CORS origin and credential settings
- CSRF protections appropriate to the cookie-based authentication design
- Socket.IO handshake authentication and authorization

## 7. Suggested architecture diagram

```text
+------------------------------+
| React frontend               |
| Pages / Components / Context |
| Axios API / Socket.IO client |
+---------------+--------------+
                |
        HTTP + Socket.IO
                |
+---------------v--------------+
| Node.js + Express backend    |
| Routes / Middleware          |
| Controllers / Socket handler|
+---------------+--------------+
                |
             Mongoose
                |
+---------------v--------------+
| MongoDB                      |
| User / Message / Conversation|
+------------------------------+
```

The diagram is logical, not a claim about deployment topology. The HTTP and Socket.IO connections may share the same server process, but verify that in `server.js`.

## 8. Source files to consult when updating this document

- `backend/server.js`
- `backend/config/database.js`
- `backend/routes/`
- `backend/controllers/`
- `backend/middleware/auth.js`
- `backend/models/`
- `backend/sockets/socketHandler.js`
- `frontend/src/services/api.js`
- `frontend/src/context/AuthContext.jsx`
- `frontend/src/context/SocketContext.jsx`
