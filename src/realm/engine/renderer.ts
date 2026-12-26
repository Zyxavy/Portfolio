import * as THREE from 'three';
import type { QualityTier } from '../mode';

export interface RendererHost {
  renderer: THREE.WebGLRenderer;
  canvas: HTMLCanvasElement;
  dispose: () => void;
  resize: (width: number, height: number) => void;
}

export function createRealmRenderer(
  container: HTMLElement,
  tier: Exclude<QualityTier, 'unsupported'>,
  onContextLost: () => void,
): RendererHost {
  const renderer = new THREE.WebGLRenderer({
    antialias: tier === 'desktop-full',
    alpha: false,
    powerPreference: tier === 'mobile-lite' ? 'low-power' : 'high-performance',
  });

  const maxDpr = tier === 'desktop-full' ? 1.5 : 1.25;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;

  const canvas = renderer.domElement;
  canvas.className = 'realm-canvas';
  canvas.setAttribute('aria-label', 'Interactive 3D Shuimo painting portfolio');
  canvas.setAttribute('role', 'img');
  container.appendChild(canvas);

  const handleContextLost = (event: Event) => {
    event.preventDefault();
    onContextLost();
  };
  canvas.addEventListener('webglcontextlost', handleContextLost, false);

  return {
    renderer,
    canvas,
    resize(width: number, height: number) {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
      renderer.setSize(Math.max(1, width), Math.max(1, height));
    },
    dispose() {
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    },
  };
}
