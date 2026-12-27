# Focus Board

Focus Board is a local, single-user task tracker built with MongoDB, Express, React and Node.js. It has **no authentication**. Anyone who can reach the API can read and change every task. Keep the development servers and database on loopback.

## Features

- Create and edit tasks with a required title (up to 200 characters) and optional description (up to 5,000 characters).
- Complete or reopen tasks, track progress and switch between All, Active and Completed views.
- Confirm deletion or cancel without changing the task.
- Use labeled forms, keyboard controls and visible focus indicators on a responsive board. The interface includes loading, empty and error states and uses no external assets.

## Architecture

| Layer | Technology and role |
| --- | --- |
| `frontend/` | React 19 renders the board. Vite 7 serves it locally and proxies requests under `/api` to `http://127.0.0.1:3000`. |
| `backend/app.js` | Express 5 validates input and returns JSON responses and errors. |
| `backend/tasks.js` | Mongoose 9 defines the task schema and reads and writes MongoDB documents. |
| `backend/server.js` | Node.js connects to MongoDB before starting the loopback HTTP server. |

The board fetches `GET /api/tasks` and filters the list locally. API clients can also request `?completed=true` or `?completed=false`. The board creates tasks with `POST /api/tasks` and uses `PATCH` and `DELETE` on `/api/tasks/:id` for individual tasks.

## Prerequisites

- Git
- Node.js 22.12 or newer with npm for both packages
- MongoDB Community Server installed locally

## Local setup

### 1. Clone the repository

```sh
git clone https://github.com/jashkumar00/focus-board.git
cd focus-board
```

Start each terminal below in the cloned repository root. Leave each server running while you use the board.

### 2. Start MongoDB

If MongoDB is installed as a service, start that service and confirm it listens on `127.0.0.1:27017`. Otherwise, with `mongod` on your PATH, run the following in a dedicated terminal. This example keeps the database in a sibling directory outside the checkout. Create the directory only once.

```sh
mkdir ../focus-board-data
mongod --dbpath ../focus-board-data --bind_ip 127.0.0.1 --port 27017
```

### 3. Start the backend

```sh
cd backend
npm install
npm start
```

The defaults work with the MongoDB setup above. To override them, copy `backend/.env.example` to `backend/.env` and edit it before starting the server.

```dotenv
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/focus_board
```

If you change the API port, update the proxy target in `frontend/vite.config.js` to match. Wait for the backend to report that it is listening before opening the board.

### 4. Start the frontend

```sh
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite, typically `http://127.0.0.1:5173`. To create a production build in `frontend/dist/`, run `npm run build` from `frontend/`. The development proxy applies only to the dev server.

## Backend tests

After installing backend dependencies, run the following from the repository root.

```sh
cd backend
npm test
```

The Node.js test runner and Supertest exercise Express routes for task operations, filtering, invalid input and JSON errors. The tests inject **stub stores** into the app, so they need neither a running MongoDB instance nor a separately started API. They do not verify Mongoose queries, database persistence, server startup or browser integration.

The backend tests passed (3/3) with a stub store, and the frontend production build succeeded. Manual browser testing against local MongoDB covered creation, editing, completion, reopening, filtering, deletion and persistence after refresh.

## AI development experience

Code0 helped plan and implement Focus Board. Its outputs were reviewed, and tests and the build were run independently.

Specific tasks where Code0 was used:

- Planned the MERN task-tracker architecture and implementation.
- Drafted the Mongoose task model and persistence layer.
- Implemented Express CRUD routes, validation and error handling.
- Created backend route tests with a stub store.
- Built the React task board, API client and responsive styling.

## Screenshot

![Focus Board with two example tasks](docs/focus-board.png)

## Known limitations

- Changes made in another tab are not synchronized automatically; refresh to reconcile the board.
- A timed-out create request may have succeeded. Refresh before retrying to avoid duplicates.