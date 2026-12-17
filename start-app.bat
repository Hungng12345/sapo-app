@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Khoi dong Sapo F^&B App
echo ==============================================
echo    DANG KHOI DONG HE THONG SAPO F^&B APP
echo ==============================================

set "PATH=C:\Program Files\nodejs;C:\Program Files\Common Files\Oracle\Java\javapath;C:\Program Files\PostgreSQL\18\bin;%PATH%"

echo [1/3] Giai phong cong 8080 va 5173 neu co tien trinh chiem dung...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :8080 ^| findstr LISTENING') do taskkill /f /pid %%a >nul 2>&1
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :5173 ^| findstr LISTENING') do taskkill /f /pid %%a >nul 2>&1

echo [2/3] Dang khoi dong Backend Spring Boot (Port 8080)...
start "Sapo Backend (Port 8080)" cmd /k "chcp 65001 >nul && java -jar backend\target\sapo-fb-app-0.0.1-SNAPSHOT.jar"

echo [3/3] Dang khoi dong Frontend Vite (Port 5173)...
start "Sapo Frontend (Port 5173)" cmd /k "chcp 65001 >nul && cd frontend && npm run dev"

echo Dang cho he thong khoi dong (6 giay)...
timeout /t 6 >nul

start http://localhost:5173

echo ==============================================
echo    HE THONG DA KHOI DONG THANH CONG!
echo    - Giao dien POS:  http://localhost:5173
echo    - API Backend:    http://localhost:8080
echo ==============================================
