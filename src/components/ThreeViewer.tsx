import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RotateCw, Box, Layers, Palette } from 'lucide-react';

interface ThreeViewerProps {
  initialModel?: string;
}

export const ThreeViewer: React.FC<ThreeViewerProps> = ({ initialModel = 'dumbbell' }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [modelType, setModelType] = useState<'dumbbell' | 'kettlebell' | 'organizer' | 'vase' | 'gear'>((initialModel as any) || 'dumbbell');
  const [filamentColor, setFilamentColor] = useState<string>('#25292b');
  const [isWireframe, setIsWireframe] = useState<boolean>(false);
  const [isAutoRotating, setIsAutoRotating] = useState<boolean>(true);
  const [layerScan, setLayerScan] = useState<number>(100);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const meshGroupRef = useRef<THREE.Group | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // 1. Scene setup
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // 2. Camera setup
    const width = container.clientWidth;
    const height = container.clientHeight || 400;
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 14, 22);
    camera.lookAt(0, 4, 0);

    // 3. Renderer setup (safe WebGL guard for mobile browsers)
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      container.innerHTML =
        '<div style="height:100%;display:flex;align-items:center;justify-content:center;color:#64748b;font-size:12px;">3D Preview ready on WebGL devices</div>';
      return;
    }
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // 4. Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.4);
    keyLight.position.set(12, 20, 15);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xc1e9e2, 0.8);
    rimLight.position.set(-15, 10, -15);
    scene.add(rimLight);

    // 5. Precision Textured Build Plate (16x16 units)
    const plateGroup = new THREE.Group();

    // Bed base
    const bedGeo = new THREE.BoxGeometry(16, 0.4, 16);
    const bedMat = new THREE.MeshStandardMaterial({
      color: 0x121215,
      roughness: 0.8,
      metalness: 0.2,
    });
    const bedMesh = new THREE.Mesh(bedGeo, bedMat);
    bedMesh.position.y = -0.2;
    bedMesh.receiveShadow = true;
    plateGroup.add(bedMesh);

    // Bed Grid lines
    const grid = new THREE.GridHelper(16, 16, 0x168c80, 0x344346);
    grid.position.y = 0.01;
    plateGroup.add(grid);

    // Calibration Crosshair
    const originGeo = new THREE.RingGeometry(0.3, 0.35, 32);
    const originMat = new THREE.MeshBasicMaterial({ color: 0x61cbb9, side: THREE.DoubleSide });
    const originRing = new THREE.Mesh(originGeo, originMat);
    originRing.rotation.x = Math.PI / 2;
    originRing.position.set(-7, 0.02, 7);
    plateGroup.add(originRing);

    scene.add(plateGroup);

    // 6. Object Model Group
    const meshGroup = new THREE.Group();
    meshGroupRef.current = meshGroup;
    scene.add(meshGroup);

    // 7. Mouse/Touch Turntable interaction
    let isDragging = false;
    let previousMousePosition = { x: 0, y: 0 };

    const onMouseDown = (e: MouseEvent) => {
      isDragging = true;
      previousMousePosition = { x: e.clientX, y: e.clientY };
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging || !meshGroupRef.current) return;
      const deltaX = e.clientX - previousMousePosition.x;
      const deltaY = e.clientY - previousMousePosition.y;

      meshGroupRef.current.rotation.y += deltaX * 0.01;
      camera.position.y = Math.max(4, Math.min(25, camera.position.y - deltaY * 0.05));
      camera.lookAt(0, 4, 0);

      previousMousePosition = { x: e.clientX, y: e.clientY };
    };

    const onMouseUp = () => {
      isDragging = false;
    };

    const domElement = renderer.domElement;
    domElement.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);

    // Mobile Touch
    let touchStartX = 0;
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        touchStartX = e.touches[0].clientX;
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 1 && meshGroupRef.current) {
        const delta = e.touches[0].clientX - touchStartX;
        meshGroupRef.current.rotation.y += delta * 0.01;
        touchStartX = e.touches[0].clientX;
      }
    };
    domElement.addEventListener('touchstart', onTouchStart, { passive: true });
    domElement.addEventListener('touchmove', onTouchMove, { passive: true });

    // 8. Animation Loop
    let animationFrameId: number;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      if (isAutoRotating && meshGroupRef.current && !isDragging) {
        meshGroupRef.current.rotation.y += 0.007;
      }

      renderer.render(scene, camera);
    };
    animate();

    // 9. Resize Handler
    const handleResize = () => {
      if (!container || !rendererRef.current) return;
      const newWidth = container.clientWidth;
      const newHeight = container.clientHeight || 400;
      camera.aspect = newWidth / newHeight;
      camera.updateProjectionMatrix();
      rendererRef.current.setSize(newWidth, newHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      domElement.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      domElement.removeEventListener('touchstart', onTouchStart);
      domElement.removeEventListener('touchmove', onTouchMove);
      renderer.dispose();
    };
  }, []);

  // Update Geometry
  useEffect(() => {
    if (!meshGroupRef.current) return;
    const group = meshGroupRef.current;

    while (group.children.length > 0) {
      const child = group.children[0] as THREE.Mesh;
      if (child.geometry) child.geometry.dispose();
      group.remove(child);
    }

    const material = new THREE.MeshStandardMaterial({
      color: new THREE.Color(filamentColor),
      wireframe: isWireframe,
      roughness: 0.35,
      metalness: 0.15,
    });

    if (modelType === 'dumbbell') {
      // Hex Gym Dumbbell with knurled bar and dual hexagonal weight heads
      const leftHead = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 1.8, 6), material);
      leftHead.rotation.z = Math.PI / 2;
      leftHead.position.set(-2.8, 2.8, 0);
      leftHead.castShadow = true;
      group.add(leftHead);

      const leftCollar = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.4, 16), material);
      leftCollar.rotation.z = Math.PI / 2;
      leftCollar.position.set(-1.7, 2.8, 0);
      group.add(leftCollar);

      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 3.4, 24), material);
      bar.rotation.z = Math.PI / 2;
      bar.position.set(0, 2.8, 0);
      bar.castShadow = true;
      group.add(bar);

      const rightCollar = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.4, 16), material);
      rightCollar.rotation.z = Math.PI / 2;
      rightCollar.position.set(1.7, 2.8, 0);
      group.add(rightCollar);

      const rightHead = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 1.8, 6), material);
      rightHead.rotation.z = Math.PI / 2;
      rightHead.position.set(2.8, 2.8, 0);
      rightHead.castShadow = true;
      group.add(rightHead);
    } else if (modelType === 'organizer') {
      // 2-tier fluted organizer (matching photo)
      const lower = new THREE.Mesh(new THREE.BoxGeometry(7, 3, 7), material);
      lower.position.set(0, 1.5, 0);
      lower.castShadow = true;
      group.add(lower);

      const upper = new THREE.Mesh(new THREE.BoxGeometry(6.5, 3.5, 5), material);
      upper.position.set(0, 4.75, -1);
      upper.castShadow = true;
      group.add(upper);

      for (let i = -3.2; i <= 3.2; i += 0.4) {
        const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3, 8), material);
        ridge.position.set(i, 1.5, 3.55);
        group.add(ridge);
      }
    } else if (modelType === 'kettlebell') {
      const body = new THREE.Mesh(new THREE.SphereGeometry(3.2, 32, 24), material);
      body.position.set(0, 3.2, 0);
      body.scale.set(1, 0.9, 1);
      body.castShadow = true;
      group.add(body);

      const handle = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.5, 16, 32, Math.PI), material);
      handle.position.set(0, 5.4, 0);
      handle.castShadow = true;
      group.add(handle);

      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.3, 32), material);
      base.position.set(0, 0.15, 0);
      group.add(base);
    } else if (modelType === 'vase') {
      const vaseGeo = new THREE.CylinderGeometry(2.2, 3.5, 8, 32, 24, true);
      const pos = vaseGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i);
        const angle = (y / 8) * Math.PI * 1.5;
        const x = pos.getX(i);
        const z = pos.getZ(i);
        pos.setX(i, x * Math.cos(angle) - z * Math.sin(angle));
        pos.setZ(i, x * Math.sin(angle) + z * Math.cos(angle));
      }
      vaseGeo.computeVertexNormals();
      const vase = new THREE.Mesh(vaseGeo, material);
      vase.position.set(0, 4, 0);
      vase.castShadow = true;
      group.add(vase);
    } else {
      const gearGeo = new THREE.CylinderGeometry(3.5, 3.5, 2, 24);
      const gear = new THREE.Mesh(gearGeo, material);
      gear.position.set(0, 2.5, 0);
      gear.castShadow = true;
      group.add(gear);

      for (let i = 0; i < 8; i++) {
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2, 1.2), material);
        const theta = (i / 8) * Math.PI * 2;
        tooth.position.set(Math.cos(theta) * 3.6, 2.5, Math.sin(theta) * 3.6);
        tooth.rotation.y = -theta;
        group.add(tooth);
      }
    }
  }, [modelType, filamentColor, isWireframe]);

  // Handle Layer scan
  useEffect(() => {
    if (meshGroupRef.current) {
      const scaleY = layerScan / 100;
      meshGroupRef.current.scale.set(1, scaleY, 1);
    }
  }, [layerScan]);

  const materials = [
    { name: 'Matte Graphite', color: '#25292b' },
    { name: 'Steel Grey', color: '#667276' },
    { name: 'Signal Coral', color: '#e87860' },
    { name: 'Studio Teal', color: '#45b9a8' },
  ];

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <div className="viewer-canvas-wrap">
        <div className="viewer-canvas" ref={mountRef} aria-label="Interactive 3D model viewer" />
        {/* Floating Controls */}
        <div className="viewer-toolbar" aria-label="3D model controls">
          {/* Models */}
          <div className="viewer-model-switcher" role="group" aria-label="Choose a model">
            <button
              type="button"
              aria-pressed={modelType === 'dumbbell'}
              onClick={() => setModelType('dumbbell')}
              style={{
                padding: '4px 8px',
                fontSize: '0.72rem',
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
                background: modelType === 'dumbbell' ? '#00AE42' : 'transparent',
                color: modelType === 'dumbbell' ? '#ffffff' : '#d1d1db',
                fontWeight: modelType === 'dumbbell' ? 700 : 500,
              }}
            >
              🏋️ Dumbbell
            </button>
            <button
              type="button"
              aria-pressed={modelType === 'organizer'}
              onClick={() => setModelType('organizer')}
              style={{
                padding: '4px 8px',
                fontSize: '0.72rem',
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
                background: modelType === 'organizer' ? '#00AE42' : 'transparent',
                color: modelType === 'organizer' ? '#ffffff' : '#d1d1db',
                fontWeight: modelType === 'organizer' ? 700 : 500,
              }}
            >
              Organizer
            </button>
            <button
              type="button"
              aria-pressed={modelType === 'kettlebell'}
              onClick={() => setModelType('kettlebell')}
              style={{
                padding: '4px 8px',
                fontSize: '0.72rem',
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
                background: modelType === 'kettlebell' ? '#61cbb9' : 'transparent',
                color: modelType === 'kettlebell' ? '#10201e' : '#d1d1db',
                fontWeight: modelType === 'kettlebell' ? 700 : 500,
              }}
            >
              Gym Kettlebell
            </button>
            <button
              type="button"
              aria-pressed={modelType === 'vase'}
              onClick={() => setModelType('vase')}
              style={{
                padding: '4px 8px',
                fontSize: '0.72rem',
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
                background: modelType === 'vase' ? '#61cbb9' : 'transparent',
                color: modelType === 'vase' ? '#10201e' : '#d1d1db',
                fontWeight: modelType === 'vase' ? 700 : 500,
              }}
            >
              Spiral Vase
            </button>
            <button
              type="button"
              aria-pressed={modelType === 'gear'}
              onClick={() => setModelType('gear')}
              style={{
                padding: '4px 8px',
                fontSize: '0.72rem',
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
                background: modelType === 'gear' ? '#61cbb9' : 'transparent',
                color: modelType === 'gear' ? '#10201e' : '#d1d1db',
                fontWeight: modelType === 'gear' ? 700 : 500,
              }}
            >
              Gear Cube
            </button>
          </div>

          {/* Color Switcher */}
          <div className="viewer-material-picker" role="group" aria-label="Choose filament color">
            <Palette style={{ width: '13px', height: '13px', color: '#9e9ea8' }} />
            {materials.map((m) => (
              <button
                key={m.color}
                type="button"
                onClick={() => setFilamentColor(m.color)}
                title={m.name}
                aria-label={m.name}
                aria-pressed={filamentColor === m.color}
                style={{
                  width: '18px',
                  height: '18px',
                  borderRadius: '50%',
                  background: m.color,
                  border: filamentColor === m.color ? '2px solid #61cbb9' : '1px solid #687779',
                  boxShadow: filamentColor === m.color ? '0 0 8px rgba(97,203,185,0.55)' : 'none',
                  cursor: 'pointer',
                }}
              />
            ))}
          </div>

          {/* Wireframe toggle */}
          <button
            type="button"
            onClick={() => setIsWireframe(!isWireframe)}
            title="Toggle Wireframe Mesh"
            aria-label="Toggle wireframe"
            aria-pressed={isWireframe}
            style={{
              padding: '4px 6px',
              borderRadius: '6px',
              background: isWireframe ? '#61cbb9' : 'transparent',
              color: isWireframe ? '#10201e' : '#d1d1db',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
            }}
          >
            <Box style={{ width: '14px', height: '14px' }} />
          </button>

          {/* Turntable Auto Rotate */}
          <button
            type="button"
            onClick={() => setIsAutoRotating(!isAutoRotating)}
            title="Turntable Rotation"
            aria-label="Toggle auto rotation"
            aria-pressed={isAutoRotating}
            style={{
              padding: '4px 6px',
              borderRadius: '6px',
              background: 'transparent',
              color: isAutoRotating ? '#61cbb9' : '#a3b0b1',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
            }}
          >
            <RotateCw style={{ width: '14px', height: '14px' }} />
          </button>

          {/* Layer Scan Slider */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.68rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
            <Layers style={{ width: '13px', height: '13px' }} />
            <input
              type="range"
              min="20"
              max="100"
              value={layerScan}
              onChange={(e) => setLayerScan(Number(e.target.value))}
                style={{ width: '50px', accentColor: '#61cbb9', cursor: 'pointer' }}
              title="Slice Layer Progress"
            />
            <span>{layerScan}%</span>
          </div>
        </div>
      </div>

      <div className="viewer-footer">
        <span>Click & drag to rotate 3D view | Scroll to zoom</span>
        <span>160×160×120mm • GYROID INFILL</span>
      </div>
    </div>
  );
};
