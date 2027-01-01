"use client";

// The hero's background: one sheet of cells, soft like cloth. It lies flat and dark behind the words and folds towards the edges.
// It settles into its folds once on load, then only lifts under the pointer. Nothing loops. Without WebGL the hero is plain navy.
import { useEffect, useRef } from "react";

const vertex = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
const fragment = `
#extension GL_OES_standard_derivatives : enable
precision highp float;
uniform vec2 size; uniform float ratio, settle, lift; uniform vec2 at;
float hash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.);}
// 0 behind the words, 1 at the edges. A phone has no room beside the words, so there it folds above and below.
float away(vec2 p){vec2 u=(p/size-.5)*2.;return size.x<760.?smoothstep(.62,1.05,abs(u.y)):smoothstep(.5,1.02,length(u*vec2(1.,.82)));}
float height(vec2 p){
  vec2 q=(p-size*.5)/170.;
  float f=sin(q.x*1.25+q.y*.8+1.2*sin(q.y*.5+.6)+.9)+.5*sin(q.x*-.8+q.y*1.3+1.1*sin(q.x*.55))+.22*sin(q.x*2.6+q.y*1.2+1.7);
  float d=length(p-at)/150.;
  return f*away(p)*settle+lift*.9*exp(-d*d);
}
void main(){
  vec2 p=vec2(gl_FragCoord.x,size.y*ratio-gl_FragCoord.y)/ratio;
  float e=1.5,h=height(p);
  vec2 g=vec2(height(p+vec2(e,0.))-h,height(p+vec2(0.,e))-h)/e*105.;
  vec3 n=normalize(vec3(-g,1.));
  float light=dot(n,normalize(vec3(-.5,-.55,.8))),far=away(p);
  vec2 cell=vec2(size.x<760.?96.:136.,size.x<760.?40.:48.);
  vec2 q=(p-size*.5+g*20.+vec2(0.,h*16.))/cell,id=floor(q),in_=fract(q);
  vec3 deep=vec3(.035,.105,.235),base=vec3(.059,.157,.329),lit=vec3(.165,.385,.70),sky=vec3(.416,.624,.847);
  float s=clamp(light,0.,1.);
  vec3 c=mix(deep,base,smoothstep(.1,.62,s));
  c=mix(c,lit,smoothstep(.66,1.,s)*(far*settle*.95+lift*.35*exp(-dot(p-at,p-at)/32000.)));
  c=mix(c,sky,smoothstep(.9,1.,s)*far*settle*.35);
  float r=hash(id+vec2(41.,17.));
  c=mix(c,sky,step(.84,r)*.20*far);
  vec2 w=fwidth(q),edge=min(in_,1.-in_)/max(w,vec2(1e-4));
  float line=1.-smoothstep(.0,1.1,min(edge.x,edge.y));
  c=mix(c,sky,line*(.03+.5*far*(.35+.65*s)));
  gl_FragColor=vec4(c,1.);
}`;

export function CellField() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!,
      box = canvas.parentElement!,
      gl = canvas.getContext("webgl", { antialias: false, alpha: false });
    if (!gl || !gl.getExtension("OES_standard_derivatives")) {
      canvas.style.display = "none";
      return;
    }
    const program = gl.createProgram()!;
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      canvas.style.display = "none";
      return;
    }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.bindAttribLocation(program, 0, "a");
    gl.vertexAttribPointer(gl.getAttribLocation(program, "a"), 2, gl.FLOAT, false, 0, 0);
    const u = (name: string) => gl.getUniformLocation(program, name);
    const at = {
      size: u("size"),
      ratio: u("ratio"),
      settle: u("settle"),
      lift: u("lift"),
      at: u("at"),
    };
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0,
      last = 0,
      settle = still ? 1 : 0,
      lift = 0,
      up = 0,
      x = 0,
      y = 0,
      toX = 0,
      toY = 0;
    const draw = (now: number) => {
      frame = 0;
      const dt = Math.min(50, last ? now - last : 16);
      last = now;
      const near = (v: number, to: number, ms: number) => {
        const next = to + (v - to) * Math.exp(-dt / ms);
        return Math.abs(next - to) < 0.002 ? to : next;
      };
      settle = near(settle, 1, 420);
      lift = near(lift, up, 220);
      x = near(x, toX, 90);
      y = near(y, toY, 90);
      gl.uniform1f(at.settle, settle);
      gl.uniform1f(at.lift, lift);
      gl.uniform2f(at.at, x, y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (settle !== 1 || lift !== up || x !== toX || y !== toY) ask();
      else last = 0;
    };
    const ask = () => {
      frame ||= requestAnimationFrame(draw);
    };
    const sized = new ResizeObserver(() => {
      const w = box.clientWidth,
        h = box.clientHeight,
        ratio = Math.min(1.5, devicePixelRatio || 1);
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(at.size, w, h);
      gl.uniform1f(at.ratio, ratio);
      cancelAnimationFrame(frame);
      draw(performance.now());
    });
    sized.observe(box);
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || still) return;
      const r = box.getBoundingClientRect();
      toX = e.clientX - r.left;
      toY = e.clientY - r.top;
      if (lift === 0) {
        x = toX;
        y = toY;
      }
      up = 1;
      ask();
    };
    const leave = () => {
      if (up) {
        up = 0;
        ask();
      }
    };
    box.addEventListener("pointermove", move);
    box.addEventListener("pointerleave", leave);
    addEventListener("scroll", leave, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      sized.disconnect();
      box.removeEventListener("pointermove", move);
      box.removeEventListener("pointerleave", leave);
      removeEventListener("scroll", leave);
    };
  }, []);
  return <canvas ref={ref} aria-hidden="true" className="field" />;
}
