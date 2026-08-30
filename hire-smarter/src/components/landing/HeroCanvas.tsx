/**
 * HeroCanvas — Three.js hero scene for Hireo landing page.
 *
 * Three floating elements — hiring / people themed.
 * All pushed to the lower corners and sides so they NEVER overlap the
 * headline, subtext, or CTA buttons. They are background atmosphere,
 * not foreground objects.
 *
 *  Left-bottom  : PersonCluster  — 3 connected humanoid silhouettes
 *  Center-bottom: SkillHelix     — double helix rising from below
 *  Right-bottom : TalentOrb      — icosahedron wireframe talent network
 */

import { useRef, useMemo, useEffect, Component, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

// ─── Palette ──────────────────────────────────────────────────────────────────
const PRIMARY  = "#7c6af7";
const SECONDARY= "#a78bfa";
const ACCENT   = "#c4b5fd";
const GLOW     = "#6d55f0";

// ─── 1. PersonCluster — bottom-left ──────────────────────────────────────────
function PersonFigure({ offset, phase }: { offset: THREE.Vector3; phase: number }) {
  const ref = useRef<THREE.Group>(null!);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    ref.current.position.y = offset.y + Math.sin(t * 0.6 + phase) * 0.05;
    ref.current.rotation.z = Math.sin(t * 0.4 + phase) * 0.04;
  });
  return (
    <group ref={ref} position={[offset.x, offset.y, offset.z]}>
      {/* Head */}
      <mesh position={[0, 0.28, 0]}>
        <sphereGeometry args={[0.13, 12, 12]} />
        <meshStandardMaterial color={PRIMARY} roughness={0.3} metalness={0.5} transparent opacity={0.75} />
      </mesh>
      {/* Body */}
      <mesh position={[0, -0.04, 0]}>
        <cylinderGeometry args={[0.065, 0.1, 0.38, 10]} />
        <meshStandardMaterial color={SECONDARY} roughness={0.4} metalness={0.3} transparent opacity={0.65} />
      </mesh>
      {/* Halo ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.19, 0.01, 8, 32]} />
        <meshStandardMaterial color={ACCENT} emissive={ACCENT} emissiveIntensity={0.7} transparent opacity={0.4} />
      </mesh>
    </group>
  );
}

function ConnectionLines({ positions }: { positions: THREE.Vector3[] }) {
  const geom = useMemo(() => {
    const pts: number[] = [];
    const pairs = [[0,1],[1,2],[2,0]] as const;
    for (const [a, b] of pairs) {
      const pa = positions[a]!, pb = positions[b]!;
      pts.push(pa.x, pa.y, pa.z, pb.x, pb.y, pb.z);
    }
    return new Float32Array(pts);
  }, [positions]);

  const ref = useRef<THREE.LineSegments>(null!);
  useFrame(({ clock }) => {
    if (ref.current)
      (ref.current.material as THREE.LineBasicMaterial).opacity =
        0.15 + Math.sin(clock.getElapsedTime() * 1.1) * 0.07;
  });

  return (
    <lineSegments ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" array={geom} count={geom.length / 3} itemSize={3} />
      </bufferGeometry>
      <lineBasicMaterial color={ACCENT} transparent opacity={0.18} depthWrite={false} />
    </lineSegments>
  );
}

function PersonCluster() {
  const groupRef = useRef<THREE.Group>(null!);
  const offsets = useMemo(() => [
    new THREE.Vector3(-0.38,  0.20, 0),
    new THREE.Vector3( 0.38,  0.20, 0),
    new THREE.Vector3( 0,    -0.34, 0),
  ], []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    groupRef.current.rotation.y = t * 0.14;
    groupRef.current.rotation.x = Math.sin(t * 0.1) * 0.05;
  });

  return (
    // Placed: far left, sitting just below vertical center
    <group ref={groupRef} position={[-4.8, -1.8, -2.5]}>
      <ConnectionLines positions={offsets} />
      {offsets.map((off, i) => (
        <PersonFigure key={i} offset={off} phase={i * 2.1} />
      ))}
      {offsets.map((off, i) => (
        <mesh key={`dot-${i}`} position={[off.x, off.y + 0.5, off.z]}>
          <sphereGeometry args={[0.025, 8, 8]} />
          <meshStandardMaterial color={GLOW} emissive={GLOW} emissiveIntensity={1.2} />
        </mesh>
      ))}
    </group>
  );
}

// ─── 2. SkillHelix — bottom-center ───────────────────────────────────────────
const HELIX_STEPS  = 18;
const HELIX_RADIUS = 0.22;
const HELIX_HEIGHT = 2.0;
const HELIX_TURNS  = 2.2;

function SkillHelix() {
  const groupRef = useRef<THREE.Group>(null!);

  const { strandA, strandB, rungGeom } = useMemo(() => {
    const a: THREE.Vector3[] = [];
    const b: THREE.Vector3[] = [];
    const rungPts: number[] = [];

    for (let i = 0; i < HELIX_STEPS; i++) {
      const t   = i / (HELIX_STEPS - 1);
      const y   = (t - 0.5) * HELIX_HEIGHT;
      const ang = t * Math.PI * 2 * HELIX_TURNS;

      const pa = new THREE.Vector3(Math.cos(ang) * HELIX_RADIUS, y, Math.sin(ang) * HELIX_RADIUS);
      const pb = new THREE.Vector3(Math.cos(ang + Math.PI) * HELIX_RADIUS, y, Math.sin(ang + Math.PI) * HELIX_RADIUS);
      a.push(pa);
      b.push(pb);
      if (i % 2 === 0) rungPts.push(pa.x, pa.y, pa.z, pb.x, pb.y, pb.z);
    }
    return { strandA: a, strandB: b, rungGeom: new Float32Array(rungPts) };
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    groupRef.current.rotation.y = t * 0.22;
    groupRef.current.position.y = -2.6 + Math.sin(t * 0.35) * 0.1;
  });

  return (
    // Placed: center, bottom — only tip pokes into the lower hero area
    <group ref={groupRef} position={[0.4, -2.6, -1.5]}>
      {strandA.map((pos, i) => (
        <mesh key={`a${i}`} position={pos}>
          <sphereGeometry args={[0.055, 8, 8]} />
          <meshStandardMaterial color={PRIMARY} roughness={0.2} metalness={0.5} transparent opacity={0.7} />
        </mesh>
      ))}
      {strandB.map((pos, i) => (
        <mesh key={`b${i}`} position={pos}>
          <sphereGeometry args={[0.055, 8, 8]} />
          <meshStandardMaterial color={ACCENT} emissive={ACCENT} emissiveIntensity={0.25} transparent opacity={0.6} />
        </mesh>
      ))}
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" array={rungGeom} count={rungGeom.length / 3} itemSize={3} />
        </bufferGeometry>
        <lineBasicMaterial color={SECONDARY} transparent opacity={0.22} depthWrite={false} />
      </lineSegments>
    </group>
  );
}

// ─── 3. TalentOrb — bottom-right ─────────────────────────────────────────────
function TalentOrb() {
  const outerRef = useRef<THREE.Mesh>(null!);
  const innerRef = useRef<THREE.Mesh>(null!);
  const groupRef = useRef<THREE.Group>(null!);

  const vertexDots = useMemo(() => {
    const geo = new THREE.IcosahedronGeometry(0.58, 1);
    const pos = geo.attributes.position!;
    const seen = new Set<string>();
    const out: THREE.Vector3[] = [];
    for (let i = 0; i < pos.count; i++) {
      const v = new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i));
      const key = `${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)}`;
      if (!seen.has(key)) { seen.add(key); out.push(v); }
    }
    geo.dispose();
    return out;
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    outerRef.current.rotation.y = t * 0.13;
    outerRef.current.rotation.x = t * 0.07;
    groupRef.current.rotation.y = t * -0.06;
    groupRef.current.position.y = -1.9 + Math.sin(t * 0.45) * 0.12;
    const s = 1 + Math.sin(t * 1.6) * 0.05;
    innerRef.current.scale.setScalar(s);
    (innerRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity =
      0.3 + Math.sin(t * 1.6) * 0.2;
  });

  return (
    // Placed: far right, lower area
    <group ref={groupRef} position={[4.8, -1.9, -2.5]}>
      <mesh ref={outerRef}>
        <icosahedronGeometry args={[0.58, 1]} />
        <meshStandardMaterial color={PRIMARY} wireframe transparent opacity={0.22} />
      </mesh>
      <mesh ref={innerRef}>
        <sphereGeometry args={[0.28, 16, 16]} />
        <meshStandardMaterial
          color={GLOW} emissive={GLOW} emissiveIntensity={0.35}
          transparent opacity={0.28} depthWrite={false}
        />
      </mesh>
      {vertexDots.map((v, i) => (
        <mesh key={i} position={v}>
          <sphereGeometry args={[0.026, 7, 7]} />
          <meshStandardMaterial
            color={i % 3 === 0 ? ACCENT : PRIMARY}
            emissive={i % 3 === 0 ? ACCENT : PRIMARY}
            emissiveIntensity={0.8}
            transparent opacity={0.8}
          />
        </mesh>
      ))}
      {/* Orbit ring */}
      <mesh rotation={[Math.PI * 0.32, 0.4, 0]}>
        <torusGeometry args={[0.78, 0.01, 8, 64]} />
        <meshStandardMaterial color={SECONDARY} transparent opacity={0.25} emissive={SECONDARY} emissiveIntensity={0.3} />
      </mesh>
    </group>
  );
}

// ─── Floating ambient particles (subtle background depth) ─────────────────────
function AmbientParticles() {
  const ref = useRef<THREE.Points>(null!);

  const { positions, sizes } = useMemo(() => {
    const count = 60;
    const pos = new Float32Array(count * 3);
    const sz  = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      // Scatter across the full hero width/height but behind everything
      pos[i * 3 + 0] = (Math.random() - 0.5) * 14;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 8;
      pos[i * 3 + 2] = -3 - Math.random() * 2;
      sz[i] = 0.02 + Math.random() * 0.025;
    }
    return { positions: pos, sizes: sz };
  }, []);

  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.y = clock.getElapsedTime() * 0.01;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" array={positions} count={positions.length / 3} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial color={ACCENT} size={0.022} sizeAttenuation transparent opacity={0.35} depthWrite={false} />
    </points>
  );
}

// ─── Scene root ───────────────────────────────────────────────────────────────
function Scene({ mouse }: { mouse: React.MutableRefObject<[number, number]> }) {
  const { camera } = useThree();
  const cx = useRef(0);
  const cy = useRef(0);

  useFrame(() => {
    cx.current += (mouse.current[0] * 0.15 - cx.current) * 0.035;
    cy.current += (mouse.current[1] * 0.10 - cy.current) * 0.035;
    camera.position.x = cx.current;
    camera.position.y = cy.current;
    camera.lookAt(0, 0, 0);
  });

  return (
    <>
      <ambientLight intensity={0.5} />
      <pointLight position={[6, 5, 4]}   intensity={1.2} color="#ffffff" />
      <pointLight position={[-6, -4, 2]} intensity={0.6} color={PRIMARY} />
      <pointLight position={[0, 2, 3]}   intensity={0.4} color={ACCENT} />

      <AmbientParticles />
      <PersonCluster />
      <SkillHelix />
      <TalentOrb />
    </>
  );
}

// ─── Error boundary ────────────────────────────────────────────────────────────
class WebGLErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

// ─── Export ───────────────────────────────────────────────────────────────────
export function HeroCanvas() {
  const prefersReduced =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (prefersReduced) return null;

  const mouse = useRef<[number, number]>([0, 0]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      mouse.current = [
        (e.clientX / window.innerWidth  - 0.5) * 2,
        -(e.clientY / window.innerHeight - 0.5) * 2,
      ];
    };
    window.addEventListener("mousemove", handler, { passive: true });
    return () => window.removeEventListener("mousemove", handler);
  }, []);

  return (
    <WebGLErrorBoundary fallback={null}>
      <Canvas
        camera={{ position: [0, 0, 8], fov: 62 }}
        style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
        gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
        dpr={[1, 1.5]}
      >
        <Scene mouse={mouse} />
      </Canvas>
    </WebGLErrorBoundary>
  );
}
