import * as THREE from 'three';

export interface MistMaterialOptions {
  color?: THREE.ColorRepresentation;
  tintColor?: THREE.ColorRepresentation;
  opacity?: number;
  speed?: number;
  scale?: number;
}

export function createMistMaterial(options: MistMaterialOptions = {}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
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
      uniform vec3 uColor;
      uniform vec3 uTintColor;
      uniform float uOpacity;
      uniform float uSpeed;
      uniform float uScale;

      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = p * 2.02 + vec2(4.2, 1.9);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 centered = vUv - 0.5;
        float oval = 1.0 - smoothstep(0.15, 0.5, length(centered * vec2(1.0, 1.45)));

        vec2 p = vUv * vec2(uScale, uScale * 0.65);
        float n1 = fbm(p + vec2(uTime * uSpeed, 0.0));
        float n2 = fbm(p * 1.7 - vec2(uTime * uSpeed * 0.6, uTime * uSpeed * 0.25));
        float cloud = smoothstep(0.26, 0.78, n1 * 0.65 + n2 * 0.35);

        float alpha = oval * cloud * uOpacity;
        if (alpha < 0.01) discard;

        vec3 col = mix(uTintColor, uColor, smoothstep(0.3, 0.85, n1));
        gl_FragColor = vec4(col, alpha);
      }
    `,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(options.color ?? '#faf0df') },
      uTintColor: { value: new THREE.Color(options.tintColor ?? '#dfd2be') },
      uOpacity: { value: options.opacity ?? 0.52 },
      uSpeed: { value: options.speed ?? 0.045 },
      uScale: { value: options.scale ?? 3.4 },
    },
  });
}
