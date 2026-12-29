// Copy of .claude/skills/film-rendering/scripts/film.frag, with a shoulder in the highlights:
// without it, fair skin came out at 255 in the red, so yellow and flat. Compressing the channels one by one
// greys the skin, compressing them together yellows the skies: we take the average of both. Same computation in fallback.ts.
export const FRAG = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 outColor;
uniform sampler2D uSrc;    // original photo
uniform sampler2D uBlur;   // same photo reduced to 1/16 then read back in LINEAR (free blur, without ctx.filter)
uniform vec2 uRes; uniform float uSeed;
uniform float uExposure, uContrast, uFade, uSaturation, uTemp, uTint;
uniform vec3 uShadowTone, uHighTone; uniform float uSplit, uMono;
uniform float uGrain, uGrainSize, uGrainChroma, uHalation, uBloom, uVignette, uLeak, uDust;

float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
// Two crystal sizes, centred on 0
float grain(vec2 px, float s){ vec2 p=px/s; return (vnoise(p+uSeed)*.65+vnoise(p*2.1+uSeed*1.7+19.)*.35-.5)*2.; }
// above 0.7 the lightness slows down, and reaches 1 for a value of 1.35
vec3 slope(vec3 c){ return mix(c, .7+.3*min(vec3(1.),(1.-exp(-(c-.7)/.3))/.8854), step(.7,c)); }
vec3 shoulder(vec3 c){ float m=max(c.r,max(c.g,c.b)); return m<.7 ? c : mix(slope(c), c*slope(vec3(m)).r/m, .5); }
float luma(vec3 c){ return dot(c,vec3(.2126,.7152,.0722)); }

void main(){
  vec2 px=vUv*uRes; float k=uRes.x/1200.;            // k: the grain keeps the same relative size on export
  vec3 c=texture(uSrc,vUv).rgb, b=texture(uBlur,vUv).rgb;
  // halation: the highlights bleed in orange-red; bloom: they bleed in white
  float hot=smoothstep(.62,1.,luma(b));
  c+=vec3(1.,.32,.10)*hot*uHalation*(1.-c);
  c=mix(c,1.-(1.-c)*(1.-b*hot),uBloom);
  c*=exp2(uExposure);
  c*=vec3(1.+uTemp*.12, 1.-uTint*.06, 1.-uTemp*.14);
  // S-curve, then lifted blacks
  c=max(c,0.); vec3 s=mix(c*c*(3.-2.*c), c, step(1.,c)); c=mix(c,s,uContrast);
  float l=luma(c); c=mix(vec3(l),c,uSaturation*(1.-uMono));
  // split toning: one tint in the shadows, another in the highlights
  l=uMono>.5 ? slope(vec3(l)).r : min(l,1.); vec3 tone=mix(uShadowTone,uHighTone,smoothstep(.0,1.,l));
  c=mix(c, uMono>.5 ? mix(uShadowTone,uHighTone,l) : c*(.50+1.05*tone), uSplit); c=shoulder(c);
  c=uFade*.24*mix(vec3(1.),uShadowTone*1.7,.6*(1.-uMono))+c*(1.-uFade*.27);
  // vignetting
  vec2 v=(vUv-.5)*vec2(1.,uRes.y/uRes.x*1.15); c*=1.-uVignette*smoothstep(.18,.78,length(v)*1.25);
  // light leak, edge chosen by the seed
  float side=step(.5,hash(vec2(uSeed,3.))); float d=mix(vUv.x,1.-vUv.x,side);
  float leak=smoothstep(.42,0.,d+.22*vnoise(vec2(vUv.y*2.4,uSeed))-.10);
  c=1.-(1.-c)*(1.-vec3(1.,.42,.12)*leak*uLeak);
  // grain: strong in the midtones, discreet in the whites
  l=luma(c); float w=mix(.35,1.,smoothstep(0.,.35,l))*mix(1.,.30,smoothstep(.55,1.,l));
  float gs=uGrainSize*k; float g=grain(px,gs);
  vec3 gc=vec3(g,grain(px+311.,gs),grain(px+727.,gs));
  c+=mix(vec3(g),gc,uGrainChroma)*uGrain*w*mix(.3,1.,min(1.,gs));   // grain finer than a pixel: it averages out, so it softens
  // light and dark dust
  vec2 cell=floor(px/(40.*k)); float r=hash(cell+uSeed*7.);
  if(r>1.-uDust*.10){ vec2 q=fract(px/(40.*k))-vec2(hash(cell+1.7),hash(cell+4.2))*.8-.1;
    float m=smoothstep(.075,.03,length(q*vec2(1.,1.+2.*hash(cell+9.)))); c=mix(c,vec3(hash(cell+5.)>.4?.95:.06),m*.8); }
  outColor=vec4(clamp(c,0.,1.),1.);
}
`;
