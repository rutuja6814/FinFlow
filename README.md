# FinFlow: Student Finance Management System

FinFlow is a full-stack web app for tracking spending, setting budgets and storing receipts. It includes an AI assistant that uses **OpenAI function calling** to work with your real data: it can add transactions and budgets, and answer questions about your balance and budgets, from a plain-English chat.

**Stack:** React 18 · React Router · React Bootstrap · Axios · Node.js · Express · MongoDB (Mongoose) · OpenAI API · Passport (Google OAuth 2.0) · JWT · Multer · express-validator · Swagger

---

## Features

### Authentication and security

- Sign up and log in with email and password (passwords hashed with bcrypt). Sign-up is limited to `@northeastern.edu` email addresses
- Sign in with Google (OAuth 2.0 via Passport)
- JWT authentication on every protected API route
- Role-based access: `user` and `admin`
- Admins can make an account **read-only**: the user can still view data, but any create, update or delete returns `403`
- Input validation with express-validator on sign-up, login, and creating transactions and budgets
- Users can only read and change their own transactions and budgets

### Transactions

- Create, view, edit and delete income and expenses
- Categories: Food, Transport, Entertainment, Education, Shopping, Bills, Healthcare, Other (expenses); Salary, Freelance, Scholarship, Other (income)
- Filter by type, category and date range
- Attach a receipt (JPG, PNG or PDF, up to 5 MB), stored locally with Multer, and view or download it later
- Income, expense and per-category totals (`GET /api/transactions/stats`)

### Budgets

- Set category budgets for a date range (calendar month or a 30-day cycle)
- Spending is calculated live from the transactions in each budget's date range
- Progress bars show how much of each budget is used, and flag budgets that are close to or over the limit

### AI assistant

- Chat with an assistant that can call 4 tools on your own data:
  - `create_transaction`: log income or an expense
  - `create_budget`: set a budget (refuses a duplicate for the same category and period)
  - `get_financial_summary`: balance, income, expenses and recent transactions
  - `get_budget_status`: how much of each budget is used
- The server runs each tool for the logged-in user only, then sends the result back to the model for a plain-English reply
- AI insights based on your summary and budgets (`POST /api/chatbot/insights`)
- Chat history is kept in the browser (localStorage)
- Access is by approval: users request access, and admins approve, deny or revoke it

### Profile

- View and edit your profile
- Upload a profile picture

### Admin console

- View users, change roles, and delete a user together with their data
- Make an account read-only, or restore it
- Approve, deny or revoke AI assistant access
- System-wide statistics, plus all transactions and budgets (with delete)
- Export a financial report (JSON)

### API documentation

- Interactive Swagger UI at `http://localhost:5000/api-docs`

---

## Architecture

```
React SPA (finflow-react/)
  │  Axios, JWT in the Authorization header
  ▼
Express API (server.js, server/)
  ├── middleware/   auth (JWT, roles) · checkRestriction · validator · upload (Multer) · errorHandler
  ├── routes/       auth · transactions · budgets · chatbot · admin · access
  ├── controllers/  business logic, including the chatbot's tool calling
  └── models/       User · Transaction · Budget (Mongoose)
  │
  ├──► MongoDB
  ├──► OpenAI API (chat completions with tools)
  └──► Google OAuth 2.0 (Passport)
```

---

## Setup

### Prerequisites

- Node.js 18 or later
- MongoDB 6 or later (local, or MongoDB Atlas)
- An OpenAI API key (for the AI assistant)
- Google OAuth credentials (only if you want "Sign in with Google")

### 1. Clone the repository

```bash
git clone https://github.com/rutuja6814/FinFlow.git
cd FinFlow
```

### 2. Backend

```bash
npm install
```

Create a `.env` file in the project root:

```env
PORT=5000
NODE_ENV=development

# MongoDB (local or Atlas)
MONGO_URI=mongodb://localhost:27017/finflow

# Auth
JWT_SECRET=change_this_to_a_long_random_string
JWT_EXPIRE=7d
SESSION_SECRET=change_this_too

# AI assistant
OPENAI_API_KEY=sk-your_openai_api_key

# Google OAuth (optional)
GOOGLE_CLIENT_ID=your_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your_client_secret
BACKEND_URL=http://localhost:5000
```

`.env` is in `.gitignore`. Never commit it.

### 3. Frontend

```bash
cd finflow-react
npm install
```

Create `finflow-react/.env`:

```env
REACT_APP_API_URL=http://localhost:5000/api
```

### 4. Run

```bash
# Terminal 1, in the project root: start the API on http://localhost:5000
npm start        # or: npm run dev (auto-restarts with nodemon)

# Terminal 2, in finflow-react/: start the React app on http://localhost:3000
npm start
```

Open http://localhost:3000 and register an account with an `@northeastern.edu` email address (to allow other domains, change the email rule in `server/middleware/validator.js`).

### Google OAuth setup (optional)

1. In the [Google Cloud Console](https://console.cloud.google.com/), create OAuth 2.0 credentials (Web application).
2. Add `http://localhost:5000/api/auth/google/callback` as an authorized redirect URI.
3. Put the client ID and secret in the backend `.env`.

### Make yourself an admin

Register normally, then update your role in MongoDB:

```bash
mongosh finflow --eval 'db.users.updateOne({ email: "you@example.com" }, { $set: { role: "admin" } })'
```

---

## API overview

All routes are under `/api`. Full request and response details are in Swagger at `/api-docs`.

| Module | Routes |
| --- | --- |
| Auth | `POST /auth/register` · `POST /auth/login` · `GET /auth/me` · `POST /auth/logout` · `PUT /auth/profile` · `POST /auth/profile/picture` · `GET /auth/google` · `GET /auth/google/callback` |
| Transactions | `GET /transactions` · `GET /transactions/stats` · `POST /transactions` · `GET/PUT/DELETE /transactions/:id` |
| Budgets | `GET /budgets` · `POST /budgets` · `GET/PUT/DELETE /budgets/:id` |
| Chatbot | `POST /chatbot` · `POST /chatbot/insights` · `GET /chatbot/status` · `POST /chatbot/request` |
| Access requests | `POST /access/chatbot/request` · `GET /access/chatbot/status` · admin: `GET /access/chatbot/pending` · `PUT /access/chatbot/approve/:userId` · `PUT /access/chatbot/deny/:userId` · `PUT /access/chatbot/revoke/:userId` |
| Admin | `GET /admin/users` · `GET /admin/users/:id` · `PUT /admin/users/:id/role` · `PUT /admin/users/:userId/restriction` · `DELETE /admin/users/:userId/complete` · `GET /admin/stats` · `GET /admin/transactions` · `DELETE /admin/transactions/:id` · `GET /admin/budgets` · `DELETE /admin/budgets/:id` |

---

## User roles

| | User | Admin |
| --- | --- | --- |
| Own dashboard, transactions, budgets, analytics, profile | ✅ | ✅ |
| AI assistant | after approval | after approval |
| View or manage other users and their data | ❌ | ✅ |
| Restrict accounts, approve AI access, system stats | ❌ | ✅ |

A restricted (read-only) account can still view its data but cannot create, edit or delete anything.

---

## Project structure

```
├── server.js                 # Express app: CORS, sessions, Passport, routes, Swagger, MongoDB connection
├── server/
│   ├── config/               # passport.js (Google OAuth), swagger.js
│   ├── controllers/          # auth, transactions, budgets, chatbot, admin, access requests
│   ├── middleware/           # auth, checkRestriction, validator, upload, errorHandler
│   ├── models/               # User, Transaction, Budget
│   ├── routes/               # one router per module
│   └── utils/tokenUtils.js   # JWT helpers
└── finflow-react/
    └── src/
        ├── pages/            # Login, Register, AuthSuccess, Dashboard, Transactions, Budgets,
        │                     # Analytics, Chatbot, Profile, Admin
        ├── components/       # Navbar, PrivateRoute, StatCard, LoadingSpinner
        ├── context/          # AuthContext
        └── services/api.js   # Axios client with the JWT interceptor
```
