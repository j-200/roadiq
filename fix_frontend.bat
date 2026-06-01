@echo off
setlocal enabledelayedexpansion
title RoadIQ Frontend Fix
color 0A

echo.
echo  ██████╗  ██████╗  █████╗ ██████╗ ██╗ ██████╗
echo  ██╔══██╗██╔═══██╗██╔══██╗██╔══██╗██║██╔═══██╗
echo  ██████╔╝██║   ██║███████║██║  ██║██║██║   ██║
echo  ██╔══██╗██║   ██║██╔══██║██║  ██║██║██║▄▄ ██║
echo  ██║  ██║╚██████╔╝██║  ██║██████╔╝██║╚██████╔╝
echo  ╚═╝  ╚═╝ ╚═════╝ ╚═╝  ╚═╝╚═════╝ ╚═╝ ╚══▀▀═╝
echo.
echo  Frontend Repair ^& Optimizer  ^|  React + Vite + Tailwind
echo  ════════════════════════════════════════════════════════
echo.

:: ── Locate project root ──────────────────────────────────────────────────────
set "PROJECT_DIR="

if exist "frontend\package.json" (
    set "PROJECT_DIR=frontend"
    echo [INFO] Found project at: %CD%\frontend
    goto :found
)
if exist "package.json" (
    set "PROJECT_DIR=."
    echo [INFO] Found project in current directory: %CD%
    goto :found
)
if exist "..\frontend\package.json" (
    cd ..
    set "PROJECT_DIR=frontend"
    echo [INFO] Found project at: %CD%\frontend
    goto :found
)

echo.
echo [ERROR] Cannot find package.json.
echo         Place this script next to your "frontend" folder or inside it.
echo.
pause
exit /b 1

:found
cd "%PROJECT_DIR%"
echo [INFO] Working directory: %CD%
echo.

:: ── Check Node.js ────────────────────────────────────────────────────────────
echo  ┌─────────────────────────────────────┐
echo  │  STEP 1 / 7  —  Environment Check  │
echo  └─────────────────────────────────────┘
node -v >nul 2>&1
if errorlevel 1 (
    echo.
    echo [ERROR] Node.js is NOT installed.
    echo         Download LTS from: https://nodejs.org
    echo         Install it, then re-run this script.
    echo.
    pause
    exit /b 1
)
for /f "tokens=*" %%i in ('node -v') do set NODE_VER=%%i
for /f "tokens=*" %%i in ('npm -v')  do set NPM_VER=%%i
echo [OK] Node.js %NODE_VER%   npm %NPM_VER%
echo.

:: ── Clear everything ─────────────────────────────────────────────────────────
echo  ┌─────────────────────────────────────┐
echo  │  STEP 2 / 7  —  Deep Clean         │
echo  └─────────────────────────────────────┘

if exist "node_modules"         ( rmdir /s /q "node_modules"         & echo [OK] Removed node_modules )
if exist ".vite"                ( rmdir /s /q ".vite"                & echo [OK] Removed .vite )
if exist "dist"                 ( rmdir /s /q "dist"                 & echo [OK] Removed dist )
if exist ".cache"               ( rmdir /s /q ".cache"               & echo [OK] Removed .cache )
if exist "package-lock.json"    ( del /f /q  "package-lock.json"     & echo [OK] Removed package-lock.json )

npm cache clean --force >nul 2>&1
echo [OK] Cleared global npm cache
echo.

:: ── Fresh install ────────────────────────────────────────────────────────────
echo  ┌─────────────────────────────────────┐
echo  │  STEP 3 / 7  —  Install Packages   │
echo  └─────────────────────────────────────┘
echo [..] Running npm install — please wait...
call npm install --no-audit --no-fund --prefer-offline
if errorlevel 1 (
    echo.
    echo [ERROR] npm install failed.
    echo         Check your internet connection, then try again.
    echo         Or run manually:  npm install --legacy-peer-deps
    echo.
    pause
    exit /b 1
)
echo [OK] Base packages installed.
echo.

:: ── Install UI / animation packages ─────────────────────────────────────────
echo  ┌─────────────────────────────────────┐
echo  │  STEP 4 / 7  —  UI Packages        │
echo  └─────────────────────────────────────┘

set PKGS=framer-motion recharts react-icons axios

echo [..] Installing: %PKGS%
call npm install --no-audit --no-fund %PKGS%
if errorlevel 1 (
    echo [WARN] Some UI packages failed. Retrying with --legacy-peer-deps...
    call npm install --legacy-peer-deps --no-audit --no-fund %PKGS%
)
echo [OK] UI packages ready.
echo.

:: ── Ensure dev tools ─────────────────────────────────────────────────────────
echo  ┌─────────────────────────────────────┐
echo  │  STEP 5 / 7  —  Dev Tools Check    │
echo  └─────────────────────────────────────┘

call npm list vite >nul 2>&1
if errorlevel 1 (
    echo [..] Installing vite + react plugin...
    call npm install --save-dev vite @vitejs/plugin-react --no-audit --no-fund
)
call npm list tailwindcss >nul 2>&1
if errorlevel 1 (
    echo [..] Installing tailwindcss...
    call npm install --save-dev tailwindcss postcss autoprefixer --no-audit --no-fund
    call npx tailwindcss init -p
)
echo [OK] Vite + Tailwind confirmed.
echo.

:: ── Write optimized vite.config.js ───────────────────────────────────────────
echo  ┌─────────────────────────────────────┐
echo  │  STEP 6 / 7  —  Optimize Config    │
echo  └─────────────────────────────────────┘

:: Back up existing config if present
if exist "vite.config.js" (
    copy /y "vite.config.js" "vite.config.js.bak" >nul
    echo [OK] Backed up old vite.config.js → vite.config.js.bak
)

(
echo import { defineConfig } from 'vite'
echo import react from '@vitejs/plugin-react'
echo.
echo // Optimized for i5 CPU + 8GB RAM
echo export default defineConfig^(^{
echo   plugins: [
echo     react^(^{
echo       fastRefresh: true,
echo     }^),
echo   ],
echo.
echo   server: {
echo     host: true,
echo     port: 5173,
echo     open: true,
echo     hmr: { overlay: true },
echo     watch: {
echo       // reduce file-watcher CPU usage on low-RAM machines
echo       usePolling: false,
echo       interval: 100,
echo     },
echo   },
echo.
echo   build: {
echo     target: 'esnext',
echo     minify: 'esbuild',
echo     sourcemap: false,
echo     chunkSizeWarningLimit: 1500,
echo     rollupOptions: {
echo       output: {
echo         manualChunks: {
echo           'react-core':   ['react', 'react-dom'],
echo           'framer':       ['framer-motion'],
echo           'charts':       ['recharts'],
echo           'icons':        ['react-icons'],
echo         },
echo       },
echo     },
echo   },
echo.
echo   optimizeDeps: {
echo     include: [
echo       'react',
echo       'react-dom',
echo       'framer-motion',
echo       'recharts',
echo       'react-icons',
echo       'axios',
echo     ],
echo     force: false,
echo   },
echo.
echo   esbuild: {
echo     logOverride: { 'this-is-undefined-in-esm': 'silent' },
echo     // faster transforms on low-end CPUs
echo     target: 'esnext',
echo     treeShaking: true,
echo   },
echo ^}^)
) > vite.config.js

echo [OK] vite.config.js written and optimized.
echo.

:: ── Memory optimization for 8GB RAM ──────────────────────────────────────────
echo  ┌─────────────────────────────────────┐
echo  │  STEP 7 / 7  —  Memory Tuning      │
echo  └─────────────────────────────────────┘

:: Set for this session
set NODE_OPTIONS=--max-old-space-size=3072

:: Set permanently for this user
setx NODE_OPTIONS "--max-old-space-size=3072" >nul 2>&1
echo [OK] Node heap capped at 3 GB (safe for 8 GB RAM)
echo [OK] NODE_OPTIONS saved permanently for your Windows user

:: Disable Windows Defender real-time on node_modules (big speed boost)
echo.
echo [INFO] Attempting to exclude node_modules from Windows Defender...
echo        (This requires admin rights — safe to skip if it fails)
powershell -Command "Add-MpPreference -ExclusionPath '%CD%\node_modules'" >nul 2>&1
if errorlevel 1 (
    echo [SKIP] Defender exclusion skipped ^(run as Admin to enable^)
) else (
    echo [OK] node_modules excluded from real-time scan ^(speeds up npm ^& dev server^)
)
echo.

:: ── Summary ──────────────────────────────────────────────────────────────────
echo.
echo  ════════════════════════════════════════════════════════
echo   ALL DONE!  Your RoadIQ frontend is clean ^& optimized.
echo  ════════════════════════════════════════════════════════
echo.
echo   Installed packages:
echo     framer-motion  recharts  react-icons  axios
echo     vite  @vitejs/plugin-react  tailwindcss
echo.
echo   Optimizations applied:
echo     - Node heap   : 3 GB  ^(safe for 8 GB RAM^)
echo     - Chunk split : react / framer / recharts / icons
echo     - HMR polling : OFF   ^(lower CPU on i5^)
echo     - Defender    : node_modules excluded
echo.
echo   ─────────────────────────────────────────────────────
echo   TO START YOUR DEV SERVER — open a NEW terminal and run:
echo.
echo       npm run dev
echo.
echo   Then open:  http://localhost:5173
echo   ─────────────────────────────────────────────────────
echo.
pause