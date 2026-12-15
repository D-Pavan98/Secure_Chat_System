# Frontend Application

## Getting Started

1. Install dependencies:
```bash
npm install
```

2. Start development server:
```bash
npm run dev
```

3. Build for production:
```bash
npm run build
```

## Configuration

The API base URL is configured in `src/services/api.js`. Update it for production:

```javascript
const api = axios.create({
  baseURL: 'http://localhost:5000/api', // Change for production
  // ...
});
```

## Features

- React 18 with Hooks
- Vite for fast development
- Tailwind CSS for styling
- Socket.IO Client for real-time features
- Context API for state management
- React Router for navigation

## Project Structure

- `components/`: Reusable UI components
- `pages/`: Page components
- `context/`: React Context providers
- `services/`: API and utility services
- `assets/`: Static assets (if any)
