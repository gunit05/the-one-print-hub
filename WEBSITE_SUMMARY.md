# The One Print Hub - Modern 3D Printing Web Application & Remote Studio

## Overview
A comprehensive modern 3D printing web platform with clean light theme aesthetics, remote printer telemetry, instant AI 3D model generation, interactive WebGL 3D preview, OpenSCAD code generation, and direct e-commerce catalog ordering.

## Key Features

### 1. **3-Tab Navigation (Models, Devices, Me)**
- **Models Tab**: Featured banners, quick category chips, popular 3D models with interactive 3D inspection and instant 1-tap print/order modals.
- **Devices Tab**: Real-time 3D printer telemetry (heater physics for nozzle & hotbed, dynamic print progress, 4-slot filament AMS management, print speed modes, pause/stop/start controls).
- **Me Tab**: User account settings, print history with timestamps and status badges, saved favorite models, live browsing history, and direct WhatsApp quote consultation.

### 2. **AI 3D Model Studio (Open-Source AI)**
- Natural language prompt to realistic 3D print render image (via Pollinations AI open-source model).
- Interactive 3D WebGL turntable mesh viewer.
- Parametric OpenSCAD code generator with live syntax highlighting and copy-to-clipboard.
- High-speed sliced G-code preview with layer analysis and print time estimation.

### 3. **Dynamic Store & Telemetry Engine (`dynamicStore.ts`)**
- LocalStorage persistence and Supabase integration.
- Live model uploads (add custom model with title, price, category, print specs).
- Real-time printer simulation with realistic thermal heating ramp.
- AMS 4-slot spool configurator (custom colors and materials: PLA, PETG, ABS, TPU).

### 4. **E-commerce & Instant Quote System**
- Model catalog with category filtering.
- Direct WhatsApp instant inquiry and order dispatch.
- Print quote calculator for custom STL files.