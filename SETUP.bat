@echo off
echo ========================================
echo SV&SMS Setup Script
echo ========================================
echo.

echo Step 1: Creating backend .env file...
if not exist "backend\.env" (
    echo PORT=5000 > backend\.env
    echo MONGODB_URI=mongodb://127.0.0.1:27017/svsms >> backend\.env
    echo JWT_SECRET=your-super-secret-jwt-key-change-this-in-production >> backend\.env
    echo NODE_ENV=development >> backend\.env
    echo Backend .env file created!
) else (
    echo Backend .env file already exists.
)
echo.

echo Step 2: Installing backend dependencies...
cd backend
if not exist "node_modules" (
    call npm install
) else (
    echo Backend dependencies already installed.
)
cd ..
echo.

echo Step 3: Installing frontend dependencies...
cd frontend
if not exist "node_modules" (
    call npm install
) else (
    echo Frontend dependencies already installed.
)
cd ..
echo.

echo ========================================
echo Setup Complete!
echo ========================================
echo.
echo Next steps:
echo 1. Make sure MongoDB is running
echo 2. Start backend: cd backend ^&^& npm run dev
echo 3. Start frontend: cd frontend ^&^& npm run dev
echo 4. Open browser: http://localhost:5173
echo.
pause

