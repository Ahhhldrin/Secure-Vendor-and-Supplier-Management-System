# Secure Vendor & Supplier Management System (SV&SMS)

A simple, local-only MERN stack web application for managing vendors and suppliers.

##  Tech Stack

- **MongoDB** (local)
- **Express.js** (Node backend)
- **React.js** (Vite)
- **Node.js**
- **Tailwind CSS** (UI framework)

##  Prerequisites

Before you begin, ensure you have the following installed:

- Node.js (v16 or higher)
- MongoDB (running locally on `mongodb://127.0.0.1:27017`)
- npm or yarn

## 🛠️ Setup Instructions

### 1. Start MongoDB

Make sure MongoDB is running locally on your machine:

```bash
# On Windows (if MongoDB is installed as a service, it should start automatically)
# Or start manually:
mongod --dbpath "C:\path\to\your\data\db"
```

### 2. Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file in the `backend` directory:
```bash
# Copy the example file
cp .env.example .env
```

Or create `.env` manually with:
```
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/svsms
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
NODE_ENV=development
```

4. Start the backend server:
```bash
npm run dev
```

The backend will run on `http://localhost:5000`

**Note:** The server will automatically create default users on first run:
- **Admin:** `admin@svsms.com` / `admin123`
- **Staff:** `staff@svsms.com` / `staff123`

### 3. Frontend Setup

1. Open a new terminal and navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start the frontend development server:
```bash
npm run dev
```

The frontend will run on `http://localhost:5173`

##  Usage

1. Open your browser and navigate to `http://localhost:5173`
2. Login with one of the default credentials:
   - **Admin:** `admin@svsms.com` / `admin123` (Full CRUD access)
   - **Staff:** `staff@svsms.com` / `staff123` (Read + Create only)

##  User Roles

- **Admin:**
  - Full CRUD operations (Create, Read, Update, Delete)
  - Can upload and delete documents
  - Can edit and delete vendors

- **Staff:**
  - Read access (view vendors)
  - Create access (add new vendors)
  - Cannot edit or delete vendors
  - Cannot upload documents


This project is for educational purposes only.

##  Development Notes

- This is a **local-only** application
- No cloud services or deployment configuration
- File uploads are stored in `backend/uploads/`
- JWT tokens are stored in `localStorage`
- MongoDB database: `svsms`



