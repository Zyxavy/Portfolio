import * as THREE from 'three';

export interface ShuimoMaterialOptions {
  paperColor?: THREE.ColorRepresentation;
  inkColor?: THREE.ColorRepresentation;
  midWashColor?: THREE.ColorRepresentation;
  lightWashColor?: THREE.ColorRepresentation;
  accentColor?: THREE.ColorRepresentation;
  accentMix?: number;
  inkStrength?: number;
  rimStrength?: number;
  grainScale?: number;
  fogNear?: number;
  fogFar?: number;
  heightFade?: number;
  opacity?: number;
  transparent?: boolean;
  side?: THREE.Side;
  map?: THREE.Texture | null;
  mapBlend?: number;
  windStrength?: number;
}

const VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uWindStrength;

  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;

    if (uWindStrength > 0.001) {
      float swayFactor = smoothstep(0.0, 1.0, uv.y);
      float sway = sin(uTime * 1.35 + pos.x * 0.7 + pos.z * 0.5) * 0.16 * uWindStrength * swayFactor * swayFactor;
      pos.x += sway;
      pos.z += sway * 0.45;
    }

    vec4 worldPosition = modelMatrix * vec4(pos, 1.0);
    vWorldPos = worldPosition.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPosition.xyz);

    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uPaperColor;
  uniform vec3 uInkColor;
  uniform vec3 uMidWashColor;
  uniform vec3 uLightWashColor;
  uniform vec3 uAccentColor;
  uniform float uAccentMix;
  uniform float uInkStrength;
  uniform float uRimStrength;
  uniform float uGrainScale;
  uniform float uFogNear;
  uniform float uFogFar;
  uniform float uHeightFade;
  uniform float uOpacity;
  uniform float uHasMap;
  uniform float uMapBlend;
  uniform sampler2D uMap;
  uniform vec3 uLightDir;

  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;
  varying vec2 vUv;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);

    return mix(
      mix(mix(hash(i + vec3(0, 0, 0)), hash(i + vec3(1, 0, 0)), f.x),
          mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x),
          mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y),
      f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.52;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.07 + vec3(13.1, 7.7, 5.3);
      a *= 0.48;
    }
    return v;
  }

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(vViewDir);
    vec3 L = normalize(uLightDir);

    // Directional brushstroke grain (cunfa) stretched along vertical mountain slopes.
    vec3 grainCoord = vWorldPos * uGrainScale * vec3(1.15, 2.3, 1.15);
    float brush = fbm(grainCoord);
    float fineStroke = noise(grainCoord * 3.1);

    float ndotl = dot(N, L) * 0.5 + 0.5;
    float shade = clamp(ndotl + (brush - 0.5) * 0.36 + (fineStroke - 0.5) * 0.12, 0.0, 1.0);

    // 4-band quantized sumi ink wash ramp.
    vec3 wash = uInkColor;
    wash = mix(wash, uMidWashColor, smoothstep(0.18, 0.42, shade));
    wash = mix(wash, uLightWashColor, smoothstep(0.46, 0.72, shade));
    wash = mix(wash, uPaperColor, smoothstep(0.76, 0.94, shade));

    // Blend back toward subtle wash intensity.
    wash = mix(uPaperColor, wash, clamp(uInkStrength, 0.0, 1.35));

    // Rim calligraphy outline (darkened silhouette with slight dry-brush break).
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.35);
    float rimStroke = smoothstep(0.32, 0.78, fresnel + (brush - 0.45) * 0.25) * uRimStrength;
    wash = mix(wash, uInkColor, clamp(rimStroke, 0.0, 0.92));

    // Optional painting/capture texture blended as ink-on-paper.
    if (uHasMap > 0.5) {
      vec4 tex = texture2D(uMap, vUv);
      vec3 multiplied = tex.rgb * mix(vec3(1.0), uPaperColor * 1.03, 0.65);
      wash = mix(wash, multiplied, uMapBlend);
    }

    // Selective cinnabar accent (hover highlight, seal, lotus glow).
    if (uAccentMix > 0.001) {
      float accentEdge = mix(0.65, 1.0, fresnel);
      wash = mix(wash, uAccentColor, clamp(uAccentMix * accentEdge, 0.0, 0.92));
    }

    // Atmospheric sanyuan ink fog fading softly into warm paper.
    float dist = length(cameraPosition - vWorldPos);
    float distFog = smoothstep(uFogNear, uFogFar, dist);
    float baseMist = uHeightFade > 0.001 ? (1.0 - smoothstep(-3.0, uHeightFade, vWorldPos.y)) * 0.42 : 0.0;
    float fogFactor = clamp(distFog + baseMist, 0.0, 0.96);
    vec3 finalColor = mix(wash, uPaperColor, fogFactor);

    // Subtle paper grain modulation across the final ink tone.
    float paperTooth = (noise(vWorldPos * 9.0) - 0.5) * 0.025;
    finalColor = clamp(finalColor + paperTooth, 0.0, 1.0);

    gl_FragColor = vec4(finalColor, uOpacity);
  }
`;

export function createShuimoMaterial(options: ShuimoMaterialOptions = {}): THREE.ShaderMaterial {
  const hasMap = Boolean(options.map);
  return new THREE.ShaderMaterial({
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    transparent: options.transparent ?? (options.opacity !== undefined && options.opacity < 1),
    side: options.side ?? THREE.FrontSide,
    uniforms: {
      uTime: { value: 0 },
      uWindStrength: { value: options.windStrength ?? 0 },
      uPaperColor: { value: new THREE.Color(options.paperColor ?? '#faf0df') },
      uInkColor: { value: new THREE.Color(options.inkColor ?? '#191815') },
      uMidWashColor: { value: new THREE.Color(options.midWashColor ?? '#554d44') },
      uLightWashColor: { value: new THREE.Color(options.lightWashColor ?? '#b4a896') },
      uAccentColor: { value: new THREE.Color(options.accentColor ?? '#88202a') },
      uAccentMix: { value: options.accentMix ?? 0 },
      uInkStrength: { value: options.inkStrength ?? 1.0 },
      uRimStrength: { value: options.rimStrength ?? 0.65 },
      uGrainScale: { value: options.grainScale ?? 0.42 },
      uFogNear: { value: options.fogNear ?? 18 },
      uFogFar: { value: options.fogFar ?? 78 },
      uHeightFade: { value: options.heightFade ?? 0 },
      uOpacity: { value: options.opacity ?? 1.0 },
      uHasMap: { value: hasMap ? 1.0 : 0.0 },
      uMapBlend: { value: options.mapBlend ?? 0.88 },
      uMap: { value: options.map ?? null },
      uLightDir: { value: new THREE.Vector3(0.45, 0.82, 0.35).normalize() },
    },
  });
}

export function createPaperCutoutMaterial(
  texture: THREE.Texture,
  options: { opacity?: number; paperColor?: THREE.ColorRepresentation; fogNear?: number; fogFar?: number } = {},
): THREE.ShaderMaterial {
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
      uniform sampler2D uMap;
      uniform vec3 uPaperColor;
      uniform float uOpacity;
      uniform float uFogNear;
      uniform float uFogFar;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      void main() {
        vec4 tex = texture2D(uMap, vUv);
        // Convert bright white paper backgrounds in WebP paintings into soft alpha!
        float luma = dot(tex.rgb, vec3(0.299, 0.587, 0.114));
        float inkAlpha = smoothstep(0.95, 0.52, luma) * tex.a;

        // Soft edge feathering so cutout planes never show hard rectangle edges.
        float edgeX = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
        float edgeY = smoothstep(0.0, 0.08, vUv.y) * smoothstep(1.0, 0.92, vUv.y);
        float alpha = inkAlpha * edgeX * edgeY * uOpacity;
        if (alpha < 0.015) discard;

        float dist = length(cameraPosition - vWorldPos);
        float fog = smoothstep(uFogNear, uFogFar, dist);
        vec3 col = mix(tex.rgb * uPaperColor * 1.02, uPaperColor, fog * 0.82);

        gl_FragColor = vec4(col, alpha * (1.0 - fog * 0.65));
      }
    `,
    uniforms: {
      uMap: { value: texture },
      uPaperColor: { value: new THREE.Color(options.paperColor ?? '#faf0df') },
      uOpacity: { value: options.opacity ?? 0.92 },
      uFogNear: { value: options.fogNear ?? 18 },
      uFogFar: { value: options.fogFar ?? 85 },
    },
  });
}
