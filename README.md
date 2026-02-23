# Flux | High-Performance Expense Tracker

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](http://makeapullrequest.com)

Flux is a production-grade, offline-first personal finance dashboard designed for speed, privacy, and clarity. Built with vanilla web technologies, it provides a sleek, matte-black interface that works anywhere.

![Dashboard Preview](https://cdn.pixabay.com/photo/2017/09/07/08/54/money-2724241_1280.png)

## 🚀 Key Features

- **🔒 Private & Secure**: Local authentication with data isolation. Your financial data never leaves your device.
- **📱 PWA Ready**: Installable on iOS and Android. Works perfectly offline.
- **⚡ High Performance**: Native Canvas rendering for charts and optimized vanilla JS logic.
- **🎨 Personalized**: Customizable app name, currency, and multi-user support.
- **🛠 Data Portability**: Full JSON import/export and CSV data extraction.

## 🏗 Architecture

Flux follows a modular, global-state pattern to ensure compatibility with the `file:///` protocol (no ES modules required).

- **`utils.js`**: Core helper functions (formatting, sanitization, IDs).
- **`storage.js`**: Versioned `localStorage` wrapper for persistence and migration.
- **`auth.js`**: Session management and local credential verification.
- **`app.js`**: Main application controller and UI renderer.
- **`sw.js`**: Service worker for asset caching and PWA functionality.

## 🛠 Tech Stack

- **Structure**: Semantic HTML5
- **Style**: Custom Vanilla CSS (Design Tokens, Responsive Grid)
- **Logic**: Vanilla ES6+ JavaScript
- **Persistence**: Web Storage API (`localStorage`, `sessionStorage`)
- **Charts**: HTML5 Canvas API
- **PWA**: Web App Manifest & Service Workers

## ⚙️ Installation & Development

No build step or server is required.

1.  Clone the repository:
    ```bash
    git clone https://github.com/yourusername/flux.git
    ```
2.  Open `index.html` in your favorite browser.

### Recommended Tooling
For the best experience (including Service Worker support), use a local development server like **Live Server** (VS Code extension) or `npx serve`.

## 🚢 Deployment

Flux is a static site and can be hosted for free on:
- **Render** (Static Site)
- **GitHub Pages**
- **Vercel**
- **Netlify**

Simply push your code to GitHub and connect your repository to any of these platforms.

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🤝 Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) for details on our code of conduct and the process for submitting pull requests.
