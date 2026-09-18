/**
 * 🌌 Universal WebGL2 & WebGL1 Shader Runner & Live Compiler
 * Automatically switches between WebGL2 (#version 300 es) and WebGL1, binding standard uniforms.
 */

class ShaderEngine {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.options = Object.assign({
      pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
      autoStart: true,
      onFpsUpdate: null,
      onError: null,
      onCompileSuccess: null
    }, options);

    // Try WebGL2 first, then WebGL1
    this.gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: true }) ||
              canvas.getContext('webgl', { preserveDrawingBuffer: true, antialias: true }) ||
              canvas.getContext('experimental-webgl');
    
    this.isWebGL2 = !!(window.WebGL2RenderingContext && this.gl instanceof window.WebGL2RenderingContext);

    if (!this.gl) {
      console.error('WebGL not supported');
      return;
    }

    this.program = null;
    this.vertShader = null;
    this.fragShader = null;
    this.quadBuffer = null;
    this.attribPos = -1;

    this.uniforms = {};

    this.isRunning = false;
    this.startTime = performance.now();
    this.elapsedOffset = 0;
    this.speed = 1.0;
    this.intensity = 1.0;
    this.mouse = [0.5, 0.5];
    this.reqId = null;

    this.frameCount = 0;
    this.lastFpsUpdate = performance.now();
    this.currentFps = 60;

    this.initBuffers();
    this.setupEvents();
  }

  initBuffers() {
    const gl = this.gl;
    const vertices = new Float32Array([
      -1, -1,
       1, -1,
      -1,  1,
      -1,  1,
       1, -1,
       1,  1
    ]);
    this.quadBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

    // Create a 64x64 default gradient/noise texture for sampler2D uniforms
    this.defaultTexture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.defaultTexture);
    const texData = new Uint8Array(64 * 64 * 4);
    for (let i = 0; i < 64 * 64; i++) {
      const x = i % 64, y = Math.floor(i / 64);
      texData[i * 4] = Math.floor((x / 64) * 255);
      texData[i * 4 + 1] = Math.floor((y / 64) * 255);
      texData[i * 4 + 2] = Math.floor(((x + y) / 128) * 255);
      texData[i * 4 + 3] = 255;
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 64, 64, 0, gl.RGBA, gl.UNSIGNED_BYTE, texData);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
  }

  setupEvents() {
    const updateMouse = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = 1.0 - (e.clientY - rect.top) / rect.height;
      this.mouse = [Math.max(0, Math.min(1, x)), Math.max(0, Math.min(1, y))];
    };

    this.canvas.addEventListener('mousemove', updateMouse);
    this.canvas.addEventListener('touchmove', (e) => {
      if (e.touches.length > 0) updateMouse(e.touches[0]);
    }, { passive: true });
  }

  compile(fragCode) {
    const gl = this.gl;
    if (!gl) return { success: false, error: 'WebGL context not available' };

    const wasRunning = this.isRunning;
    let code = fragCode.trim();
    const isV300 = code.startsWith('#version 300 es') || code.includes('out vec4 fragColor');

    // Create appropriate vertex shader
    if (this.vertShader) gl.deleteShader(this.vertShader);
    const vs = gl.createShader(gl.VERTEX_SHADER);
    if (isV300 && this.isWebGL2) {
      gl.shaderSource(vs, `#version 300 es\nin vec2 a_position;\nout vec2 v_uv;\nout float v_depth;\nvoid main() {\n  v_uv = a_position * 0.5 + 0.5;\n  v_depth = length(a_position) * 0.5;\n  gl_Position = vec4(a_position, 0.0, 1.0);\n}`);
    } else {
      gl.shaderSource(vs, `attribute vec2 a_position;\nvarying vec2 v_uv;\nvarying float v_depth;\nvoid main() {\n  v_uv = a_position * 0.5 + 0.5;\n  v_depth = length(a_position) * 0.5;\n  gl_Position = vec4(a_position, 0.0, 1.0);\n}`);
    }
    gl.compileShader(vs);
    if (!gl.getShaderParameter(vs, gl.COMPILE_STATUS)) {
      return { success: false, error: 'Vertex shader failed: ' + gl.getShaderInfoLog(vs) };
    }
    this.vertShader = vs;

    // Fragment Shader
    if (!isV300 && !code.includes('precision highp float') && !code.includes('precision mediump float')) {
      code = 'precision highp float;\n' + code;
    }

    const fs = gl.createShader(gl.FRAGMENT_SHADER);
    gl.shaderSource(fs, code);
    gl.compileShader(fs);

    if (!gl.getShaderParameter(fs, gl.COMPILE_STATUS)) {
      const infoLog = gl.getShaderInfoLog(fs);
      const parsed = this.parseShaderError(infoLog);
      gl.deleteShader(fs);
      if (this.options.onError) this.options.onError(parsed);
      return { success: false, error: infoLog, parsedError: parsed };
    }

    // Program
    const prog = gl.createProgram();
    gl.attachShader(prog, this.vertShader);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);

    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      const linkLog = gl.getProgramInfoLog(prog);
      gl.deleteShader(fs);
      gl.deleteProgram(prog);
      if (this.options.onError) this.options.onError({ message: linkLog, line: 0 });
      return { success: false, error: linkLog };
    }

    if (this.fragShader) gl.deleteShader(this.fragShader);
    if (this.program) gl.deleteProgram(this.program);

    this.program = prog;
    this.fragShader = fs;

    this.attribPos = gl.getAttribLocation(prog, 'a_position');
    if (this.attribPos === -1) {
      this.attribPos = gl.getAttribLocation(prog, 'p');
    }

    this.uniforms = {
      u_time: gl.getUniformLocation(prog, 'u_time') || gl.getUniformLocation(prog, 'iTime') || gl.getUniformLocation(prog, 't') || gl.getUniformLocation(prog, 'time'),
      u_resolution: gl.getUniformLocation(prog, 'u_resolution') || gl.getUniformLocation(prog, 'iResolution') || gl.getUniformLocation(prog, 'res') || gl.getUniformLocation(prog, 'resolution'),
      iTime: gl.getUniformLocation(prog, 'iTime'),
      iResolution: gl.getUniformLocation(prog, 'iResolution'),
      u_mouse: gl.getUniformLocation(prog, 'u_mouse') || gl.getUniformLocation(prog, 'mouse') || gl.getUniformLocation(prog, 'iMouse'),
      u_bpm: gl.getUniformLocation(prog, 'u_bpm'),
      u_bass: gl.getUniformLocation(prog, 'u_bass'),
      u_mid: gl.getUniformLocation(prog, 'u_mid'),
      u_treble: gl.getUniformLocation(prog, 'u_treble'),
      u_intensity: gl.getUniformLocation(prog, 'u_intensity') || gl.getUniformLocation(prog, 'intensity') || gl.getUniformLocation(prog, 'u_glow') || gl.getUniformLocation(prog, 'glow'),
      u_speed: gl.getUniformLocation(prog, 'u_speed') || gl.getUniformLocation(prog, 'speed'),
      u_seed: gl.getUniformLocation(prog, 'u_seed')
    };

    if (this.options.onCompileSuccess) this.options.onCompileSuccess();

    this.resize();

    if (wasRunning || this.options.autoStart) {
      this.start();
    } else {
      this.renderFrame(this.getElapsedSeconds());
    }

    return { success: true };
  }

  parseShaderError(log) {
    const match = log.match(/ERROR:\s*\d+:(\d+):/i) || log.match(/(\d+):(\d+):/);
    const line = match ? parseInt(match[1] || match[2], 10) : 0;
    return { message: log, line: line };
  }

  resize() {
    if (!this.canvas || !this.gl) return;
    const pr = this.options.pixelRatio;
    const displayWidth = Math.floor(this.canvas.clientWidth * pr);
    const displayHeight = Math.floor(this.canvas.clientHeight * pr);

    if (this.canvas.width !== displayWidth || this.canvas.height !== displayHeight) {
      this.canvas.width = Math.max(1, displayWidth);
      this.canvas.height = Math.max(1, displayHeight);
      this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    }
  }

  getElapsedSeconds() {
    if (!this.isRunning) return this.elapsedOffset;
    const now = performance.now();
    return this.elapsedOffset + ((now - this.startTime) / 1000.0) * this.speed;
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.startTime = performance.now();
    const loop = (timestamp) => {
      if (!this.isRunning) return;
      this.resize();
      const elapsed = this.getElapsedSeconds();
      this.renderFrame(elapsed);

      this.frameCount++;
      if (timestamp - this.lastFpsUpdate >= 500) {
        this.currentFps = Math.round((this.frameCount * 1000) / (timestamp - this.lastFpsUpdate));
        this.frameCount = 0;
        this.lastFpsUpdate = timestamp;
        if (this.options.onFpsUpdate) this.options.onFpsUpdate(this.currentFps);
      }

      this.reqId = requestAnimationFrame(loop);
    };
    this.reqId = requestAnimationFrame(loop);
  }

  pause() {
    if (!this.isRunning) return;
    this.isRunning = false;
    if (this.reqId) cancelAnimationFrame(this.reqId);
    this.elapsedOffset = this.getElapsedSeconds();
  }

  togglePlay() {
    if (this.isRunning) this.pause();
    else this.start();
    return this.isRunning;
  }

  resetTime() {
    this.startTime = performance.now();
    this.elapsedOffset = 0;
    this.renderFrame(0);
  }

  setSpeed(val) {
    const current = this.getElapsedSeconds();
    this.elapsedOffset = current;
    this.startTime = performance.now();
    this.speed = Math.max(0.0, parseFloat(val) || 1.0);
  }

  setIntensity(val) {
    this.intensity = Math.max(0.1, parseFloat(val) || 1.0);
    if (this.canvas) {
      const v = this.intensity;
      const b = 0.5 + v * 0.5;
      const c = 0.85 + v * 0.15;
      const glowPx = Math.max(0, (v - 1.0) * 14.0);
      this.canvas.style.filter = `brightness(${b.toFixed(2)}) contrast(${c.toFixed(2)}) drop-shadow(0 0 ${glowPx.toFixed(1)}px rgba(56, 189, 248, 0.45))`;
    }
  }

  renderFrame(t) {
    const gl = this.gl;
    if (!gl || !this.program) return;

    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.useProgram(this.program);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer);
    if (this.attribPos !== -1) {
      gl.enableVertexAttribArray(this.attribPos);
      gl.vertexAttribPointer(this.attribPos, 2, gl.FLOAT, false, 0, 0);
    }

    // Bind default texture to unit 0
    if (this.defaultTexture) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.defaultTexture);
      const s1 = gl.getUniformLocation(this.program, 'u_depthTex');
      if (s1) gl.uniform1i(s1, 0);
      const s2 = gl.getUniformLocation(this.program, 'iChannel0');
      if (s2) gl.uniform1i(s2, 0);
      const s3 = gl.getUniformLocation(this.program, 'texture');
      if (s3) gl.uniform1i(s3, 0);
      const s4 = gl.getUniformLocation(this.program, 'simulationTexture');
      if (s4) gl.uniform1i(s4, 0);
    }

    // Set default vibrant colors for colorA/B/C uniforms
    const uColorA = gl.getUniformLocation(this.program, 'u_colorA');
    if (uColorA) gl.uniform3f(uColorA, 0.5, 0.5, 0.5);
    const uColorB = gl.getUniformLocation(this.program, 'u_colorB');
    if (uColorB) gl.uniform3f(uColorB, 0.5, 0.5, 0.5);
    const uColorC = gl.getUniformLocation(this.program, 'u_colorC');
    if (uColorC) gl.uniform3f(uColorC, 0.2, 0.8, 1.0);

    if (this.uniforms.iResolution) gl.uniform2f(this.uniforms.iResolution, this.canvas.width, this.canvas.height);
    if (this.uniforms.u_resolution) gl.uniform2f(this.uniforms.u_resolution, this.canvas.width, this.canvas.height);

    if (this.uniforms.u_time) gl.uniform1f(this.uniforms.u_time, t);
    if (this.uniforms.iTime) gl.uniform1f(this.uniforms.iTime, t);
    if (this.uniforms.u_mouse) gl.uniform2f(this.uniforms.u_mouse, this.mouse[0], this.mouse[1]);
    if (this.uniforms.u_bpm) gl.uniform1f(this.uniforms.u_bpm, 120.0);
    if (this.uniforms.u_bass) gl.uniform1f(this.uniforms.u_bass, 0.5 + 0.5 * Math.sin(t * 3.0));
    if (this.uniforms.u_mid) gl.uniform1f(this.uniforms.u_mid, 0.5 + 0.5 * Math.sin(t * 5.0));
    if (this.uniforms.u_treble) gl.uniform1f(this.uniforms.u_treble, 0.5 + 0.5 * Math.sin(t * 7.0));
    if (this.uniforms.u_intensity) gl.uniform1f(this.uniforms.u_intensity, this.intensity);
    if (this.uniforms.u_speed) gl.uniform1f(this.uniforms.u_speed, this.speed);
    if (this.uniforms.u_seed) gl.uniform1f(this.uniforms.u_seed, 42.0);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  captureScreenshot(filename = 'shader-capture.png') {
    if (!this.canvas) return;
    const dataUrl = this.canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.download = filename;
    a.href = dataUrl;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  destroy() {
    this.pause();
    const gl = this.gl;
    if (gl) {
      if (this.vertShader) gl.deleteShader(this.vertShader);
      if (this.fragShader) gl.deleteShader(this.fragShader);
      if (this.program) gl.deleteProgram(this.program);
      if (this.quadBuffer) gl.deleteBuffer(this.quadBuffer);
    }
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ShaderEngine };
}
