// Copie de .claude/skills/pellicule-argentique/scripts/film.frag, avec une épaule dans les hautes lumières :
// sans elle, une peau claire sortait à 255 dans le rouge, donc jaune et sans relief. Compresser les canaux un par un
// grise la peau, les compresser ensemble jaunit les ciels : on prend la moyenne des deux. Même calcul dans repli.ts.
export const FRAG = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 outColor;
uniform sampler2D uSrc;    // photo d'origine
uniform sampler2D uBlur;   // même photo réduite à 1/16 puis relue en LINEAR (flou gratuit, sans ctx.filter)
uniform vec2 uRes; uniform float uSeed;
uniform float uExposure, uContrast, uFade, uSaturation, uTemp, uTint;
uniform vec3 uShadowTone, uHighTone; uniform float uSplit, uMono;
uniform float uGrain, uGrainSize, uGrainChroma, uHalation, uBloom, uVignette, uLeak, uDust;

float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
// Deux tailles de cristaux, centrées sur 0
float grain(vec2 px, float s){ vec2 p=px/s; return (vnoise(p+uSeed)*.65+vnoise(p*2.1+uSeed*1.7+19.)*.35-.5)*2.; }
// au-delà de 0,7 la clarté ralentit, et atteint 1 pour une valeur de 1,35
vec3 pente(vec3 c){ return mix(c, .7+.3*min(vec3(1.),(1.-exp(-(c-.7)/.3))/.8854), step(.7,c)); }
vec3 epaule(vec3 c){ float m=max(c.r,max(c.g,c.b)); return m<.7 ? c : mix(pente(c), c*pente(vec3(m)).r/m, .5); }
float luma(vec3 c){ return dot(c,vec3(.2126,.7152,.0722)); }

void main(){
  vec2 px=vUv*uRes; float k=uRes.x/1200.;            // k : le grain garde la même taille relative à l'export
  vec3 c=texture(uSrc,vUv).rgb, b=texture(uBlur,vUv).rgb;
  // halation : les hautes lumières bavent en rouge-orangé ; bloom : elles bavent en blanc
  float hot=smoothstep(.62,1.,luma(b));
  c+=vec3(1.,.32,.10)*hot*uHalation*(1.-c);
  c=mix(c,1.-(1.-c)*(1.-b*hot),uBloom);
  c*=exp2(uExposure);
  c*=vec3(1.+uTemp*.12, 1.-uTint*.06, 1.-uTemp*.14);
  // courbe en S puis noirs relevés
  c=max(c,0.); vec3 s=mix(c*c*(3.-2.*c), c, step(1.,c)); c=mix(c,s,uContrast);
  float l=luma(c); c=mix(vec3(l),c,uSaturation*(1.-uMono));
  // virage partiel : une teinte dans les ombres, une autre dans les lumières
  l=uMono>.5 ? pente(vec3(l)).r : min(l,1.); vec3 tone=mix(uShadowTone,uHighTone,smoothstep(.0,1.,l));
  c=mix(c, uMono>.5 ? mix(uShadowTone,uHighTone,l) : c*(.50+1.05*tone), uSplit); c=epaule(c);
  c=uFade*.24*mix(vec3(1.),uShadowTone*1.7,.6*(1.-uMono))+c*(1.-uFade*.27);
  // vignettage
  vec2 v=(vUv-.5)*vec2(1.,uRes.y/uRes.x*1.15); c*=1.-uVignette*smoothstep(.18,.78,length(v)*1.25);
  // fuite de lumière, bord choisi par la graine
  float side=step(.5,hash(vec2(uSeed,3.))); float d=mix(vUv.x,1.-vUv.x,side);
  float leak=smoothstep(.42,0.,d+.22*vnoise(vec2(vUv.y*2.4,uSeed))-.10);
  c=1.-(1.-c)*(1.-vec3(1.,.42,.12)*leak*uLeak);
  // grain : fort dans les demi-tons, discret dans les blancs
  l=luma(c); float w=mix(.35,1.,smoothstep(0.,.35,l))*mix(1.,.30,smoothstep(.55,1.,l));
  float gs=uGrainSize*k; float g=grain(px,gs);
  vec3 gc=vec3(g,grain(px+311.,gs),grain(px+727.,gs));
  c+=mix(vec3(g),gc,uGrainChroma)*uGrain*w*mix(.3,1.,min(1.,gs));   // grain plus fin qu'un pixel : il se moyenne, donc s'adoucit
  // poussières claires et sombres
  vec2 cell=floor(px/(40.*k)); float r=hash(cell+uSeed*7.);
  if(r>1.-uDust*.10){ vec2 q=fract(px/(40.*k))-vec2(hash(cell+1.7),hash(cell+4.2))*.8-.1;
    float m=smoothstep(.075,.03,length(q*vec2(1.,1.+2.*hash(cell+9.)))); c=mix(c,vec3(hash(cell+5.)>.4?.95:.06),m*.8); }
  outColor=vec4(clamp(c,0.,1.),1.);
}
`;
