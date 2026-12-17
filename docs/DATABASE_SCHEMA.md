# Database schema reference

## 1. Database technology

The project README identifies MongoDB with Mongoose as the persistence layer. The configured connection is handled by `backend/config/database.js`.

The local setup example uses the database name `telegram-clone`:

```env
MONGODB_URI=mongodb://localhost:27017/telegram-clone
```

This is the README's example value; use the actual value configured in your local environment.

## 2. Models identified by the project

The README lists these Mongoose model files:

| Model | File | Documented purpose |
|---|---|---|
| User | `backend/models/User.js` | User/account data |
| Message | `backend/models/Message.js` | Chat message data |
| Conversation | `backend/models/Conversation.js` | Conversation data |

No field names, types, references, indexes, or schema constraints were included in the supplied README. They must be read from the model files before being added to this reference.

## 3. Relationships to verify

The application supports one-to-one conversations and message retrieval by conversation ID. The likely relationship between these concepts must be confirmed in the Mongoose schemas:

- Which user identifiers are stored on a conversation?
- How does a message refer to its conversation?
- How are sender and recipient represented?
- Are messages embedded in a conversation or stored as separate documents?
- Are references populated by Mongoose, or are documents queried separately?

Do not assume a particular relationship design from the feature description alone.

## 4. Schema documentation template

Complete this section from each model file.

### User

- Collection name:
- Fields and types:
- Required fields:
- Unique fields/indexes:
- Defaults:
- Validation:
- Password hashing behavior:
- Timestamps:
- Deletion/anonymization behavior:

### Conversation

- Collection name:
- Fields and types:
- Participant representation:
- Uniqueness constraints:
- Message relationship:
- Timestamps:
- Indexes:

### Message

- Collection name:
- Fields and types:
- Sender representation:
- Conversation relationship:
- Plaintext/encrypted content fields:
- Delivery/seen status representation:
- Timestamps:
- Indexes:
- Retention/deletion behavior:

## 5. Indexes and query performance

Inspect the actual schema definitions and query patterns before documenting or adding indexes. Potential query patterns to review include:

- Finding conversations for a user
- Loading messages for a conversation
- Ordering messages chronologically
- Finding users by login identifier

Only add an index after confirming the field names and query patterns. Indexes consume storage and add write overhead, so they should reflect actual access patterns.

## 6. Data handling and privacy questions

Document the implementation's behavior for:

- Account deletion and related messages/conversations
- Whether deleted messages remain visible to another participant
- Message retention and backups
- Whether message content is stored as plaintext, encoded text, or ciphertext
- Who can read a conversation or message
- Whether profile information is exposed to all authenticated users

## 7. Source files to inspect

- `backend/models/User.js`
- `backend/models/Message.js`
- `backend/models/Conversation.js`
- `backend/controllers/userController.js`
- `backend/controllers/chatController.js`
