import { useEffect, useRef } from 'react';

// Fragment-shader backdrops, so there are no stock photos to licence or load.
const HEAD = `precision mediump float; uniform vec2 r; uniform float t;
float h(float x){return fract(sin(x*127.1)*43758.5453);}
float n(float x){float i=floor(x),f=fract(x);return mix(h(i),h(i+1.),f*f*(3.-2.*f));}`;
const SCENES = {
  // Monsoon-evening Sahyadri hills over a lake
  hills: `void main(){vec2 u=gl_FragCoord.xy/r; float a=r.x/r.y; float horizon=.36; bool water=u.y<horizon;
    vec2 p=u; if(water){p.y=horizon+(horizon-u.y)*1.1; p.x+=sin(u.y*190.+t*1.6)*.004*(1.+(horizon-u.y)*8.);}
    vec3 c=mix(vec3(1.,.62,.38),vec3(.24,.16,.52),smoothstep(.34,1.,p.y));
    c+=vec3(1.,.8,.4)*(smoothstep(.092,.086,length((p-vec2(.74,.66))*vec2(a,1.)))+.25*smoothstep(.45,0.,length((p-vec2(.74,.66))*vec2(a,1.))));
    for(int i=0;i<4;i++){float k=float(i); float x=p.x*a*(2.2+k*.9)+k*17.+t*.004*(k+1.);
      float ridge=horizon+.29-k*.072+(n(x)*.16+n(x*3.1)*.05+n(x*11.)*.012)-.08;
      vec3 col=mix(vec3(.66,.35,.55),vec3(.07,.15,.22),k/3.);
      c=mix(c,col+vec3(.16,.08,.1)*smoothstep(ridge-.2,horizon-.05,p.y)*(1.-k/3.),step(p.y,ridge));}
    if(water){c=c*.68+vec3(.02,.07,.12); c+=vec3(1.,.75,.45)*pow(max(0.,sin(u.y*420.+t*2.+sin(u.x*40.))),18.)*smoothstep(.22,0.,abs(u.x-.74))*.6;}
    gl_FragColor=vec4(c,1.);}`,
  // Liquid silk
  silk: `void main(){vec2 p=gl_FragCoord.xy/r.y*2.;
    for(int i=1;i<4;i++){float k=float(i); p+=vec2(.6/k*sin(k*p.y+t*.35),.5/k*cos(k*p.x+t*.3));}
    float v=.5+.5*sin(p.x+p.y);
    vec3 c=mix(vec3(.92,.22,.28),vec3(1.,.55,.12),v); c+=pow(v,6.)*.28;
    gl_FragColor=vec4(c,1.);}`,
};

export default function Sky({ scene = 'hills' }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current, gl = cv.getContext('webgl');
    if (!gl) return;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(prog, s); };
    const prog = gl.createProgram();
    sh(gl.VERTEX_SHADER, 'attribute vec2 p; void main(){gl_Position=vec4(p,0.,1.);}');
    sh(gl.FRAGMENT_SHADER, HEAD + SCENES[scene]);
    gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const R = gl.getUniformLocation(prog, 'r'), T = gl.getUniformLocation(prog, 't');
    let raf, visible = true, last = 0;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting)); io.observe(cv);
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const draw = (ms) => {
      raf = requestAnimationFrame(draw);
      if (!visible || ms - last < 32 || (still && last)) return; // ~30fps is plenty for a backdrop
      last = ms;
      const w = Math.round(cv.clientWidth * 0.75), h = Math.round(cv.clientHeight * 0.75);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
      gl.uniform2f(R, w, h); gl.uniform1f(T, ms / 1000); gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, [scene]);
  return <canvas ref={ref} className="sky" aria-hidden="true" />;
}
