import { useEffect, useRef } from "react";

export interface AtlasDeepSkyProps {
  zoom: number;
  offsetX: number;
  offsetY: number;
  reducedMotion: boolean;
}

const VERT = `
attribute vec2 a_position;
varying vec2 v_uv;

void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const FRAG = `
precision highp float;

varying vec2 v_uv;

uniform vec2 u_resolution;
uniform vec2 u_offset;
uniform float u_zoom;
uniform float u_time;
uniform float u_motion;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float value = 0.0;
  float amp = 0.5;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 5; i++) {
    value += amp * noise(p);
    p = rot * p * 2.03 + 17.13;
    amp *= 0.5;
  }
  return value;
}

float starLayer(vec2 uv, float scale, float threshold, float radius, vec2 drift) {
  vec2 p = uv * scale + drift;
  vec2 cell = floor(p);
  vec2 local = fract(p) - 0.5;
  float seed = hash21(cell);
  if (seed < threshold) return 0.0;

  vec2 jitter = vec2(hash21(cell + 2.1), hash21(cell + 7.7)) - 0.5;
  float dist = length(local - jitter * 0.45);
  float core = smoothstep(radius, 0.0, dist);
  float halo = smoothstep(radius * 4.0, 0.0, dist) * 0.18;

  float twinkle = 0.82 + 0.18 * sin(
    (u_time * u_motion) * (0.8 + seed * 1.8) + seed * 24.0
  );
  return (core + halo) * twinkle;
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 uv = (frag - 0.5 * u_resolution.xy) / max(u_resolution.y, 1.0);

  float cameraScale = mix(0.82, 1.18, clamp((u_zoom - 0.6) / 4.0, 0.0, 1.0));
  vec2 camera = u_offset / max(u_resolution.xy, vec2(1.0));

  vec2 deepUv = uv * cameraScale + camera * 0.10;
  vec2 midUv = uv * cameraScale + camera * 0.18;
  vec2 nearUv = uv * cameraScale + camera * 0.30;

  float n1 = fbm(deepUv * 1.35 + vec2(-1.8, 0.5));
  float n2 = fbm(deepUv * 2.4 + vec2(3.1, -2.2));
  float nebula = smoothstep(0.48, 0.78, n1 * 0.75 + n2 * 0.35);

  vec3 deep = vec3(0.004, 0.008, 0.018);
  vec3 blue = vec3(0.035, 0.10, 0.18);
  vec3 violet = vec3(0.11, 0.035, 0.17);
  vec3 cyan = vec3(0.01, 0.20, 0.22);

  vec3 color = deep;
  color += blue * nebula * 0.46;
  color += violet * smoothstep(0.56, 0.84, n2) * 0.34;
  color += cyan * smoothstep(0.68, 0.90, n1) * 0.18;

  float s0 = starLayer(deepUv, 92.0, 0.985, 0.055, camera * 0.10);
  float s1 = starLayer(midUv, 58.0, 0.978, 0.070, camera * 0.16);
  float s2 = starLayer(nearUv, 34.0, 0.970, 0.085, camera * 0.24);

  vec3 starCold = vec3(0.72, 0.88, 1.0);
  vec3 starWarm = vec3(1.0, 0.86, 0.66);
  color += starCold * (s0 * 0.65 + s1 * 0.82);
  color += mix(starCold, starWarm, 0.38) * s2 * 1.18;

  float vignette = smoothstep(1.08, 0.22, length(uv * vec2(0.95, 1.08)));
  color *= 0.72 + vignette * 0.40;

  gl_FragColor = vec4(color, 1.0);
}
`;

function shader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader {
  const out = gl.createShader(type);
  if (!out) throw new Error("Unable to create Atlas sky shader");
  gl.shaderSource(out, source);
  gl.compileShader(out);
  if (!gl.getShaderParameter(out, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(out) ?? "unknown shader compile error";
    gl.deleteShader(out);
    throw new Error(info);
  }
  return out;
}

export function AtlasDeepSky({
  zoom,
  offsetX,
  offsetY,
  reducedMotion,
}: AtlasDeepSkyProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const state = useRef({ zoom, offsetX, offsetY, reducedMotion });
  state.current = { zoom, offsetX, offsetY, reducedMotion };

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "high-performance",
      preserveDrawingBuffer: false,
    });

    if (!gl) return;

    const vert = shader(gl, gl.VERTEX_SHADER, VERT);
    const frag = shader(gl, gl.FRAGMENT_SHADER, FRAG);
    const program = gl.createProgram();
    if (!program) return;

    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program) ?? "Atlas sky link failed");
    }

    gl.useProgram(program);

    const position = gl.getAttribLocation(program, "a_position");
    const resolution = gl.getUniformLocation(program, "u_resolution");
    const offset = gl.getUniformLocation(program, "u_offset");
    const zoomUniform = gl.getUniformLocation(program, "u_zoom");
    const timeUniform = gl.getUniformLocation(program, "u_time");
    const motionUniform = gl.getUniformLocation(program, "u_motion");

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW,
    );
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    let raf = 0;
    const started = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width * dpr));
      const height = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
    };

    const draw = (now: number) => {
      resize();
      const current = state.current;
      gl.useProgram(program);
      gl.uniform2f(resolution, canvas.width, canvas.height);
      gl.uniform2f(offset, current.offsetX, current.offsetY);
      gl.uniform1f(zoomUniform, current.zoom);
      gl.uniform1f(timeUniform, (now - started) / 1000);
      gl.uniform1f(motionUniform, current.reducedMotion ? 0 : 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      raf = window.requestAnimationFrame(draw);
    };

    raf = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(raf);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vert);
      gl.deleteShader(frag);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      data-testid="atlas-deep-sky"
      className="absolute inset-0 h-full w-full"
    />
  );
}
