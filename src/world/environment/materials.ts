import {
  BackSide,
  CanvasTexture,
  Color,
  CylinderGeometry,
  IcosahedronGeometry,
  MeshBasicMaterial,
  MeshLambertMaterial,
  RepeatWrapping,
  ShaderMaterial,
  SphereGeometry,
  SpriteMaterial,
  SRGBColorSpace,
} from 'three';
import type { BufferGeometry, Texture } from 'three';

/** docs/design/tokens.json. Signal Red is used by the seed only (world/seed). */
export const PALETTE = {
  void: new Color('#080B12'),
  midnight: new Color('#17243B'),
  midnight700: new Color('#101827'),
  midnight400: new Color('#313C50'),
  cobalt: new Color('#315CFF'),
  cobalt300: new Color('#879FF6'),
  fog: new Color('#1C2E5E'),
  warmWhite: new Color('#F1F0EA'),
  warmWhiteMuted: new Color('#B4B4B2'),
  signal: new Color('#E5483B'),
  /** Monolith blades: near-void (CREATIVE-DIRECTION 7). */
  blade: new Color('#0C111C'),
} as const;

/** Hex of the seed colour: the dev hook counts every visible mesh or sprite drawn in it. */
export const SIGNAL_HEX = 0xe5483b;

function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): Texture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (ctx) draw(ctx);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** White radial falloff, used as an alpha map for the seed halo and the haze cards. */
function radialTexture(): Texture {
  return canvasTexture(64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  });
}

/** Low-res soft fog band: a vertical falloff broken up by a few soft blobs (deterministic). */
function fogTexture(): Texture {
  const t = canvasTexture(128, 64, (ctx) => {
    let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 26; i++) {
      const x = rnd() * 128;
      const y = 22 + rnd() * 20;
      const r = 10 + rnd() * 18;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(255,255,255,${0.18 + rnd() * 0.2})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      // Draw wrapped so the texture tiles along x when it scrolls.
      for (const dx of [-128, 0, 128]) {
        ctx.save();
        ctx.translate(dx, 0);
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
        ctx.restore();
      }
    }
    // Fade top and bottom to nothing.
    ctx.globalCompositeOperation = 'destination-in';
    const v = ctx.createLinearGradient(0, 0, 0, 64);
    v.addColorStop(0, 'rgba(255,255,255,0)');
    v.addColorStop(0.5, 'rgba(255,255,255,1)');
    v.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, 128, 64);
  });
  t.wrapS = RepeatWrapping;
  return t;
}

/** Gradient sky dome: the fog colour at the horizon, void above and below (CREATIVE-DIRECTION 6.2). */
function skyMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
    uniforms: { horizon: { value: PALETTE.fog.clone() }, zenith: { value: PALETTE.void.clone() } },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 horizon;
      uniform vec3 zenith;
      varying vec3 vDir;
      void main() {
        float h = vDir.y;
        float up = smoothstep(-0.02, 0.42, h);
        float down = smoothstep(0.0, -0.25, h);
        vec3 c = mix(horizon, zenith, max(up, down));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

/** Thin tapered four-sided blade, sharp edges at x = ±1, base at y = 0 (unit height; scale per use). */
function bladeGeometry(): BufferGeometry {
  const g = new CylinderGeometry(0.08, 1, 1, 4, 1);
  g.scale(1, 1, 0.35);
  g.translate(0, 0.5, 0);
  return g;
}

function create() {
  const radial = radialTexture();
  const fog = fogTexture();
  const stone = new MeshLambertMaterial({ color: PALETTE.midnight, flatShading: true });
  return {
    textures: { radial, fog },
    geometries: {
      blade: bladeGeometry(),
      seed: new IcosahedronGeometry(1, 1),
      sky: new SphereGeometry(1, 24, 12),
    },
    materials: {
      /** Causeway stone and grey-box places: matte midnight, faceted. */
      stone,
      /** Lighter top faces and set stones. */
      stoneLight: new MeshLambertMaterial({ color: PALETTE.midnight400, flatShading: true }),
      /** Causeway slabs: per-vertex colour (lighter top face, darker underside: baked fake AO). */
      causeway: new MeshLambertMaterial({ vertexColors: true, flatShading: true }),
      blade: new MeshLambertMaterial({ color: PALETTE.blade, flatShading: true }),
      /** Scaffolding and rims: thin, unlit cobalt. */
      cobalt: new MeshBasicMaterial({ color: PALETTE.cobalt }),
      /** Warm-white openings (CREATIVE-DIRECTION 6.5). */
      haze: new MeshBasicMaterial({ color: PALETTE.warmWhite, alphaMap: radial, transparent: true, opacity: 0.32, depthWrite: false }),
      fogSheet: new MeshBasicMaterial({ color: PALETTE.cobalt300, alphaMap: fog, transparent: true, opacity: 0.11, depthWrite: false }),
      sky: skyMaterial(),
      /** The seed: an emissive point, a signal40 halo, and the brief rim on what it touches. */
      seed: new MeshBasicMaterial({ color: PALETTE.signal, fog: false, transparent: true }),
      seedHalo: new SpriteMaterial({ color: PALETTE.signal, map: radial, transparent: true, opacity: 0.4, depthWrite: false, fog: false }),
      seedTouch: new MeshBasicMaterial({ color: PALETTE.signal, fog: false, transparent: true, opacity: 0, depthWrite: false }),
    },
  };
}

export type WorldMaterials = ReturnType<typeof create>;
let shared: WorldMaterials | null = null;

/**
 * The shared material registry (BLUEPRINT 5.3), created once. Pass its materials and geometries with
 * `dispose={null}` so unmounting a place keeps them; the world disposes them all when it unmounts.
 */
export function worldMaterials(): WorldMaterials {
  shared ??= create();
  return shared;
}

/** Disposes every shared material, texture and geometry. Called by WorldCanvas on unmount. */
export function disposeWorldMaterials(): void {
  if (!shared) return;
  for (const m of Object.values(shared.materials)) m?.dispose();
  for (const t of Object.values(shared.textures)) t.dispose();
  for (const g of Object.values(shared.geometries)) g.dispose();
  shared = null;
}

/** Stone materials for the grey-box places (03-05): the same registry, so the path reads as one world. */
export function greyMaterials() {
  const { stone, stoneLight, cobalt } = worldMaterials().materials;
  return { stone, stoneLight, cobalt };
}
