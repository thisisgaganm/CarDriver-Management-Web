# Cab Driver Account Manager Pro

A production-ready web application for managing cab driver account activities, daily entries, monthly settlements, reports, and exports.

## Features
- Authentication and authorization with JWT
- Dashboard with animated summary cards and recent activity
- Account holder CRUD, search, sort, and pagination
- Daily entry management with income, expenses, work details, and vehicle metrics
- Monthly settlement reports and exports
- Charts for daily, weekly, monthly, and yearly insights
- CSV and JSON backup/restore support
- Responsive premium UI

## Tech Stack
- Frontend: HTML, CSS, JavaScript, Chart.js, AOS, Font Awesome, Google Fonts
- Backend: Node.js, Express.js, Mongoose, JWT, bcrypt

## Getting Started

### Prerequisites
- Node.js 18+ and npm
- MongoDB Community Edition or MongoDB installed locally
- Git (optional, if cloning from a repository)

### Setup for macOS
1. Open Terminal.
2. Install dependencies:
   `npm install`
3. Copy environment variables:
   `cp .env.example .env`
4. Edit `.env` and set your MongoDB connection string and JWT secret.
5. Start MongoDB locally:
   - If installed with Homebrew:
     `brew services start mongodb-community`
   - Or run MongoDB manually if using a custom install.
6. Run the app in development mode:
   `npm run dev`

### Setup for Windows
1. Open Command Prompt or PowerShell.
2. Install dependencies:
   `npm install`
3. Copy environment variables:
   `copy .env.example .env`
4. Edit `.env` and set your MongoDB connection string and JWT secret.
5. Start MongoDB locally:
   - If installed from the MongoDB installer, start the MongoDB service from Services or run:
     `net start MongoDB`
   - Or use the MongoDB Compass / MongoDB Shell to start the server if configured.
6. Run the app in development mode:
   `npm run dev`

### Production / Start
- Run:
  `npm start`

### Accessing the app
- Open a browser and go to:
  `http://localhost:3000`
- If you want to open the main page directly, you can also use:
  `http://localhost:3000/index.html`
- If the app is running and you click `index.html` in the browser address bar or file explorer, it should load the site.
