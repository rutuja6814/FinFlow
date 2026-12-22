# FinFlow - Student Finance Management System

## 🎯 Project Overview

**FinFlow** is a comprehensive personal finance management system designed to help users track expenses, manage budgets, analyze spending patterns, and make informed financial decisions. Built with modern web technologies, FinFlow provides an intuitive interface for both regular users and administrators, featuring AI-powered chatbot assistance and real-time financial insights.

### Features

- **AI-Powered Financial Assistant**: Integrated chatbot using OpenAI API for personalized financial advice
- **Real-time Budget Tracking**: Live updates on spending vs. budget allocation
- **Receipt Management**: Upload and store receipt images for expense verification
- **Role-Based Access Control**: Separate interfaces for users and administrators
- **Google OAuth Integration**: Seamless sign-in with Google accounts
- **Responsive Design**: Optimized for desktop, tablet, and mobile devices
- **Comprehensive Analytics**: Visual insights with charts and graphs
- **RESTful API**: Well-documented API with Swagger UI

---

## ✨ Key Features

### 🔐 Authentication & Security

- User registration with email and password (bcrypt encryption)
- Secure JWT-based authentication
- Google OAuth 2.0 integration
- Role-based access control (User/Admin)
- Session management with token refresh
- Password reset functionality

### 💸 Transaction Management

- Create, read, update, and delete transactions
- Categorize expenses (Food, Transport, Entertainment, etc.)
- Upload receipt images (local storage with Multer)
- Filter transactions by date, category, and amount
- Export transaction history to CSV
- Recurring transaction support

### 📊 Budget Management

- Set monthly/yearly budgets by category
- Real-time spending tracking
- Budget vs. actual spending comparisons
- Alert notifications for budget thresholds
- Budget recommendations based on spending patterns

### 📈 Analytics & Insights

- Visual spending breakdown (pie charts, bar graphs)
- Monthly spending trends (line charts)
- Category-wise expense analysis
- Income vs. expense comparison
- Financial health score
- Downloadable reports (PDF/CSV)

### 🤖 AI Chatbot Assistant

- Financial advice and tips
- Budget recommendations
- Spending pattern analysis
- Bill reminders
- Savings suggestions
- Natural language queries

### 👤 User Profile Management

- View and edit profile information
- Change password
- Profile picture upload
- Transaction history
- Account settings
- Activity logs

### 🛡️ Admin Dashboard

- User management (view, edit, delete users)
- System statistics and analytics
- Access request approvals
- Platform-wide insights
- User activity monitoring
- System health metrics

---

## 🏗 System Architecture

### Architecture Overview

```

External Services:
├── Google OAuth API (Authentication)
├── OpenAI/Claude/Gemini API (Chatbot)
└── Multer/Cloudinary (File Storage)
```

### MVC Architecture Pattern

```
Model (MongoDB Schemas)
  ↓
Controller (Business Logic)
  ↓
Route (API Endpoints)
  ↓
Middleware (Validation, Auth)
  ↓
Client (React UI)
```

---

## 🚀 Installation & Setup

### Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v18 or higher) - [Download](https://nodejs.org/)
- **MongoDB** (v6 or higher) - [Download](https://www.mongodb.com/try/download/community)
- **Git** - [Download](https://git-scm.com/)
- **npm** or **yarn** package manager

### Step 1: Clone the Repository

```bash
# Clone the repository
git clone https://github.com/your-username/Final_Project.git

# Navigate to project directory
cd Final_Project
```

### Step 2: Backend Setup

```bash
# Install backend dependencies
npm install

# Create .env file in root directory
touch .env

# Add environment variables (see section below)
```

### Step 3: Frontend Setup

```bash
# Navigate to frontend directory
cd finflow-react

# Install frontend dependencies
npm install

# Create .env file
touch .env

# Add environment variables to .env
```

### Step 4: Database Setup

```bash
# Start MongoDB service
# On macOS/Linux:
sudo service mongod start

# On Windows:
net start MongoDB
```

### Step 5: Run the Application

```bash
# Terminal 1 - Start Backend Server
cd Final_Project
npm start
# Server runs on http://localhost:5000

# Terminal 2 - Start Frontend
cd Final_Project/finflow-react
npm start
# React app runs on http://localhost:3000
```

### Step 6: Verify Installation

1. Open browser and navigate to `http://localhost:3000`
2. You should see the FinFlow login page
3. Register a new account
4. Explore the features!

---

## 🔐 Environment Variables

### Backend (.env in root directory)

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# Database Configuration
MONGODB_URI=mongodb://localhost:27017/finflow
# Or MongoDB Atlas:
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/finflow

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_EXPIRE=7d
JWT_REFRESH_SECRET=your_refresh_token_secret

# Google OAuth 2.0
GOOGLE_CLIENT_ID=your_google_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_CALLBACK_URL=http://localhost:5000/api/auth/google/callback

# AI Chatbot API
OPENAI_API_KEY=sk-your_openai_api_key

# File Upload
MAX_FILE_SIZE=5242880
UPLOAD_PATH=./uploads

# Frontend URL (for CORS)
CLIENT_URL=http://localhost:3000

# Email Configuration (Optional - for password reset)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
```

### Frontend (.env in finflow-react directory)

```env
# API Configuration
REACT_APP_API_URL=http://localhost:5000

# Google OAuth
REACT_APP_GOOGLE_CLIENT_ID=your_google_client_id.apps.googleusercontent.com

# Optional: Analytics
REACT_APP_GA_TRACKING_ID=UA-XXXXXXXXX-X
```

### Getting API Keys

#### Google OAuth Setup:

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create new project
3. Enable Google+ API
4. Create OAuth 2.0 credentials
5. Add authorized redirect URIs:
   - `http://localhost:5000/api/auth/google/callback`
   - `http://localhost:3000/auth/success`
6. Copy Client ID and Client Secret

#### OpenAI API Key:

1. Visit [OpenAI Platform](https://platform.openai.com/)
2. Sign up/login
3. Go to API Keys section
4. Create new secret key
5. Copy and save (won't be shown again)

---

## 📖 API Documentation

### Accessing API Documentation

Once the server is running, access Swagger UI at:

```
http://localhost:5000/api-docs
```

## 👥 User Roles & Permissions

### User Role (Standard User)

**Permissions:**

- ✅ View personal dashboard
- ✅ Create, read, update, delete own transactions
- ✅ Create, read, update, delete own budgets
- ✅ View analytics and reports
- ✅ Upload receipt images
- ✅ Use AI chatbot
- ✅ Edit own profile
- ✅ Request admin access
- ❌ View other users' data
- ❌ Access admin dashboard
- ❌ Manage system settings

**Accessible Routes:**

- `/dashboard` - User dashboard
- `/transactions` - Transaction management
- `/budgets` - Budget management
- `/analytics` - Personal analytics
- `/profile` - User profile
- `/chatbot` - AI assistant

### Admin Role

**Permissions:**

- ✅ All user permissions
- ✅ View all users
- ✅ Edit user information
- ✅ Delete users
- ✅ View system statistics
- ✅ Approve/reject access requests
- ✅ Monitor platform activity
- ✅ Access admin dashboard

**Accessible Routes:**

- `/admin` - Admin dashboard
- `/admin/users` - User management
- `/admin/stats` - System statistics
- All user routes

### Default Admin Account

For testing purposes, create an admin account:

```bash
# Method 1: Register normally, then update in MongoDB
# Connect to MongoDB
mongo finflow

# Update user role
db.users.updateOne(
  { email: "admin@finflow.com" },
  { $set: { role: "admin" } }
)
```

---

## 🔄 Complete Transaction Flows

### Flow 1: User Registration and First Login

**User Journey:**

1. Navigate to registration page (`/register`)
2. Fill in name, email, password
3. System validates input (client-side + server-side)
4. Password hashed with bcrypt
5. User created in MongoDB
6. JWT token generated
7. User redirected to dashboard
8. Dashboard loads user data

**Technical Flow:**

```
Register.jsx → api.js → authRoutes.js → validator.js →
authController.js → User.js (model) → MongoDB →
JWT generation → Response → AuthContext → Dashboard.jsx
```

**Files Involved:**

- Frontend: `Register.jsx`, `AuthContext.jsx`, `Dashboard.jsx`
- Backend: `authRoutes.js`, `authController.js`, `User.js`, `validator.js`

---

### Flow 2: Creating a Transaction with Receipt

**User Journey:**

1. User clicks "Add Transaction" on Transactions page
2. Fills form: amount, category, date, description
3. Uploads receipt image
4. Submits form
5. System validates and processes file
6. Transaction saved to database
7. Receipt stored locally/cloud
8. Transaction list updates
9. Dashboard statistics update

**Technical Flow:**

```
Transactions.jsx → api.js → transactionRoutes.js →
auth.js (middleware) → validator.js → upload.js (Multer) →
transactionController.js → Transaction.js (model) →
MongoDB → File saved → Response → UI update
```

**Files Involved:**

- Frontend: `Transactions.jsx`, `api.js`
- Backend: `transactionRoutes.js`, `transactionController.js`,
  `Transaction.js`, `upload.js`, `validator.js`, `auth.js`

---

### Flow 3: Budget Creation and Tracking

**User Journey:**

1. User navigates to Budgets page
2. Clicks "Create Budget"
3. Selects category (Food, Transport, etc.)
4. Sets monthly limit
5. Submits form
6. Budget created in database
7. System calculates current spending
8. Budget card displays with progress bar
9. Alerts shown if over budget

**Technical Flow:**

```
Budgets.jsx → api.js → budgetRoutes.js →
auth.js → validator.js → budgetController.js →
Budget.js + Transaction.js (calculate spent) →
MongoDB → Response → Budget progress calculation → UI update
```

**Files Involved:**

- Frontend: `Budgets.jsx`, `api.js`
- Backend: `budgetRoutes.js`, `budgetController.js`,
  `Budget.js`, `Transaction.js`, `validator.js`, `auth.js`

---

### Flow 4: Admin User Management

**User Journey:**

1. Admin logs in
2. Navigates to Admin Dashboard
3. Views list of all users
4. Clicks on user to view details
5. Can edit user information or delete
6. Views system statistics
7. Approves/rejects access requests

**Technical Flow:**

```
Login → Admin.jsx → api.js → adminRoutes.js →
auth.js (role check) → adminController.js →
User.js (model) → MongoDB → Response → Admin UI update
```

**Files Involved:**

- Frontend: `Admin.jsx`, `api.js`, `AuthContext.jsx`
- Backend: `adminRoutes.js`, `adminController.js`,
  `User.js`, `auth.js`

---

### Flow 5: AI Chatbot Conversation

**User Journey:**

1. User clicks on Chatbot icon/page
2. Types financial question
3. Message sent to backend
4. Backend calls OpenAI/Claude API
5. AI generates response
6. Response displayed in chat UI
7. Conversation history saved

**Technical Flow:**

```
Chatbot.jsx → api.js → chatbotRoutes.js →
auth.js → chatbotController.js →
OpenAI/Claude API call → Response →
Chat history updated → UI displays message
```

**Files Involved:**

- Frontend: `Chatbot.jsx`, `api.js`
- Backend: `chatbotRoutes.js`, `chatbotController.js`, `auth.js`

---

### Flow 6: Google OAuth Login

**User Journey:**

1. User clicks "Sign in with Google"
2. Redirected to Google login page
3. Authorizes FinFlow access
4. Google redirects back with code
5. Backend exchanges code for user info
6. User created/found in database
7. JWT token generated
8. User redirected to dashboard

**Technical Flow:**

```
Login.jsx → Google OAuth popup →
authRoutes.js (/google) → passport.js →
Google API → authRoutes.js (/google/callback) →
authController.js → User.js → MongoDB →
JWT generation → AuthSuccess.jsx → Dashboard.jsx
```

**Files Involved:**

- Frontend: `Login.jsx`, `AuthSuccess.jsx`, `Dashboard.jsx`
- Backend: `authRoutes.js`, `authController.js`,
  `passport.js`, `User.js`

---
