# HTTP API reference

## 1. Conventions

The endpoint list below is transcribed from the supplied project README.

- Base URL in local development: `http://localhost:5000`
- API prefix: `/api`
- The README marks the listed endpoints as protected except where noted below.
- Authentication is described as JWT-based with `httpOnly` cookies.

The README does not provide request body schemas, response schemas, status codes, pagination rules, or error formats. Those details are intentionally not invented here. Confirm them in the route and controller implementation before publishing a complete API contract.

## 2. Authentication

| Method | Path | Authentication | Purpose |
|---|---|---|---|
| `POST` | `/api/auth/register` | Not stated as protected | Register a user |
| `POST` | `/api/auth/login` | Not stated as protected | Log in a user |
| `GET` | `/api/auth/me` | Protected | Get the current user |
| `POST` | `/api/auth/logout` | Protected | Log out a user |

## 3. Users

| Method | Path | Authentication | Purpose |
|---|---|---|---|
| `GET` | `/api/users` | Protected | Get all users |
| `GET` | `/api/users/:id` | Protected | Get a user by ID |
| `PUT` | `/api/users/profile` | Protected | Update the current user's profile |
| `PUT` | `/api/users/change-password` | Protected | Change password |
| `DELETE` | `/api/users/account` | Protected | Delete the current user's account |

## 4. Chat

| Method | Path | Authentication | Purpose |
|---|---|---|---|
| `GET` | `/api/chat/conversations` | Protected | Get conversations |
| `GET` | `/api/chat/conversation/:userId` | Protected | Get or create a conversation with a user |
| `GET` | `/api/chat/messages/:conversationId` | Protected | Get messages for a conversation |
| `POST` | `/api/chat/messages` | Protected | Send a message |
| `PUT` | `/api/chat/messages/seen/:conversationId` | Protected | Mark messages as seen |

## 5. Local development

Start the backend from the `backend/` directory using the script defined in its `package.json` (the README specifies `npm run dev`):

```bash
cd backend
npm install
npm run dev
```

The documented local backend address is `http://localhost:5000`.

## 6. Complete these contract details from the implementation

For each endpoint, add:

- Request path parameters and query parameters
- Request headers and cookie requirements
- Request body fields, types, validation, and examples
- Successful response body and status code
- Error response body and status codes
- Authorization rules and ownership checks
- Pagination, sorting, and filtering behavior where applicable

Do not copy example payloads from another application. Derive them from the actual validators, controllers, and model definitions in this repository.

## 7. Suggested endpoint documentation template

```text
### METHOD /path

Purpose:
Authentication:
Authorization/ownership rules:

Path parameters:
Query parameters:
Request body:

Success response:
Error responses:

Implementation:
Tests:
```

## 8. Source files to inspect

- `backend/routes/authRoutes.js`
- `backend/routes/userRoutes.js`
- `backend/routes/chatRoutes.js`
- `backend/controllers/authController.js`
- `backend/controllers/userController.js`
- `backend/controllers/chatController.js`
- `backend/middleware/auth.js`
