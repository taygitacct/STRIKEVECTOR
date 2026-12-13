# STRIKEVECTOR

Author: Gemini

A modern, high-FPS 2D vector-art stick fighter built for the web.

Inspired by classic early-2000s Flash stick-fighting games such as **Xiao Xiao**, **Stick Arena**, and **Electricman**, STRIKEVECTOR combines fast-paced combat with modern GPU-accelerated rendering, crisp procedural physics, and online leaderboards.

## Run Locally

### Prerequisites

- [Node.js](https://nodejs.org/)

### Installation & Launch

1. Install dependencies:

   ```bash
   npm install
   ```

2. Build the Windows package:

   ```bash
   npm run package:win
   ```

   This creates `start-server.bat` in the release package.

3. Navigate to the release directory:

   ```powershell
   cd .\release\strikevector-win\
   ```

4. Start the local server:

   ```powershell
   .\start-server.bat
   ```

5. Open your browser and visit:

   <http://localhost:3000>
