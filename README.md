# 🌌 Shader Art Studio & DevVault Desktop

> A high-performance WebGL & GLSL Shader Art Studio and component organizer inspired by creative coding research, **r/generative**, and **r/shadertoy**. Featuring 160 curated shaders, live code editing, instant speed & glow controls, and a lightweight native Windows desktop application powered by **Tauri v2**.

---

## 🖥️ Standalone Desktop Application (Windows Native)

Shader Art Studio is available as a native Windows desktop app built with **Tauri v2** and **WebView2**, featuring direct GPU hardware acceleration, ultra-low memory overhead, and instant startup:

* **Portable Executable**: [`Shader-Art-Studio.exe`](file:///C:/Users/richk/CascadeProjects/Shader-Art-Studio/Shader-Art-Studio.exe) (Only **5.1 MB** — no installation required!)
* **Windows Installer (.msi)**: [`Shader Art Studio_1.0.0_x64_en-US.msi`](file:///C:/Users/richk/CascadeProjects/Shader-Art-Studio/src-tauri/target/release/bundle/msi/Shader%20Art%20Studio_1.0.0_x64_en-US.msi) (2.5 MB)
* **NSIS Setup Installer**: [`Shader Art Studio_1.0.0_x64-setup.exe`](file:///C:/Users/richk/CascadeProjects/Shader-Art-Studio/src-tauri/target/release/bundle/nsis/Shader%20Art%20Studio_1.0.0_x64-setup.exe) (1.8 MB)

### 🚀 One-Click Launch
Double-click [`Start-Shader-Art-Studio.bat`](file:///C:/Users/richk/CascadeProjects/Shader-Art-Studio/Start-Shader-Art-Studio.bat) or `Shader-Art-Studio.exe` to run the desktop app directly.

### 🛠️ Rebuilding the App
To rebuild from source at any time, run [`BUILD_DESKTOP.bat`](file:///C:/Users/richk/CascadeProjects/Shader-Art-Studio/BUILD_DESKTOP.bat) or:
```powershell
npm run build
```

---

## ⚡ Key Features

* **160 Curated Shaders:** Comprehensive catalog spanning Raymarching, Fractals, Fluids, Glitch, Audio-Reactive, Noise, Math, and Ambient.
* **Universal Live WebGL Runner:** Run any GLSL fragment shader at 60 FPS with responsive viewport scaling and high-DPI rendering.
* **Integrated Live Editor:** Real-time compilation (<kbd>Ctrl</kbd>+<kbd>Enter</kbd>), syntax line reporting, and error inspection.
* **Interactive Viewport HUD:** Responsive sliders for simulation speed (`0.1x` – `3.0x`), real-time glow & bloom intensity, time reset, play/pause, and screenshot capture.
* **Dynamic Search & Filtering:** Filter shaders instantaneously by name, math formula, tag, category (<kbd>Ctrl</kbd>+<kbd>F</kbd>), and starred favorites.
* **Grid & List Views:** Seamlessly switch between thumbnail card grid (<kbd>Ctrl</kbd>+<kbd>1</kbd>) and compact list view (<kbd>Ctrl</kbd>+<kbd>2</kbd>).
* **Import & Export Library:** Back up your collection as JSON (<kbd>Ctrl</kbd>+<kbd>E</kbd>) or import external collections (<kbd>Ctrl</kbd>+<kbd>I</kbd>).
* **Drag-and-Drop Ingestion:** Drop `.frag`, `.glsl`, or `.json` files directly onto the app to auto-import and run them immediately.
* **Dual Runtime:** Runs either as a standalone native desktop app OR in any browser (`http://localhost:3000` / `index.html`).

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| <kbd>Ctrl</kbd> + <kbd>F</kbd> | Focus Search Bar |
| <kbd>Ctrl</kbd> + <kbd>1</kbd> | Grid View |
| <kbd>Ctrl</kbd> + <kbd>2</kbd> | List View |
| <kbd>Ctrl</kbd> + <kbd>N</kbd> | Create New Shader |
| <kbd>Ctrl</kbd> + <kbd>I</kbd> | Import Library / File |
| <kbd>Ctrl</kbd> + <kbd>E</kbd> | Export Library (JSON) |
| <kbd>Ctrl</kbd> + <kbd>Enter</kbd> | Compile & Run Shader (inside Editor) |
| <kbd>Esc</kbd> | Close Studio Modal / Viewport |

---

## 🌐 Running in the Browser

You can also run Shader Art Studio in any web browser:
```powershell
# Open file directly
Start-Process "C:\Users\richk\CascadeProjects\Shader-Art-Studio\index.html"

# Or serve via local server on port 3000
python -m http.server 3000
```
