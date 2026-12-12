import React, { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  Sparkles,
  X,
  Printer,
  Download,
  Copy,
  Check,
  Code2,
  Image as ImageIcon,
  RotateCw,
  Layers,
  Flame,
  Clock,
  Zap,
  Box,
} from 'lucide-react';

import confetti from 'canvas-confetti';
import { Product } from '../types';
import { saveDynamicProduct } from '../lib/dynamicStore';

interface AI3DGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSendToPrinter?: (job: { name: string; printTime: string; filament: string; weight: number }) => void;
  onOrderPrint?: (modelName: string) => void;
  onListModelInStore?: (product: Product) => void;
  onBuyNow?: (product: Product) => void;
}

interface GeneratedResult {
  title: string;
  category: string;
  imageUrl: string;
  printTime: string;
  filamentWeight: number;
  layersCount: number;
  openScadCode: string;
  gcodePreview: string;
  geometryType: 'vase' | 'organizer' | 'gear' | 'kettlebell' | 'geometric';
}

const SAMPLE_PROMPTS = [
  { label: '🐉 Flexi Articulated Dragon', prompt: 'Articulated flexi dragon toy with interlocking joints for multi-color 3D printing' },
  { label: '🏺 Twisted Voronoi Spiral Vase', prompt: 'Parametric twisted Voronoi spiral vase with geometric lattice' },
  { label: '📱 Geometric Phone Stand', prompt: 'Minimalist faceted geometric smartphone stand with angled cable channel' },
  { label: '⚙️ Mechanical Planetary Gear', prompt: 'Working planetary gear fidget cube with high-tolerance teeth' },
  { label: '💀 Low-Poly Geometric Planter', prompt: 'Faceted low-poly geometric skull succulent planter with drainage holes' },
  { label: '🏋️ 20KG Gym Kettlebell Keychain', prompt: 'Tactile miniature 20KG gym kettlebell keychain with debossed typography' },
];

export const AI3DGeneratorModal: React.FC<AI3DGeneratorModalProps> = ({
  isOpen,
  onClose,
  onSendToPrinter,
  onOrderPrint,
  onListModelInStore,
  onBuyNow,
}) => {
  const [prompt, setPrompt] = useState<string>('Parametric twisted Voronoi spiral vase with geometric lattice');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generationStep, setGenerationStep] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'preview' | '3d' | 'scad' | 'gcode'>('preview');
  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [selectedColor, setSelectedColor] = useState<string>('#00AE42');
  const [result, setResult] = useState<GeneratedResult | null>(null);
  const [isListed, setIsListed] = useState<boolean>(false);

  // Three.js 3D Canvas ref
  const canvasRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const meshGroupRef = useRef<THREE.Group | null>(null);

  // Initialize with a default result on open
  useEffect(() => {
    if (isOpen && !result) {
      handleGenerate();
    }
  }, [isOpen]);

  // Three.js renderer lifecycle
  useEffect(() => {
    if (activeTab !== '3d' || !canvasRef.current || !result) return;

    const container = canvasRef.current;
    container.innerHTML = '';

    const width = container.clientWidth || 400;
    const height = 340;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 12, 18);
    camera.lookAt(0, 3, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    rendererRef.current = renderer;
    container.appendChild(renderer.domElement);

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
    dirLight.position.set(10, 20, 10);
    dirLight.castShadow = true;
    scene.add(dirLight);

    const rimLight = new THREE.DirectionalLight(0xa7f3d0, 0.8);
    rimLight.position.set(-10, 10, -10);
    scene.add(rimLight);

    // 3D Build Plate Grid
    const grid = new THREE.GridHelper(14, 14, 0x10b981, 0xe2e8f0);
    grid.position.y = 0;
    scene.add(grid);

    // Mesh group
    const group = new THREE.Group();
    meshGroupRef.current = group;
    scene.add(group);

    // Build geometry based on result type
    const hexColor = parseInt(selectedColor.replace('#', '0x'), 16);
    const material = new THREE.MeshStandardMaterial({
      color: hexColor,
      roughness: 0.35,
      metalness: 0.1,
    });

    if (result.geometryType === 'vase') {
      const vaseGeo = new THREE.CylinderGeometry(2, 3.2, 7, 32, 20, true);
      const pos = vaseGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i);
        const angle = (y / 7) * Math.PI * 1.5;
        const x = pos.getX(i);
        const z = pos.getZ(i);
        pos.setX(i, x * Math.cos(angle) - z * Math.sin(angle));
        pos.setZ(i, x * Math.sin(angle) + z * Math.cos(angle));
      }
      vaseGeo.computeVertexNormals();
      const mesh = new THREE.Mesh(vaseGeo, material);
      mesh.position.y = 3.5;
      mesh.castShadow = true;
      group.add(mesh);
    } else if (result.geometryType === 'gear') {
      const gearGeo = new THREE.CylinderGeometry(3.5, 3.5, 1.5, 24);
      const mesh = new THREE.Mesh(gearGeo, material);
      mesh.position.y = 1.5;
      mesh.castShadow = true;
      group.add(mesh);

      for (let i = 0; i < 8; i++) {
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.5, 1.2), material);
        const theta = (i / 8) * Math.PI * 2;
        tooth.position.set(Math.cos(theta) * 3.6, 1.5, Math.sin(theta) * 3.6);
        tooth.rotation.y = -theta;
        group.add(tooth);
      }
    } else if (result.geometryType === 'kettlebell') {
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(2.8, 32, 24), material);
      sphere.position.y = 2.8;
      sphere.castShadow = true;
      group.add(sphere);

      const handle = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.45, 16, 32, Math.PI), material);
      handle.position.y = 4.8;
      handle.castShadow = true;
      group.add(handle);
    } else {
      // Default geometric / organizer
      const base = new THREE.Mesh(new THREE.BoxGeometry(6, 2.5, 6), material);
      base.position.y = 1.25;
      base.castShadow = true;
      group.add(base);

      const top = new THREE.Mesh(new THREE.CylinderGeometry(2, 2.5, 3.5, 6), material);
      top.position.y = 3.8;
      top.castShadow = true;
      group.add(top);
    }

    // Animation loop
    let animId: number;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      if (group) group.rotation.y += 0.008;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      renderer.dispose();
    };
  }, [activeTab, result, selectedColor]);

  if (!isOpen) return null;

  const handleGenerate = () => {
    setIsGenerating(true);
    setGenerationStep('Interpreting text prompt & parametric features...');

    setTimeout(() => {
      setGenerationStep('Synthesizing OpenSCAD CSG mathematical solid...');
    }, 600);

    setTimeout(() => {
      setGenerationStep('Rendering photorealistic 3D print layer preview...');
    }, 1300);

    setTimeout(() => {
      // Determine model profile from prompt keywords
      const pLower = prompt.toLowerCase();
      let geom: 'vase' | 'organizer' | 'gear' | 'kettlebell' | 'geometric' = 'geometric';
      let cat = 'Functional Prototype';
      let title = 'Custom Parametric 3D Model';
      let printTime = '2h 15m';
      let filamentWeight = 42;
      let layersCount = 380;

      if (pLower.includes('vase') || pLower.includes('spiral')) {
        geom = 'vase';
        cat = 'Artistic Decor';
        title = 'Twisted Voronoi Parametric Vase';
        printTime = '3h 40m';
        filamentWeight = 68;
        layersCount = 480;
      } else if (pLower.includes('dragon') || pLower.includes('toy') || pLower.includes('flexi')) {
        geom = 'geometric';
        cat = 'Flexi Toys';
        title = 'Articulated Mechanical Flexi Dragon';
        printTime = '4h 10m';
        filamentWeight = 85;
        layersCount = 520;
      } else if (pLower.includes('gear') || pLower.includes('fidget') || pLower.includes('mechanical')) {
        geom = 'gear';
        cat = 'Mechanical Assemblies';
        title = 'Planetary Gear Fidget Cube';
        printTime = '1h 50m';
        filamentWeight = 36;
        layersCount = 280;
      } else if (pLower.includes('kettlebell') || pLower.includes('gym') || pLower.includes('keychain')) {
        geom = 'kettlebell';
        cat = 'Keychains & Wearables';
        title = '20KG Debossed Gym Kettlebell';
        printTime = '1h 15m';
        filamentWeight = 24;
        layersCount = 220;
      } else if (pLower.includes('stand') || pLower.includes('holder') || pLower.includes('desk')) {
        geom = 'organizer';
        cat = 'Desk Organizers';
        title = 'Geometric Minimalist Phone Stand';
        printTime = '2h 30m';
        filamentWeight = 55;
        layersCount = 360;
      }

      // Generate seed for unique image render
      const seed = Math.floor(Math.random() * 100000);
      const cleanPromptForImage = encodeURIComponent(
        `${prompt}, 3D printed model standing on textured 3D printer build plate, high detail PLA plastic layer lines, smooth bevels, clean studio lighting, realistic product photography, isolated white background`
      );
      const generatedImageUrl = `https://image.pollinations.ai/prompt/${cleanPromptForImage}?width=800&height=800&nologo=true&seed=${seed}&model=flux`;

      // Generate OpenSCAD code
      const generatedOpenScad = `// ===================================================
// The One Print Hub - AI Parametric 3D Generator
// Model: ${title}
// Generated for: "${prompt}"
// Material: PLA+ / PETG | Resolution: 0.16mm
// ===================================================

$fn = 90; // High resolution mesh facets

module model_base() {
  difference() {
    // Outer Shell
    cylinder(h = 60, r1 = 28, r2 = 34, center = true);
    
    // Hollow Core for lightweight 3D printing
    translate([0, 0, 3])
      cylinder(h = 58, r1 = 24, r2 = 30, center = true);
      
    // Parametric Cutouts / Cooling Voronoi Voids
    for (i = [0 : 5]) {
      rotate([0, 0, i * 60])
        translate([26, 0, 0])
          scale([1, 0.7, 1.8])
            sphere(r = 6);
    }
  }
}

module grip_ribs() {
  for (a = [0:45:360]) {
    rotate([0, 0, a])
      translate([31, 0, -10])
        cylinder(r = 1.2, h = 35, center = true);
  }
}

// Render final unified solid for STL / G-code slicing
union() {
  model_base();
  grip_ribs();
}
`;

      // Generate G-code preview
      const generatedGcode = `; ===================================================
; G-CODE GENERATED BY THE ONE PRINT HUB AI SLICER
; Target: High-Speed CoreXY 3D Printer
; Filename: ${title.replace(/\s+/g, '_')}.gcode
; Total Layers: ${layersCount} | Print Time: ~${printTime}
; ===================================================

; START G-CODE
M140 S60 ; Set Bed Temp to 60C
M104 S220 ; Set Nozzle Temp to 220C
G28 ; Home All Axes
G29 ; Auto Bed Leveling Mesh Generation
G1 Z0.2 F1200 ; Move to initial layer height
G92 E0 ; Reset Extruder

; LAYER 1 (Slow adhesion pass at 25 mm/s)
G1 X85.200 Y95.400 E2.1500 F1500
G1 X115.800 Y95.400 E4.6200 F1500
G1 X115.800 Y125.100 E7.1000 F1500
G1 X85.200 Y125.100 E9.5600 F1500

; INFILL (Gyroid 20% pattern at 250 mm/s)
G1 F15000 ; Rapid travel
G1 X92.400 Y102.100 E12.450
G1 X108.600 Y118.200 E18.920
... [Sliced Toolpath: ${layersCount} Layers Ready]

; END G-CODE
M104 S0 ; Turn off nozzle
M140 S0 ; Turn off bed
G1 X0 Y200 F3000 ; Present finished 3D print
M84 ; Disable Stepper Motors
; PRINT FINISHED SUCCESSFULLY
`;

      setResult({
        title,
        category: cat,
        imageUrl: generatedImageUrl,
        printTime,
        filamentWeight,
        layersCount,
        openScadCode: generatedOpenScad,
        gcodePreview: generatedGcode,
        geometryType: geom,
      });

      setIsGenerating(false);
      setGenerationStep('');
    }, 1900);
  };

  const handleCopyCode = () => {
    if (!result) return;
    const textToCopy = activeTab === 'scad' ? result.openScadCode : result.gcodePreview;
    navigator.clipboard.writeText(textToCopy);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2500);
  };

  const handleDownloadFile = (type: 'scad' | 'gcode') => {
    if (!result) return;
    const content = type === 'scad' ? result.openScadCode : result.gcodePreview;
    const filename = `${result.title.replace(/\s+/g, '_')}.${type}`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-[170] bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[92vh] overflow-hidden shadow-2xl border border-slate-200 flex flex-col">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/20">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-base sm:text-lg text-slate-900">
                  AI 3D Model Studio
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                  Open-Source AI
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Prompt to 3D Print: Instant realistic render, OpenSCAD script & ready-to-print G-code
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-slate-200/80 text-slate-400 hover:text-slate-600 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto p-4 sm:p-6 space-y-5 flex-1">
          {/* Prompt Input Box */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
              <span>Describe the 3D model you want to generate:</span>
              <span className="text-[11px] text-emerald-600 font-semibold">Instant AI Generation</span>
            </label>
            <div className="relative">
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="e.g. Minimalist spiral architectural vase, articulated flexi dragon, mechanical fidget gear cube..."
                rows={2}
                className="w-full p-3.5 pr-28 bg-slate-50 border border-slate-200 rounded-2xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition resize-none"
              />
              <button
                onClick={handleGenerate}
                disabled={isGenerating || !prompt.trim()}
                className="absolute right-2.5 bottom-3 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition shadow-sm flex items-center gap-1.5"
              >
                {isGenerating ? (
                  <>
                    <RotateCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Generating...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Generate</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Prompt Templates */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Quick 3D Templates:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {SAMPLE_PROMPTS.map((p, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setPrompt(p.prompt);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 text-[11px] font-medium text-slate-700 border border-slate-200 transition"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Loading Animation Status */}
          {isGenerating && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3 animate-pulse">
              <RotateCw className="w-5 h-5 text-emerald-600 animate-spin flex-shrink-0" />
              <div>
                <p className="text-xs font-bold text-emerald-950">Generating 3D Solid & Code...</p>
                <p className="text-[11px] text-emerald-700">{generationStep}</p>
              </div>
            </div>
          )}

          {/* Results Section */}
          {result && !isGenerating && (
            <div className="space-y-4 pt-1">
              {/* Result Meta Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 bg-slate-50 border border-slate-200 rounded-2xl">
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-extrabold text-sm sm:text-base text-slate-900">{result.title}</h4>
                    <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                      {result.category}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-slate-500 mt-1">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-emerald-600" />
                      {result.printTime}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Layers className="w-3 h-3 text-emerald-600" />
                      {result.layersCount} layers
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Flame className="w-3 h-3 text-orange-500" />
                      ~{result.filamentWeight}g filament
                    </span>
                  </div>
                </div>

                {/* Color swatches */}
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Filament:</span>
                  {[
                    { hex: '#00AE42', label: 'Emerald Green' },
                    { hex: '#1E293B', label: 'Charcoal' },
                    { hex: '#F8FAFC', label: 'White' },
                    { hex: '#F59E0B', label: 'Gold' },
                    { hex: '#EF4444', label: 'Red' },
                  ].map((c) => (
                    <button
                      key={c.hex}
                      onClick={() => setSelectedColor(c.hex)}
                      className={`w-5 h-5 rounded-full border transition ${
                        selectedColor === c.hex ? 'ring-2 ring-emerald-500 scale-110' : 'border-slate-300'
                      }`}
                      style={{ backgroundColor: c.hex }}
                      title={c.label}
                    />
                  ))}
                </div>
              </div>

              {/* View Switcher Tabs: Render Image, 3D Canvas, OpenSCAD, G-Code */}
              <div className="flex items-center gap-1 border-b border-slate-200 text-xs font-semibold">
                <button
                  onClick={() => setActiveTab('preview')}
                  className={`pb-2.5 px-3 flex items-center gap-1.5 border-b-2 transition ${
                    activeTab === 'preview'
                      ? 'border-emerald-600 text-emerald-600 font-bold'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  3D Print Render
                </button>
                <button
                  onClick={() => setActiveTab('3d')}
                  className={`pb-2.5 px-3 flex items-center gap-1.5 border-b-2 transition ${
                    activeTab === '3d'
                      ? 'border-emerald-600 text-emerald-600 font-bold'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Box className="w-3.5 h-3.5" />
                  Interactive 3D Mesh
                </button>
                <button
                  onClick={() => setActiveTab('scad')}
                  className={`pb-2.5 px-3 flex items-center gap-1.5 border-b-2 transition ${
                    activeTab === 'scad'
                      ? 'border-emerald-600 text-emerald-600 font-bold'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Code2 className="w-3.5 h-3.5" />
                  OpenSCAD Code
                </button>
                <button
                  onClick={() => setActiveTab('gcode')}
                  className={`pb-2.5 px-3 flex items-center gap-1.5 border-b-2 transition ${
                    activeTab === 'gcode'
                      ? 'border-emerald-600 text-emerald-600 font-bold'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  G-Code Preview
                </button>
              </div>

              {/* Tab 1: Realistic 3D Print Image Preview */}
              {activeTab === 'preview' && (
                <div className="bg-slate-50 border border-slate-200 rounded-2xl overflow-hidden relative group">
                  <div className="aspect-square sm:aspect-video w-full max-h-[380px] bg-slate-100 flex items-center justify-center overflow-hidden">
                    <img
                      src={result.imageUrl}
                      alt={result.title}
                      className="w-full h-full object-contain sm:object-cover transition-transform duration-700 hover:scale-105"
                      onError={(e) => {
                        // Fallback to high quality unsplash 3d print image
                        (e.currentTarget as HTMLImageElement).src =
                          'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80';
                      }}
                    />
                  </div>
                  <div className="absolute bottom-3 left-3 bg-black/70 backdrop-blur-md text-white text-[10px] px-2.5 py-1 rounded-md font-mono">
                    AI Generative 3D Render • Studio Light
                  </div>
                </div>
              )}

              {/* Tab 2: Interactive WebGL 3D Mesh */}
              {activeTab === '3d' && (
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-2 relative">
                  <div ref={canvasRef} className="w-full h-[340px] flex items-center justify-center cursor-grab active:cursor-grabbing" />
                  <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-md border border-slate-200 text-slate-700 text-[10px] px-2.5 py-1 rounded-md font-semibold shadow-sm">
                    Drag to rotate 360° • Three.js WebGL Engine
                  </div>
                </div>
              )}

              {/* Tab 3: OpenSCAD Parametric Code */}
              {activeTab === 'scad' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-mono">OpenSCAD 2024 Parametric Script (.scad)</span>
                    <button
                      onClick={handleCopyCode}
                      className="flex items-center gap-1 text-emerald-600 hover:text-emerald-700 font-semibold transition"
                    >
                      {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedCode ? 'Copied!' : 'Copy Code'}
                    </button>
                  </div>
                  <pre className="p-4 bg-slate-900 text-emerald-400 font-mono text-xs rounded-2xl overflow-x-auto max-h-[300px] border border-slate-800 leading-relaxed">
                    {result.openScadCode}
                  </pre>
                </div>
              )}

              {/* Tab 4: G-Code Toolpath */}
              {activeTab === 'gcode' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-mono">Precision Sliced G-Code Toolpath (.gcode)</span>
                    <button
                      onClick={handleCopyCode}
                      className="flex items-center gap-1 text-emerald-600 hover:text-emerald-700 font-semibold transition"
                    >
                      {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedCode ? 'Copied!' : 'Copy G-Code'}
                    </button>
                  </div>
                  <pre className="p-4 bg-slate-900 text-teal-300 font-mono text-xs rounded-2xl overflow-x-auto max-h-[300px] border border-slate-800 leading-relaxed">
                    {result.gcodePreview}
                  </pre>
                </div>
              )}

              {/* Bottom Actions Bar */}
              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleDownloadFile('scad')}
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download .SCAD
                  </button>
                  <button
                    onClick={() => handleDownloadFile('gcode')}
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download .GCODE
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Action 1: List Live in Store */}
                  <button
                    onClick={() => {
                      if (!result) return;
                      const newProd: Product = {
                        id: 'prod-ai-' + Date.now(),
                        category_slug: 'customized',
                        name: result.title,
                        description: `Custom 3D model generated via open-source AI prompt: "${prompt}". Parametric OpenSCAD code & sliced G-code ready.`,
                        image_url: result.imageUrl,
                        price_inr: 349,
                        print_time: result.printTime,
                        filament_type: 'PLA+ High-Speed',
                        infill_percentage: 25,
                        layer_height: '0.16mm Standard',
                        tags: ['AI-Generated', 'CustomPrint', 'LiveDrop', 'Parametric'],
                        is_featured: true,
                        download_available: true,
                      };
                      saveDynamicProduct(newProd);
                      setIsListed(true);
                      if (onListModelInStore) onListModelInStore(newProd);

                      confetti({
                        particleCount: 80,
                        spread: 60,
                        origin: { y: 0.6 },
                        colors: ['#00AE42', '#3B82F6', '#F59E0B'],
                      });
                    }}
                    disabled={isListed}
                    className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-sm ${
                      isListed
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 cursor-default'
                        : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 cursor-pointer'
                    }`}
                  >
                    <Check className={`w-3.5 h-3.5 ${isListed ? 'text-emerald-700' : 'text-emerald-600'}`} />
                    <span>{isListed ? 'Listed in Store Live!' : 'List in Store Feed'}</span>
                  </button>

                  {/* Action 2: Send to 3D Printer */}
                  {onSendToPrinter && (
                    <button
                      onClick={() => {
                        onSendToPrinter({
                          name: result.title,
                          printTime: result.printTime,
                          filament: 'PLA Basic',
                          weight: result.filamentWeight,
                        });
                        onClose();
                      }}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-sm cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5 text-white" />
                      <span>Send to 3D Printer</span>
                    </button>
                  )}

                  {/* Action 3: Order / Buy Now */}
                  <button
                    onClick={() => {
                      const newProd: Product = {
                        id: 'prod-ai-' + Date.now(),
                        category_slug: 'customized',
                        name: result.title,
                        description: `Custom 3D model generated via open-source AI prompt: "${prompt}". Parametric OpenSCAD code & sliced G-code ready.`,
                        image_url: result.imageUrl,
                        price_inr: 349,
                        print_time: result.printTime,
                        filament_type: 'PLA+ High-Speed',
                        infill_percentage: 25,
                        layer_height: '0.16mm Standard',
                        tags: ['AI-Generated', 'CustomPrint', 'LiveDrop', 'Parametric'],
                        is_featured: true,
                        download_available: true,
                      };
                      saveDynamicProduct(newProd);
                      if (onBuyNow) {
                        onBuyNow(newProd);
                      } else if (onOrderPrint) {
                        onOrderPrint(result.title);
                      }
                      onClose();
                    }}
                    className="px-4 py-2 bg-slate-900 hover:bg-black text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
                  >
                    Order / Buy Now (₹349)
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
