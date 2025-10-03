# EventEase API (Backend)

Tech: Node.js, Express, TypeScript, MongoDB (Mongoose)

## Setup

1. Install dependencies:

```bash
cd backend
npm install
```

2. Create `.env` from `.env.example` and fill the values.

3. Start MongoDB locally or via Docker:

```bash
docker run -d --name eventease-mongo -p 27017:27017 mongo:7
```

4. Run in development:

```bash
npm run dev
```

The server will listen on `http://localhost:4000` and expose `GET /health`.

## Scripts
- `npm run dev` - watch mode
- `npm run build` - compile TypeScript to `dist/`
- `npm start` - run compiled server 