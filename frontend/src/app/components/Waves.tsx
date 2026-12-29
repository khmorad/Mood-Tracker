"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useReducedMotion } from "framer-motion";
import * as THREE from "three";

// The waves from the logo, slowly rolling in 3D: pale ones at the back,
// deeper ones in front.
const layers = [
  { order: 0, z: -2.4, y: 0.17, shift: 0.0, speed: 0.2, crest: "#e4f2ea", base: "#c3e2d2" },
  { order: 1, z: -1.2, y: 0.085, shift: 2.3, speed: 0.26, crest: "#c9e9ee", base: "#93ced8" },
  { order: 2, z: 0, y: 0.0, shift: 4.4, speed: 0.32, crest: "#93cfd9", base: "#4fa5b4" },
];

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uShift;
  varying vec3 vWaveNormal;
  varying float vHeight;
  varying float vDepth;

  float wave(vec2 p) {
    float x = p.x + uShift;
    return sin(x * 0.75 + uTime) * 0.30
         + sin(x * 1.35 - p.y * 0.7 + uTime * 0.8) * 0.13
         + sin(p.y * 1.7 + x * 0.5 - uTime * 0.6) * 0.09;
  }

  void main() {
    float h = wave(position.xy);
    float e = 0.04;
    float dx = (wave(position.xy + vec2(e, 0.0)) - h) / e;
    float dy = (wave(position.xy + vec2(0.0, e)) - h) / e;
    vWaveNormal = normalize(vec3(-dx, -dy, 1.0));
    vHeight = h;
    vDepth = uv.y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy, h, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uCrest;
  uniform vec3 uBase;
  varying vec3 vWaveNormal;
  varying float vHeight;
  varying float vDepth;

  void main() {
    vec3 n = normalize(vWaveNormal);
    float light = max(dot(n, normalize(vec3(-0.5, 0.45, 0.75))), 0.0);
    float tone = clamp(vDepth * 0.75 + vHeight * 0.55, 0.0, 1.0);
    vec3 color = mix(uBase, uCrest, tone);
    color *= 0.86 + 0.18 * light;
    color = mix(color, vec3(1.0), pow(light, 22.0) * 0.45);
    gl_FragColor = vec4(color, 1.0);
  }
`;

type Layer = (typeof layers)[number];

// Plain RGB values, so the colors on screen are exactly the ones above
const rgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return new THREE.Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};

const Wave: React.FC<{ layer: Layer; still: boolean }> = ({ layer, still }) => {
  const material = useRef<THREE.ShaderMaterial>(null);
  const { viewport } = useThree();
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uShift: { value: layer.shift },
      uCrest: { value: rgb(layer.crest) },
      uBase: { value: rgb(layer.base) },
    }),
    [layer]
  );

  useFrame((_, delta) => {
    if (!still && material.current) {
      material.current.uniforms.uTime.value +=
        Math.min(delta, 0.1) * layer.speed * 1.6;
    }
  });

  return (
    <mesh
      // Painted back to front, so the waves never cut through each other
      renderOrder={layer.order}
      position={[0, viewport.height * (layer.y - 0.5) - 0.2, layer.z]}
      rotation={[-1.2, 0, 0]}
    >
      <planeGeometry args={[22, 3.4, 200, 40]} />
      <shaderMaterial
        ref={material}
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        side={THREE.DoubleSide}
        depthTest={false}
        depthWrite={false}
      />
    </mesh>
  );
};

const Waves: React.FC = () => {
  const still = !!useReducedMotion();
  return (
    <Canvas
      camera={{ position: [0, 0, 7], fov: 45 }}
      dpr={[1, 1.5]}
      frameloop={still ? "demand" : "always"}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
    >
      {layers.map((layer) => (
        <Wave key={layer.crest} layer={layer} still={still} />
      ))}
    </Canvas>
  );
};

export default Waves;
