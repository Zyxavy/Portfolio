import * as THREE from 'three';

export const MAX_RIPPLES = 8;

export interface WaterMaterialHandle {
  material: THREE.ShaderMaterial;
  spawnRipple: (x: number, z: number, nowSec: number, intensity?: number) => void;
}

export function createInkWaterMaterial(paperColor: THREE.ColorRepresentation = '#faf0df'): WaterMaterialHandle {
  const ripples: THREE.Vector4[] = Array.from({ length: MAX_RIPPLES }, () => new THREE.Vector4(0, 0, -100, 0));
  let cursor = 0;

  const material = new THREE.ShaderMaterial({
    transparent: true,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uPaperColor;
      uniform vec3 uInkColor;
      uniform vec3 uAccentColor;
      uniform vec4 uRipples[${MAX_RIPPLES}];

      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        // Gentle horizontal ink-wash water bands reflecting misty mountains.
        float wave = noise(vec2(vWorldPos.x * 0.25 + uTime * 0.12, vWorldPos.z * 0.9 - uTime * 0.08));
        float sheen = noise(vec2(vWorldPos.x * 0.8 - uTime * 0.16, vWorldPos.z * 2.2));
        float horizonWash = smoothstep(0.0, 0.85, vUv.y);

        vec3 baseWater = mix(
          mix(uPaperColor, uInkColor, 0.11 + wave * 0.09),
          mix(uPaperColor, uInkColor, 0.04 + sheen * 0.05),
          horizonWash
        );

        // Sum concentric ink ripples spawned by pointer/taps.
        float rippleInk = 0.0;
        float rippleRed = 0.0;
        for (int i = 0; i < ${MAX_RIPPLES}; i++) {
          vec4 r = uRipples[i];
          float age = uTime - r.z;
          if (age > 0.0 && age < 4.5 && r.w > 0.0) {
            float d = length(vWorldPos.xz - r.xy);
            float radius = age * 2.1;
            float fade = (1.0 - age / 4.5) * exp(-abs(d - radius) * 1.45) * r.w;
            float ring = sin((d - radius) * 11.0) * 0.5 + 0.5;
            rippleInk += smoothstep(0.55, 0.95, ring) * fade;
            rippleRed += smoothstep(0.82, 0.99, ring) * fade * smoothstep(2.2, 0.0, age);
          }
        }

        vec3 col = mix(baseWater, uInkColor, clamp(rippleInk * 0.45, 0.0, 0.55));
        col = mix(col, uAccentColor, clamp(rippleRed * 0.22, 0.0, 0.25));

        // Feather outer lake shoreline gently into paper fog.
        float edge = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x) *
                     smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
        float alpha = clamp(0.88 * edge + rippleInk * 0.12, 0.0, 0.94);

        gl_FragColor = vec4(col, alpha);
      }
    `,
    uniforms: {
      uTime: { value: 0 },
      uPaperColor: { value: new THREE.Color(paperColor) },
      uInkColor: { value: new THREE.Color('#2d2822') },
      uAccentColor: { value: new THREE.Color('#88202a') },
      uRipples: { value: ripples },
    },
  });

  return {
    material,
    spawnRipple(x: number, z: number, nowSec: number, intensity = 1) {
      ripples[cursor].set(x, z, nowSec, intensity);
      cursor = (cursor + 1) % MAX_RIPPLES;
    },
  };
}
