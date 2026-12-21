'use client';

import { Suspense, useMemo, useRef, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, RoundedBox, Html } from '@react-three/drei';
import * as THREE from 'three';

const COLORS = {
  wall: '#efe9dd',
  wallShade: '#e4dccc',
  floor: '#a9773f',
  sofa: '#2f4a3f',
  cushion: '#c8a15e',
  rug: '#dccdb2',
  wood: '#8a6a4b',
  cabinet: '#243029',
  stone: '#e9e4d8',
  linen: '#f3eee2',
  metal: '#b9a888',
  plant: '#3f5d3a',
  accent: '#a65a3a',
};

function useWoodTexture() {
  return useMemo(() => {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#a9773f';
    ctx.fillRect(0, 0, size, size);
    const planks = 6;
    const plankH = size / planks;
    for (let i = 0; i < planks; i += 1) {
      const shade = 0.88 + ((i * 37) % 22) / 100;
      ctx.fillStyle = `rgba(${Math.round(150 * shade)},${Math.round(100 * shade)},${Math.round(52 * shade)},1)`;
      ctx.fillRect(0, i * plankH, size, plankH - 2);
      ctx.strokeStyle = 'rgba(60,38,18,0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, i * plankH + plankH - 1);
      ctx.lineTo(size, i * plankH + plankH - 1);
      ctx.stroke();
      for (let g = 0; g < 26; g += 1) {
        ctx.strokeStyle = `rgba(90,58,28,${0.05 + Math.random() * 0.07})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        const y = i * plankH + Math.random() * plankH;
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(size * 0.3, y + 4, size * 0.6, y - 4, size, y + 1);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(40,26,12,0.25)';
      ctx.fillRect(Math.random() * size, i * plankH, 2, plankH);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(4, 3);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, []);
}

function useSkyline() {
  return useMemo(() => {
    const w = 1024;
    const h = 512;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#2a3550');
    sky.addColorStop(0.45, '#7a6b7a');
    sky.addColorStop(0.72, '#d9a273');
    sky.addColorStop(1, '#f0c79a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(24,26,32,0.85)';
    let x = 0;
    while (x < w) {
      const bw = 40 + Math.random() * 90;
      const bh = 60 + Math.random() * 230;
      ctx.fillRect(x, h - bh, bw, bh);
      ctx.fillStyle = 'rgba(255,214,150,0.5)';
      for (let wy = h - bh + 14; wy < h - 16; wy += 22) {
        for (let wx = x + 8; wx < x + bw - 10; wx += 18) {
          if (Math.random() > 0.45) ctx.fillRect(wx, wy, 6, 9);
        }
      }
      ctx.fillStyle = 'rgba(24,26,32,0.85)';
      x += bw + 8 + Math.random() * 26;
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, []);
}

function Wall({ position, rotation = [0, 0, 0], size }) {
  return (
    <mesh position={position} rotation={rotation} receiveShadow castShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={COLORS.wall} roughness={0.95} />
    </mesh>
  );
}

function Sofa({ position, rotation = [0, 0, 0] }) {
  return (
    <group position={position} rotation={rotation}>
      <RoundedBox args={[2.5, 0.34, 0.95]} radius={0.09} smoothness={3} position={[0, 0.42, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={COLORS.sofa} roughness={0.85} />
      </RoundedBox>
      <RoundedBox args={[2.5, 0.72, 0.24]} radius={0.09} smoothness={3} position={[0, 0.78, -0.36]} castShadow>
        <meshStandardMaterial color={COLORS.sofa} roughness={0.85} />
      </RoundedBox>
      {[-0.85, 0, 0.85].map((x) => (
        <RoundedBox key={x} args={[0.72, 0.16, 0.82]} radius={0.07} smoothness={3} position={[x, 0.63, 0.03]} castShadow>
          <meshStandardMaterial color="#375347" roughness={0.8} />
        </RoundedBox>
      ))}
      {[0.62, -0.62].map((x) => (
        <RoundedBox key={`p${x}`} args={[0.36, 0.36, 0.14]} radius={0.06} smoothness={3} position={[x, 0.83, -0.24]} rotation={[0.18, 0, 0.12]} castShadow>
          <meshStandardMaterial color={COLORS.cushion} roughness={0.75} />
        </RoundedBox>
      ))}
      {[[-1.2, -0.36], [1.2, -0.36], [-1.2, 0.36], [1.2, 0.36]].map(([x, z], i) => (
        <mesh key={`l${i}`} position={[x, 0.13, z]} castShadow>
          <cylinderGeometry args={[0.045, 0.035, 0.26, 10]} />
          <meshStandardMaterial color={COLORS.wood} roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

function CoffeeTable({ position }) {
  return (
    <group position={position}>
      <RoundedBox args={[1.25, 0.07, 0.66]} radius={0.03} smoothness={3} position={[0, 0.42, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#6f5334" roughness={0.45} metalness={0.05} />
      </RoundedBox>
      {[[-0.5, -0.24], [0.5, -0.24], [-0.5, 0.24], [0.5, 0.24]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.21, z]} castShadow>
          <cylinderGeometry args={[0.025, 0.025, 0.42, 8]} />
          <meshStandardMaterial color={COLORS.metal} roughness={0.35} metalness={0.7} />
        </mesh>
      ))}
      <mesh position={[0.16, 0.49, 0.02]} castShadow>
        <boxGeometry args={[0.3, 0.05, 0.22]} />
        <meshStandardMaterial color={COLORS.accent} roughness={0.7} />
      </mesh>
      <mesh position={[-0.28, 0.49, -0.04]} castShadow>
        <cylinderGeometry args={[0.07, 0.09, 0.12, 14]} />
        <meshStandardMaterial color="#d8cfbc" roughness={0.5} />
      </mesh>
    </group>
  );
}

function Rug({ position, size = [3.6, 2.6] }) {
  return (
    <mesh position={[position[0], 0.012, position[2]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={size} />
      <meshStandardMaterial color={COLORS.rug} roughness={1} />
    </mesh>
  );
}

function TVWall({ position }) {
  return (
    <group position={position}>
      <mesh position={[0, 1.35, 0.06]} castShadow>
        <boxGeometry args={[1.85, 1.06, 0.05]} />
        <meshStandardMaterial color="#111311" roughness={0.3} metalness={0.2} />
      </mesh>
      <mesh position={[0, 1.35, 0.09]}>
        <planeGeometry args={[1.72, 0.95]} />
        <meshStandardMaterial color="#20303a" emissive="#2b4b57" emissiveIntensity={0.35} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.42, 0.02]} castShadow>
        <boxGeometry args={[2.4, 0.55, 0.42]} />
        <meshStandardMaterial color={COLORS.wood} roughness={0.7} />
      </mesh>
    </group>
  );
}

function Plant({ position, scale = 1 }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.16, 0]} castShadow>
        <cylinderGeometry args={[0.19, 0.15, 0.32, 16]} />
        <meshStandardMaterial color="#c2b49a" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.42, 0]} castShadow>
        <cylinderGeometry args={[0.02, 0.025, 0.35, 8]} />
        <meshStandardMaterial color="#5a4a34" roughness={0.9} />
      </mesh>
      {[[0, 0.78, 0], [0.14, 0.66, 0.08], [-0.13, 0.6, -0.06], [0.05, 0.9, -0.1]].map((p, i) => (
        <mesh key={i} position={p} castShadow>
          <sphereGeometry args={[0.17 + (i % 2) * 0.04, 14, 12]} />
          <meshStandardMaterial color={COLORS.plant} roughness={0.95} flatShading />
        </mesh>
      ))}
    </group>
  );
}

function FloorLamp({ position }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.02, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.24, 0.04, 20]} />
        <meshStandardMaterial color="#2a2a26" roughness={0.5} metalness={0.5} />
      </mesh>
      <mesh position={[0, 0.75, 0]} castShadow>
        <cylinderGeometry args={[0.018, 0.018, 1.5, 8]} />
        <meshStandardMaterial color="#2a2a26" roughness={0.4} metalness={0.6} />
      </mesh>
      <mesh position={[0, 1.56, 0]} castShadow>
        <coneGeometry args={[0.22, 0.26, 20, 1, true]} />
        <meshStandardMaterial color="#f4e4c4" emissive="#f7d9a0" emissiveIntensity={0.85} side={THREE.DoubleSide} />
      </mesh>
      <pointLight position={[0, 1.5, 0]} intensity={6} distance={5} color="#ffd9a0" />
    </group>
  );
}

function Bed({ position, rotation = [0, 0, 0] }) {
  return (
    <group position={position} rotation={rotation}>
      <RoundedBox args={[2.1, 0.32, 1.75]} radius={0.07} smoothness={3} position={[0, 0.36, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={COLORS.wood} roughness={0.75} />
      </RoundedBox>
      <RoundedBox args={[2.0, 0.22, 1.66]} radius={0.08} smoothness={3} position={[0, 0.55, 0]} castShadow>
        <meshStandardMaterial color={COLORS.linen} roughness={0.95} />
      </RoundedBox>
      <RoundedBox args={[2.0, 0.1, 1.0]} radius={0.05} smoothness={3} position={[0, 0.65, 0.3]} castShadow>
        <meshStandardMaterial color="#d8cdb8" roughness={0.95} />
      </RoundedBox>
      <RoundedBox args={[2.1, 1.05, 0.14]} radius={0.06} smoothness={3} position={[0, 0.62, -0.85]} castShadow>
        <meshStandardMaterial color="#7d5f42" roughness={0.85} />
      </RoundedBox>
      {[-0.5, 0.5].map((x) => (
        <RoundedBox key={x} args={[0.62, 0.16, 0.36]} radius={0.07} smoothness={3} position={[x, 0.72, -0.6]} rotation={[0.12, 0, 0]} castShadow>
          <meshStandardMaterial color="#f7f3ea" roughness={0.95} />
        </RoundedBox>
      ))}
    </group>
  );
}

function Nightstand({ position }) {
  return (
    <group position={position}>
      <RoundedBox args={[0.44, 0.46, 0.4]} radius={0.04} smoothness={3} position={[0, 0.23, 0]} castShadow>
        <meshStandardMaterial color={COLORS.wood} roughness={0.7} />
      </RoundedBox>
      <mesh position={[0, 0.56, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.11, 0.24, 14]} />
        <meshStandardMaterial color="#f2e7cf" emissive="#ffe0ab" emissiveIntensity={0.5} />
      </mesh>
      <pointLight position={[0, 0.62, 0]} intensity={2.2} distance={2.4} color="#ffdca8" />
    </group>
  );
}

function KitchenRun({ position }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.5, 0.86, 0.62]} />
        <meshStandardMaterial color={COLORS.cabinet} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.89, 0]} castShadow>
        <boxGeometry args={[3.56, 0.06, 0.68]} />
        <meshStandardMaterial color={COLORS.stone} roughness={0.25} metalness={0.05} />
      </mesh>
      <mesh position={[0, 2.12, -0.02]} castShadow>
        <boxGeometry args={[3.5, 0.7, 0.36]} />
        <meshStandardMaterial color="#2c3a32" roughness={0.65} />
      </mesh>
      <mesh position={[0, 1.72, -0.02]} castShadow>
        <boxGeometry args={[3.4, 0.04, 0.3]} />
        <meshStandardMaterial color="#e6dcc6" roughness={0.4} emissive="#ffdfae" emissiveIntensity={0.25} />
      </mesh>
      <mesh position={[0.55, 1.02, 0]} castShadow>
        <boxGeometry args={[0.62, 0.02, 0.44]} />
        <meshStandardMaterial color="#3a3a34" roughness={0.3} metalness={0.5} />
      </mesh>
      <mesh position={[0.55, 1.06, -0.02]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.016, 0.016, 0.24, 8]} />
        <meshStandardMaterial color={COLORS.metal} metalness={0.8} roughness={0.3} />
      </mesh>
      {[-1.1, -0.35, 0.35, 1.1].map((x) => (
        <mesh key={x} position={[x, 0.5, 0.32]} castShadow>
          <boxGeometry args={[0.6, 0.06, 0.03]} />
          <meshStandardMaterial color="#8b8271" metalness={0.6} roughness={0.35} />
        </mesh>
      ))}
    </group>
  );
}

function Island({ position }) {
  return (
    <group position={position}>
      <RoundedBox args={[1.9, 0.84, 0.78]} radius={0.05} smoothness={3} position={[0, 0.42, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#33463b" roughness={0.65} />
      </RoundedBox>
      <mesh position={[0, 0.87, 0]} castShadow>
        <boxGeometry args={[2.0, 0.07, 0.86]} />
        <meshStandardMaterial color={COLORS.stone} roughness={0.2} />
      </mesh>
      {[-0.55, 0.55].map((x) => (
        <group key={x} position={[x, 0, 0.72]}>
          <mesh position={[0, 0.3, 0]} castShadow>
            <cylinderGeometry args={[0.19, 0.17, 0.06, 16]} />
            <meshStandardMaterial color="#b9a888" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.15, 0]} castShadow>
            <cylinderGeometry args={[0.03, 0.03, 0.3, 8]} />
            <meshStandardMaterial color="#5d5647" metalness={0.5} roughness={0.4} />
          </mesh>
        </group>
      ))}
      {[0.02, 0.6].map((x, i) => (
        <mesh key={i} position={[x, 1.42, 0]} castShadow>
          <sphereGeometry args={[0.11, 16, 14]} />
          <meshStandardMaterial color={i ? '#d9b978' : '#e8e3d4'} roughness={0.35} metalness={i ? 0.4 : 0} />
        </mesh>
      ))}
      <mesh position={[0.02, 1.86, 0]} castShadow>
        <cylinderGeometry args={[0.012, 0.012, 0.9, 6]} />
        <meshStandardMaterial color="#2a2a26" />
      </mesh>
      <mesh position={[0.02, 2.24, 0]} castShadow>
        <coneGeometry args={[0.2, 0.2, 18, 1, true]} />
        <meshStandardMaterial color="#e8d6b0" emissive="#ffd9a0" emissiveIntensity={0.7} side={THREE.DoubleSide} />
      </mesh>
      <pointLight position={[0.02, 2.1, 0]} intensity={4} distance={4} color="#ffd9a0" />
    </group>
  );
}

function Wardrobe({ position, rotation = [0, 0, 0] }) {
  return (
    <group position={position} rotation={rotation}>
      <RoundedBox args={[1.6, 2.2, 0.6]} radius={0.04} smoothness={2} position={[0, 1.1, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#7c6047" roughness={0.8} />
      </RoundedBox>
      {[-0.4, 0.4].map((x) => (
        <mesh key={x} position={[x, 1.15, 0.31]}>
          <boxGeometry args={[0.02, 1.9, 0.01]} />
          <meshStandardMaterial color="#5b4632" />
        </mesh>
      ))}
    </group>
  );
}

function DiningSet({ position }) {
  return (
    <group position={position}>
      <RoundedBox args={[1.7, 0.08, 0.95]} radius={0.03} smoothness={3} position={[0, 0.74, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#8d6b46" roughness={0.45} />
      </RoundedBox>
      {[[-0.7, -0.34], [0.7, -0.34], [-0.7, 0.34], [0.7, 0.34]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.37, z]} castShadow>
          <cylinderGeometry args={[0.03, 0.03, 0.74, 8]} />
          <meshStandardMaterial color="#6d5236" roughness={0.6} />
        </mesh>
      ))}
      {[-0.42, 0.42].map((z) =>
        [-0.5, 0.5].map((x) => (
          <group key={`${x}-${z}`} position={[x, 0, z > 0 ? 0.86 : -0.86]}>
            <RoundedBox args={[0.44, 0.06, 0.42]} radius={0.03} smoothness={2} position={[0, 0.46, 0]} castShadow>
              <meshStandardMaterial color="#2f3d33" roughness={0.7} />
            </RoundedBox>
            <mesh position={[0, 0.78, z > 0 ? 0.19 : -0.19]} castShadow>
              <boxGeometry args={[0.42, 0.58, 0.05]} />
              <meshStandardMaterial color="#2f3d33" roughness={0.7} />
            </mesh>
            {[[-0.17, -0.15], [0.17, -0.15], [-0.17, 0.15], [0.17, 0.15]].map(([lx, lz], li) => (
              <mesh key={li} position={[lx, 0.22, lz]} castShadow>
                <cylinderGeometry args={[0.02, 0.02, 0.44, 6]} />
                <meshStandardMaterial color="#1e2a22" roughness={0.6} />
              </mesh>
            ))}
          </group>
        ))
      )}
    </group>
  );
}

function Balcony({ skyline }) {
  return (
    <group>
      <mesh position={[-2.0, -0.06, 3.9]} receiveShadow>
        <boxGeometry args={[3.4, 0.12, 1.8]} />
        <meshStandardMaterial color="#cfc5b3" roughness={0.9} />
      </mesh>
      <mesh position={[-2.0, 0.55, 4.75]} castShadow>
        <boxGeometry args={[3.4, 1.0, 0.06]} />
        <meshStandardMaterial color="#3a3d34" roughness={0.5} metalness={0.4} transparent opacity={0.55} />
      </mesh>
      {[-3.6, -0.4].map((x) => (
        <mesh key={x} position={[x, 0.55, 3.98]} castShadow>
          <boxGeometry args={[0.06, 1.0, 1.5]} />
          <meshStandardMaterial color="#3a3d34" roughness={0.5} metalness={0.4} transparent opacity={0.55} />
        </mesh>
      ))}
      <mesh position={[-2.0, 0.85, 4.4]} castShadow>
        <cylinderGeometry args={[0.28, 0.32, 0.55, 18]} />
        <meshStandardMaterial color="#c9bda6" roughness={0.85} />
      </mesh>
      <Plant position={[-2.0, 1.12, 4.4]} scale={0.8} />
      {/* Skyline backdrop: faces the apartment (-z) so it shows through the balcony
          and is culled when the overview camera looks at the unit from outside. */}
      <mesh position={[-2.0, 1.2, 5.4]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[14, 7]} />
        <meshBasicMaterial map={skyline} toneMapped={false} />
      </mesh>
    </group>
  );
}

function CameraRig({ preset, presets }) {
  const { camera, controls } = useThree();
  const aspect = useThree((state) => state.size.width / Math.max(1, state.size.height));
  const target = useRef(new THREE.Vector3(0, 1, 0));
  const desired = useRef(new THREE.Vector3(7.5, 6.2, 8.5));
  const animating = useRef(false);

  useEffect(() => {
    const config = presets[preset];
    if (!config) return;
    target.current.set(...config.target);
    desired.current.set(...config.position);
    // Narrow (phone) viewports: pull the overview back so the whole unit stays in frame.
    if (preset === 'overview' && aspect < 1.55) {
      const k = Math.min(1.55, 1.55 / aspect);
      desired.current.sub(target.current).multiplyScalar(k).add(target.current);
    }
    animating.current = true;
  }, [preset, presets, aspect]);

  useEffect(() => {
    if (!controls) return undefined;
    const stop = () => {
      animating.current = false;
    };
    controls.addEventListener('start', stop);
    return () => controls.removeEventListener('start', stop);
  }, [controls]);

  useFrame(() => {
    if (!controls || !animating.current) return;
    camera.position.lerp(desired.current, 0.12);
    controls.target.lerp(target.current, 0.12);
    controls.update();
    if (camera.position.distanceTo(desired.current) < 0.06) {
      camera.position.copy(desired.current);
      controls.target.copy(target.current);
      controls.update();
      animating.current = false;
    }
  });

  return null;
}

function Scene({ preset, presets, onReady, labels }) {
  const wood = useWoodTexture();
  const skyline = useSkyline();

  useEffect(() => {
    const id = requestAnimationFrame(() => onReady && onReady());
    return () => cancelAnimationFrame(id);
  }, [onReady]);

  return (
    <>
      <color attach="background" args={['#1a1c17']} />
      <fog attach="fog" args={['#1a1c17', 26, 48]} />
      <hemisphereLight args={['#f6e9d2', '#3a3a30', 0.85]} />
      <ambientLight intensity={0.35} />
      <directionalLight
        position={[-7, 9, 10]}
        intensity={2.4}
        color="#ffe6c4"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[8, 6, -6]} intensity={0.6} color="#cfe0ff" />

      {/* Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[8.4, 6]} />
        <meshStandardMaterial map={wood} roughness={0.55} metalness={0.03} />
      </mesh>

      {/* Outer walls (cutaway: back + sides low enough to see in) */}
      <Wall position={[0, 1.45, -3]} size={[8.4, 2.9, 0.16]} />
      <Wall position={[-4.2, 1.45, 0]} size={[0.16, 2.9, 6]} />
      <Wall position={[4.2, 1.45, 0]} size={[0.16, 2.9, 6]} />
      {/* Front wall with balcony opening */}
      <Wall position={[-4.05, 1.45, 3]} size={[0.3, 2.9, 0.16]} />
      <Wall position={[1.2, 1.45, 3]} size={[6.0, 2.9, 0.16]} />
      <mesh position={[-2.0, 2.62, 3]} castShadow>
        <boxGeometry args={[3.8, 0.28, 0.16]} />
        <meshStandardMaterial color={COLORS.wall} roughness={0.95} />
      </mesh>
      {/* Sliding balcony glass */}
      <mesh position={[-2.0, 1.2, 3.02]}>
        <boxGeometry args={[3.7, 2.3, 0.04]} />
        <meshPhysicalMaterial color="#cfe3ea" transparent opacity={0.22} roughness={0.05} metalness={0} />
      </mesh>

      {/* Interior partition living / bedroom */}
      <Wall position={[0.4, 1.45, -1.55]} size={[0.14, 2.9, 2.9]} />
      <mesh position={[0.4, 2.75, -0.05]} castShadow>
        <boxGeometry args={[0.14, 0.3, 0.9]} />
        <meshStandardMaterial color={COLORS.wall} roughness={0.95} />
      </mesh>

      {/* Windows on the back wall */}
      <mesh position={[-2.2, 1.65, -2.9]}>
        <boxGeometry args={[2.6, 1.5, 0.04]} />
        <meshPhysicalMaterial color="#cfe3ea" transparent opacity={0.28} roughness={0.04} />
      </mesh>
      <mesh position={[2.4, 1.6, -2.9]}>
        <boxGeometry args={[1.8, 1.3, 0.04]} />
        <meshPhysicalMaterial color="#cfe3ea" transparent opacity={0.28} roughness={0.04} />
      </mesh>

      {/* Living */}
      <Rug position={[-2.3, 0, 0.4]} size={[3.8, 2.8]} />
      <Sofa position={[-3.55, 0, 0.35]} rotation={[0, Math.PI / 2, 0]} />
      <CoffeeTable position={[-2.15, 0, 0.35]} />
      <TVWall position={[0.34, 0, 0.3]} rotation={[0, -Math.PI / 2, 0]} />
      <Plant position={[-3.6, 0, 2.3]} scale={1.05} />
      <FloorLamp position={[-3.45, 0, -1.35]} />
      <mesh position={[-2.2, 2.05, -2.92]}>
        <planeGeometry args={[1.1, 0.8]} />
        <meshStandardMaterial color="#c9b391" roughness={0.9} />
      </mesh>

      {/* Bedroom */}
      <Bed position={[2.5, 0, -1.55]} rotation={[0, 0, 0]} />
      <Nightstand position={[1.2, 0, -2.35]} />
      <Nightstand position={[3.8, 0, -2.35]} />
      <Wardrobe position={[3.85, 0, -0.35]} rotation={[0, -Math.PI / 2, 0]} />
      <Rug position={[2.5, 0, -0.9]} size={[2.2, 1.4]} />

      {/* Kitchen */}
      <KitchenRun position={[2.35, 0, 2.55]} />
      <Island position={[2.4, 0, 1.15]} />
      <Plant position={[4.0, 0, 2.6]} scale={0.85} />

      {/* Dining */}
      <DiningSet position={[-1.3, 0, 2.0]} />

      <Balcony skyline={skyline} />

      {/* Hotspots */}
      {/* Room labels scale with distance (distanceFactor), so inside a room they blow up: shown in overview only.
          Kept mounted and hidden with CSS, because unmounting drei <Html> throws removeChild errors. */}
      {[
        { key: 'living', label: labels?.living || 'الصالة', at: [-2.3, 1.75, 0.4] },
        { key: 'kitchen', label: labels?.kitchen || 'المطبخ', at: [2.4, 1.9, 1.2] },
        { key: 'bedroom', label: labels?.bedroom || 'غرفة النوم', at: [2.5, 1.8, -1.6] },
        { key: 'balcony', label: labels?.balcony || 'البلكونة', at: [-1.5, 1.5, 4.3] },
      ].map((spot) => (
        <Html key={spot.key} position={spot.at} center distanceFactor={9} zIndexRange={[20, 0]}>
          <div
            className={`whitespace-nowrap rounded-full bg-night/80 px-2.5 py-1 text-[10px] font-bold text-cream backdrop-blur ${
              preset === 'overview' ? '' : 'hidden'
            }`}
          >
            {spot.label}
          </div>
        </Html>
      ))}

      <OrbitControls
        makeDefault
        enablePan={false}
        minDistance={2.4}
        maxDistance={24}
        minPolarAngle={0.35}
        maxPolarAngle={Math.PI / 2.08}
        target={[0, 1, 0]}
        dampingFactor={0.08}
        enableDamping
      />
      <CameraRig preset={preset} presets={presets} />
    </>
  );
}

export default function Apartment3D({ preset = 'overview', presets, onReady, labels }) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      camera={{ position: [7.5, 6.2, 8.5], fov: 42, near: 0.1, far: 60 }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
      }}
    >
      <Suspense fallback={null}>
        <Scene preset={preset} presets={presets} onReady={onReady} labels={labels} />
      </Suspense>
    </Canvas>
  );
}
