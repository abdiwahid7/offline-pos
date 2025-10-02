# Modern POS System

## How to Build a Windows Desktop App (EXE)

1. Run `npm install` if you haven't already.
2. Build the frontend: `npm run build`
3. Package the Electron app: `npm run dist`
4. The Windows installer (EXE) will be in the `dist-electron/` folder. Double-click the installer to install the app and create a desktop shortcut.

After installation, you can double-click the desktop icon to launch the POS system like any other app.

# Modern POS System

A comprehensive offline Point of Sale and Inventory Management System built with Electron, React, Node.js, and SQLite.

## Features

- **Complete POS System**: Full point-of-sale functionality with barcode scanning support
- **Inventory Management**: Track products, categories, stock levels, and movements
- **Customer Management**: Manage customer information, loyalty programs, and purchase history
- **Supplier Management**: Handle supplier relationships and purchase orders
- **Real-time Dashboard**: Live analytics with charts and KPIs
- **Comprehensive Reports**: Sales, inventory, customer, and financial reporting
- **Offline Operation**: Fully functional without internet connection
- **Cross-platform**: Works on Windows, macOS, and Linux
- **Native Desktop App**: Built with Electron for native performance

## Quick Start

### Development

1. Install dependencies:

```bash
npm install
```

2. Start development server:

```bash
npm run electron-dev
```

### Production Build

1. Build the application:

```bash
npm run dist
```

2. The built application will be in the `dist-electron` directory.

## System Requirements

- Node.js 18+
- npm 8+
- Operating System: Windows 10+, macOS 10.14+, or Linux (Ubuntu 18.04+)

## Database

The system uses SQLite for data storage. The database file is automatically created at:

- `data/pos.db`

## Default Login Credentials

- **Admin**: `admin` / `admin123`
- **Cashier**: `cashier` / `cash123`

## Architecture

- **Frontend**: React 18 with TypeScript
- **Backend**: Electron main process with Node.js
- **Database**: SQLite with better-sqlite3
- **UI Framework**: Tailwind CSS
- **Charts**: Recharts
- **Icons**: Lucide React

## Key Technologies

- Electron - Desktop app framework
- React - Frontend framework
- TypeScript - Type safety
- SQLite - Local database
- Tailwind CSS - Styling
- Node.js - Backend runtime

## License

Proprietary - All rights reserved

## Support

For support and documentation, contact the development team.
