// ---------------------------------------------------------------- the paint
// One material draws every piece. Each vertex says which surface it is, and
// the shader paints that surface from scratch: no image files anywhere.
const NOISE = `
float h11(float n){return fract(sin(n*127.1)*43758.5453);}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n+3.7));}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}
vec3 vor(vec2 p){vec2 i=floor(p),f=fract(p);float a=8.,b=8.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=h22(i+g);float d=length(g+o-f);if(d<a){b=a;a=d;id=o.x;}else b=min(b,d);}return vec3(a,b-a,id);}
`;
const U = { uTime: { value: 0 }, uNight: { value: 0.6 }, uWorld: { value: 0 }, uFog: { value: new THREE.Color() }, uHaze: { value: new THREE.Color() }, uFogD: { value: 0.012 }, uLook: { value: new THREE.Vector3() }, uSun: { value: new THREE.Color() } };
const POP_V = `
 float pt=uTime-aPop.w; float pk=pt<0.?0.:(pt<1.6?1.-exp(-6.5*pt)*cos(12.*pt):1.); float pw=pt<0.?0.:(pt<1.6?1.-exp(-9.*pt)*cos(9.*pt)*.5:1.);
 transformed=aPop.xyz+(transformed-aPop.xyz)*vec3(pw,pk,pw);
 if(abs(aInfo.z-5.)<.5||abs(aInfo.z-14.)<.5) transformed+=normal*sin(uTime*1.4+position.y*2.3+position.x*1.1+position.z*.9)*.009;`;
const SURFACE = `
 float m=floor(vInfo.z+.5),rn=vInfo.w; vec2 uv=vInfo.xy; vec3 a=pow(vCol,vec3(1.85)); vec3 emi=vec3(0.); float day=1.-uNight;
 vec3 N0=normalize(vWN); float brush=fbm(uv*vec2(5.,7.)+rn*31.);
 a*=.86+.28*brush;
 if(m==1.){ // stone courses
   vec2 q=uv*vec2(4.6,8.5); float row=floor(q.y); q.x+=h11(row)*7.; q.x+=.1*sin(q.y*2.); vec2 id=vec2(floor(q.x),row),f=fract(q); float e=min(min(f.x,1.-f.x)*1.6,min(f.y,1.-f.y)); float k=smoothstep(.02,.13,e); a*=mix(.55,1.,k)*(.78+.44*h21(id)); a+=a*.35*smoothstep(.6,.95,f.y)*k; }
 else if(m==2.){ vec3 v=vor(uv*3.1+fbm(uv*2.)*.7); a*=.6+.6*v.z; a*=.55+.45*smoothstep(0.,.13,v.y); float g=smoothstep(.055,.0,v.y)*smoothstep(.42,.75,vn(uv*.55+uTime*.06+3.)); emi+=vec3(1.,.27,.05)*g*(1.6+uNight*1.6); }
 else if(m==3.){ vec2 q=uv*vec2(2.4,3.3); vec2 id=floor(q),f=fract(q); float e=min(min(f.x,1.-f.x)*1.4,min(f.y,1.-f.y)); a*=.86+.26*h21(id+rn*7.); a*=mix(.55,1.,smoothstep(.0,.035,e)); a+=a*.25*smoothstep(.09,.03,e)*smoothstep(.02,.05,e); a*=1.-.35*smoothstep(.45,.9,vn(uv*vec2(9.,1.2)))*step(abs(N0.y),.5); }
 else if(m==4.){ vec2 q=uv*vec2(7.4,8.54); vec2 id=floor(q),f=fract(q); float w=step(.18,f.x)*step(f.x,.86)*step(.26,f.y)*step(f.y,.84); float r=h21(id+floor(rn*90.)); float on=step(r,.18+.5*uNight); vec3 lc=mix(vec3(1.,.72,.36),vec3(.35,.85,1.),step(.74,h21(id+3.1))); a*=mix(1.,.3,w); emi+=w*on*lc*(.25+1.5*uNight)*(.6+.8*h21(id+9.))*(.75+.25*step(.02,h21(id+floor(uTime*1.5))));}
 else if(m==5.){ vec3 v=vor(uv*5.2+rn*3.); a*=.8+.3*v.z; a=mix(a*.68,a,smoothstep(.0,.22,v.y)); a+=a*.3*smoothstep(.4,.05,v.x); float ve=smoothstep(.05,.0,abs(vn(uv*2.2+rn*9.)-.5)); a=mix(a,a*vec3(.78,.55,.85),ve*.55); emi+=pow(vCol,vec3(2.))*ve*uNight*.22*(.5+.5*sin(uTime*1.5-uv.y*6.)); }
 else if(m==6.){ vec2 q=uv*(abs(N0.y)>.7?vec2(2.2):vec2(4.88)); float c=mod(floor(q.x)+floor(q.y),2.); a=mix(a,mix(a*.42,vec3(.9,.86,.8),step(dot(a,vec3(.33)),.18)),c*.85); }
 else if(m==7.){ float s=step(.5,fract((abs(N0.y)>.7?uv.x+uv.y:uv.x*1.0)*5.)); a=mix(a,mix(vec3(.9,.86,.8),a*.4,step(.45,dot(a,vec3(.33)))),s*.8); }
 else if(m==8.){ vec2 q=vec2(atan(vPos.z-vPop.z,vPos.x-vPop.x)*3.2,uv.y); q=vec2(uv.x*7.,vPos.y*9.); float row=floor(q.y); q.x+=.5*mod(row,2.); vec2 f=fract(q); float e=length(vec2(f.x-.5,(f.y-1.)*.8)); a*=mix(.5,1.12,smoothstep(.95,.55,e))*(.8+.4*h21(vec2(floor(q.x),row))); }
 else if(m==9.){ float lit=smoothstep(rn*.75-.05,rn*.75+.15,uNight*1.15); vec2 q=clamp(uv,0.,1.); float in_=1.-.55*length(q-vec2(.5,.3)); float fl=.86+.14*sin(uTime*(5.+rn*7.)+rn*40.)*step(uWorld,.5); vec3 gl=pow(vCol,vec3(2.2)); a=mix(vec3(.05,.06,.09),gl*.4,.25)+.10*smoothstep(.02,.0,abs(fract(q.x-q.y*.6)-.5)-.09); emi+=gl*lit*in_*fl*2.5+gl*.10; a*=1.-lit*.7; }
 else if(m==10.){ float p=rn<.25?.85+.15*sin(uTime*3.+vPos.x*4.):(rn>.9?.25+.75*step(.5,fract(uTime*.6+vPos.x*.13)):.92+.08*sin(uTime*9.+vPos.z*9.)); vec3 gl=pow(vCol,vec3(2.2)); emi+=gl*(1.15+2.3*uNight)*p; a*=.3; }
 else if(m==11.){ vec3 gl=pow(vCol,vec3(2.2)); float s=.55+.45*sin(vPos.y*70.-uTime*5.); float gx=step(.72,h21(floor(vec2(uv.x*9.+vPos.x*2.,uv.y*16.-floor(uTime*3.)))+rn*9.)); float pic=smoothstep(.5,.35,length((uv-vec2(.5,.5+.12*sin(uTime*.7)))*vec2(1.,1.5)))*.7; if(s*.8+gx*.4<.42+.2*h21(gl_FragCoord.xy)) discard; vec3 two=mix(gl,gl.brg,.6*sin(uTime*.4+vPos.y*2.)+.3); emi+=two*(.5+1.4*uNight)*(s*.6+gx*.5+pic); a*=.1; }
 else if(m==12.){ vec2 q=uv-.5; vec3 v=normalize(uLook-vPos); vec2 l=vec2(dot(v,normalize(cross(vec3(0.,1.,0.),N0+vec3(.001,0.,.0)))),v.y)*.2; if(abs(N0.y)>.5) l=vec2(v.x,v.z)*.2; l*=1.; float d=length(q-l); float bl=smoothstep(.985,1.,sin(uTime*.7+rn*50.)); vec3 ir=pow(vCol,vec3(2.2)); a=mix(vec3(.92,.88,.84),ir*(.5+.8*vn(vec2(atan(q.y-l.y,q.x-l.x)*5.,d*9.))),smoothstep(.26,.24,d)); a=mix(a,vec3(.01),smoothstep(.115,.1,d)); a=mix(a,vec3(1.),smoothstep(.045,.03,length(q-l-vec2(-.07,.08)))); a=mix(a,vec3(.45,.2,.25),step(abs(q.y),2.)*bl); emi+=a*uNight*.5; }
 else if(m==13.){ vec2 q=gl_FragCoord.xy/260.; q+=vPos.xz*.05; float s=0.; for(int i=0;i<3;i++){vec2 g=floor(q*(9.+5.*float(i))),f=fract(q*(9.+5.*float(i)))-.5; float r=h21(g+float(i)*7.); s+=step(.86,r)*smoothstep(.16,.0,length(f+(h22(g)-.5)*.6))*(.5+.5*sin(uTime*2.+r*90.));} float n=fbm(q*2.+uTime*.05); a=vec3(0.); emi+=mix(vec3(.05,.02,.16),vec3(.45,.12,.5),n*n*1.6)+vec3(.95,.5,.3)*pow(fbm(q*1.4-uTime*.04+7.),4.)*2.+s*vec3(1.,.95,.8)*1.6; }
 else if(m==14.){ float f=pow(1.-abs(dot(normalize(cameraPosition-vPos),N0)),1.6); float an=atan(vPos.z-vPop.z,vPos.x-vPop.x); vec3 v=vor(vPos.xz*4.+vPos.y*2.); a*=.82+.3*vn(vec2(an*5.,vPos.y*3.)); a=mix(a,a*1.7+.08,smoothstep(.3,.18,v.x)*step(.35,v.z)); a+=(.5+.5*cos(6.28*(f*1.1+vec3(0.,.33,.67)+rn)))*f*.38; emi+=a*f*uNight*.3; }
 else if(m==15.){ vec2 q=uv; float tall=step(1.,length(dFdx(uv))*0.+(rn>.0?1.:1.)); vec2 g=vec2(1.,4.); if(abs(dot(N0,vec3(0.,1.,0.)))<.5){} vec2 c; vec3 gl=pow(vCol,vec3(2.2)); bool wide=fwidth(uv.x)<fwidth(uv.y); g=wide?vec2(4.,1.):vec2(1.,5.); c=q*g; vec2 id=floor(c),f=fract(c)-.5; float s=0.; for(int i=0;i<4;i++){float r=h21(id+rn*13.+float(i)*2.7); float r2=h21(id+rn*5.+float(i)*5.1); vec2 o=(vec2(r,r2)-.5)*.5; s=max(s,r>.5?smoothstep(.07,.04,abs(f.x-o.x))*step(abs(f.y),.34):smoothstep(.07,.04,abs(f.y-o.y))*step(abs(f.x),.34));} float ed=step(.93,max(abs(q.x-.5),abs(q.y-.5))*2.); float on=.75+.25*step(.04,h21(vec2(floor(uTime*8.),rn*99.))); a*=.12; emi+=gl*(s+ed*.8)*(.9+1.9*uNight)*on+gl*.06; }
 else if(m==16.){ vec2 q=vPos.xz; float t=uTime;
   if(uWorld<.5){ q+=vec2(fbm(q*.8+t*.05),fbm(q*.8+9.-t*.04))*1.3; vec3 v=vor(q*1.5+vec2(t*.07,0.)); float c=smoothstep(.02,.26,v.y); float h=fbm(q*2.+t*.1); a=vec3(.02); emi=mix(vec3(1.7,.75,.12),vec3(.75,.09,.01),c)*(1.-.62*c*h)*1.35; }
   else if(uWorld<1.5){ float r=vn(q*vec2(7.,7.)+vec2(t*.5,t*.3)),r2=vn(q*vec2(1.6,1.6)+r*.6); a=vec3(.008,.04,.06); emi=vec3(.02,.1,.14)+vec3(.05,.55,.7)*pow(r,5.)*1.4*(.3+uNight)+vec3(.95,.1,.45)*pow(r2,5.)*1.5*uNight; }
   else if(uWorld<2.5){ vec3 v=vor(q*1.7+vec2(sin(t*.3)*.3,t*.12)); a=pow(vCol,vec3(2.2))*.5; emi=pow(vCol,vec3(2.2))*(.25+.6*uNight)*(1.-v.x)+vec3(.9,1.,.6)*smoothstep(.09,.0,v.y)*.4*(.3+uNight)+vec3(1.,.4,.8)*pow(fbm(q*.9-t*.06),3.)*1.3; }
   else { vec2 g=vPos.xz*2.2; float s=0.; for(int i=0;i<2;i++){vec2 k=g*(1.5+float(i)*1.7)+vec2(t*.12,0.); float r=h21(floor(k)); s+=step(.8,r)*smoothstep(.2,.0,length(fract(k)-.5));} float n=fbm(q*.9+t*.08); a=vec3(0.); emi=mix(vec3(.09,.05,.32),vec3(.55,.25,.65),n*n*1.7)+s*vec3(1.,.93,.75)*1.5; } }
 else if(m==17.){ float n=vn(uv*22.),n2=fbm(uv*2.4); a*=.66+.5*n*n+.45*n2; if(uWorld>.5&&uWorld<1.5) a*=.85; emi+=(uWorld>1.5&&uWorld<2.5)?vec3(.2,1.,.75)*step(.93,h21(floor(uv*17.)))*uNight*(.5+.5*sin(uTime*2.+h21(floor(uv*17.))*400.))*.9:vec3(0.); if(uWorld<.5) emi+=vec3(1.,.3,.06)*step(.965,h21(floor(uv*15.)))*(.4+uNight)*(.5+.5*sin(uTime*3.+h21(floor(uv*15.)+2.)*60.)); }
 else if(m==18.){ if(uWorld<.5){ vec3 v=vor(uv*6.5); a*=.62+.6*v.z; a*=mix(.45,1.08,smoothstep(.02,.17,v.y)); }
   else { vec2 q=uv*3.; vec2 f=fract(q); float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y)); a*=.8+.25*h21(floor(q)); a*=mix(.6,1.,smoothstep(0.,.05,e)); float pud=smoothstep(.45,.7,fbm(uv*1.3)); vec3 R=reflect(normalize(vPos-cameraPosition),vec3(0.,1.,0.)); float nn=vn(vec2(atan(R.z,R.x)*11.,3.)+vPos.xz*.45); vec3 nc=mix(vec3(.05,.75,1.),vec3(1.,.1,.55),step(.5,vn(vPos.xz*.7+3.))); a*=1.-.6*pud; emi+=nc*pud*pow(nn,3.)*(.15+1.1*uNight); } }
 else if(m==19.){ float n=fbm(uv*1.8); vec3 v=vor(uv*2.6); a*=.72+.55*n; a=mix(a*.72,a,smoothstep(.0,.3,v.x)); a*=.9+.2*vn(uv*30.); }
 float wall=1.-smoothstep(.4,.75,abs(N0.y)); a*=mix(1.,.5+.5*smoothstep(-.05,.55,vPos.y),wall*step(-.05,vPos.y));
 diffuseColor.rgb=a; vec3 sEmi=emi;`;
function patchMaterial(mat, depth) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = 'attribute vec4 aInfo; attribute vec4 aPop; attribute vec3 aCol; uniform float uTime; varying vec4 vInfo; varying vec3 vCol; varying vec3 vPos; varying vec3 vWN; varying vec3 vPop;\n' + s.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + POP_V + `\n vInfo=aInfo; vCol=aCol; vPop=aPop.xyz; vPos=transformed; vWN=normal;
      #ifdef USE_INSTANCING
       vPos=(instanceMatrix*vec4(transformed,1.)).xyz; vWN=mat3(instanceMatrix)*normal;
      #endif`);
    if (depth) return;
    s.fragmentShader = 'uniform float uTime,uNight,uWorld,uFogD; uniform vec3 uFog,uHaze,uLook; varying vec4 vInfo; varying vec3 vCol,vPos,vWN,vPop;\n' + NOISE + s.fragmentShader
      .replace('#include <color_fragment>', SURFACE)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=sEmi;')
      .replace('#include <opaque_fragment>', `
        float rim=pow(1.-max(dot(normalize(cameraPosition-vPos),N0),0.),3.); outgoingLight+=uHaze*rim*.22*(.3+a);
        float fd=length(vPos-cameraPosition); float far_=smoothstep(17.,75.,length(vPos.xz)); outgoingLight=mix(outgoingLight,uFog,clamp(far_*.93,0.,1.)); outgoingLight=mix(outgoingLight,uHaze,.6*smoothstep(-.2,-1.7,vPos.y));
        #include <opaque_fragment>`);
  };
  return mat;
}
const townMat = patchMaterial(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }));
const townDepth = patchMaterial(new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }), true);

// ---------------------------------------------------------------- the four skies
const WORLDS = [
  { id: 'pit', name: 'The Pit', line: 'Warm all year round', kit: PIT, hour: 0.6, day: { sun: '#ffc79a', sunI: 3, sky: '#d8a59a', gnd: '#e88a60', hemi: 2.2, fog: '#b5402a', haze: '#ff7a38' }, night: { sun: '#b79aff', sunI: 1.5, sky: '#9a80a8', gnd: '#d86a48', hemi: 2.0, fog: '#3a0f16', haze: '#c2340e' }, scale: [0, 1, 5, 7, 8, 12, 13], root: 45, wave: 'sawtooth' },
  { id: 'sprawl', name: 'Sprawl 2199', line: 'Close to everything, unfortunately', kit: SPRAWL, hour: 0.8, day: { sun: '#ffd2a8', sunI: 2.5, sky: '#8fb6d8', gnd: '#5a4a78', hemi: 1.5, fog: '#c79aa8', haze: '#e8a3a0' }, night: { sun: '#6a8cff', sunI: 1.3, sky: '#5570c0', gnd: '#b03a90', hemi: 1.5, fog: '#170f38', haze: '#5a1f78' }, scale: [0, 3, 5, 7, 10, 12, 15], root: 50, wave: 'square' },
  { id: 'xenobloom', name: 'Xenobloom', line: 'The house is alive and so is the hedge', kit: BLOOM, hour: 0.55, day: { sun: '#fff0c8', sunI: 2.5, sky: '#c7a6f0', gnd: '#e88aa8', hemi: 1.6, fog: '#f0bd9e', haze: '#ffd9b0' }, night: { sun: '#7fd8ff', sunI: 1.4, sky: '#8080d0', gnd: '#3fb0a8', hemi: 1.45, fog: '#12304c', haze: '#2f8fa0' }, scale: [0, 2, 4, 6, 8, 10, 12], root: 52, wave: 'sine' },
  { id: 'wrong-side', name: 'The Wrong Side', line: 'Every door is a front door', kit: WRONG, hour: 0.42, day: { sun: '#fff2d6', sunI: 2.1, sky: '#bcd8f4', gnd: '#f4c0cc', hemi: 1.3, fog: '#bfe3e0', haze: '#fff0d4' }, night: { sun: '#a8a0ff', sunI: 0.85, sky: '#54489c', gnd: '#8a3f78', hemi: 1.15, fog: '#23265e', haze: '#6a5ab0' }, scale: [0, 2, 4, 7, 9, 12, 14], root: 57, wave: 'triangle' },
];
const FULLV = 'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const skyMat = new THREE.ShaderMaterial({
  uniforms: U, side: THREE.BackSide, depthWrite: false,
  vertexShader: 'varying vec3 vD; void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec3 vD; uniform float uTime,uNight,uWorld; uniform vec3 uFog,uHaze;' + NOISE + `
  void main(){ vec3 d=normalize(vD); float y=d.y; vec2 p=vec2(atan(d.z,d.x),asin(clamp(y,-1.,1.))); vec3 c=uFog; float up=smoothstep(0.,.6,y);
   float st=0.; {vec2 q=p*vec2(26.,30.); vec2 g=floor(q); float r=h21(g); st=step(.9,r)*smoothstep(.12,.0,length(fract(q)-.5+(h22(g)-.5)*.7))*(.6+.4*sin(uTime*2.+r*80.));}
   vec3 sun=normalize(vec3(-.6,.15,-.77)); float s=acos(clamp(dot(d,sun),-1.,1.));
   if(uWorld<.5){ vec2 q=p*vec2(1.6,4.); float n=fbm(q+vec2(uTime*.02,-uTime*.03)+fbm(q*1.7+uTime*.02)*1.2); c=mix(uFog,uFog*.22,up); c=mix(c,vec3(.95,.22,.05),pow(n,2.6)*(1.-up)*1.2); c+=vec3(1.4,.5,.12)*smoothstep(.17,.145,s)*smoothstep(.13,.142,s)*1.6+vec3(.8,.16,.03)*exp(-s*5.); c*=1.-.97*smoothstep(.142,.136,s); }
   else if(uWorld<1.5){ c=mix(uFog*1.15,mix(vec3(.32,.42,.62),vec3(.012,.015,.06),uNight),up); float n=fbm(p*vec2(2.,7.)+uTime*.01); c=mix(c,uHaze,(1.-up)*n*.6); c+=st*uNight*.7*up; c+=mix(vec3(1.,.75,.6),vec3(.9,.25,.55),uNight)*smoothstep(.17,.165,s)*(.35+.65*step(.25,fract((d.y-sun.y)*26.)))*.8; c+=uHaze*exp(-s*4.)*.5; }
   else if(uWorld<2.5){ c=mix(uFog,mix(vec3(.35,.3,.72),vec3(.02,.02,.12),uNight),up); c+=st*(.25+uNight); float a=fbm(vec2(p.x*2.6,p.y*.8+uTime*.03)); c+=vec3(.1,.9,.7)*pow(a,3.)*uNight*1.5*smoothstep(.05,.35,y); float R=.3; vec3 pc=mix(vec3(1.,.72,.6),vec3(.5,.3,.7),fbm(vec2((d.y-sun.y)*22.,1.))); float lit=smoothstep(-.2,.25,dot(d-sun,normalize(vec3(.6,.7,.1)))*3.); c=mix(c,pc*(.25+.85*lit),smoothstep(R,R-.008,s)); vec3 rx=normalize(cross(sun,vec3(.25,1.,.1))),ry=cross(rx,sun); vec2 rp=vec2(dot(d,rx),dot(d,ry)*3.6); float rr=length(rp); float ring=smoothstep(.4,.41,rr)*smoothstep(.62,.6,rr)*(.55+.45*sin(rr*150.)); c=mix(c,vec3(1.,.85,.75)*(.35+.6*lit+.2),ring*(1.-smoothstep(R,R-.008,s)*step(0.,dot(d,ry)))*.8*step(0.,dot(d,sun))); vec3 m2=normalize(vec3(.7,.42,-.55)); c=mix(c,vec3(.8,.95,.9)*.9,smoothstep(.06,.056,acos(clamp(dot(d,m2),-1.,1.)))); }
   else { float sp=sin(s*34.-atan(dot(d,normalize(cross(sun,vec3(0.,1.,0.)))),dot(d,normalize(cross(cross(sun,vec3(0.,1.,0.)),sun))))*3.-uTime*.35); vec3 A=mix(vec3(.99,.88,.76),vec3(.16,.1,.36),uNight),B=mix(vec3(.62,.8,.95),vec3(.42,.2,.5),uNight); vec3 k=mix(A,B,smoothstep(-.25,.25,sp)); c=mix(uFog,k,smoothstep(.02,.3,y)); c+=st*uNight*.8; float e=length(vec2(s*1.,0.)); c=mix(c,vec3(.96,.93,.88),smoothstep(.155,.15,s)); vec3 ey=mix(vec3(.2,.5,.6),vec3(.9,.35,.3),uNight); c=mix(c,ey,smoothstep(.09,.085,s)); c=mix(c,vec3(.03),smoothstep(.045,.042,s)); }
   c=mix(uFog,c,smoothstep(-.005,.075,y)); gl_FragColor=vec4(c,1.); }` });
const seaMat = new THREE.ShaderMaterial({
  uniforms: U, vertexShader: 'varying vec3 vP; void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: 'varying vec3 vP; uniform float uTime,uNight,uWorld; uniform vec3 uFog,uHaze;' + NOISE + `
  void main(){ vec2 q=vP.xz; float R=length(q),t=uTime; vec3 c; float sh=exp(-(R-14.)*.35);
   if(uWorld<.5){ vec2 w=q*.42; w+=vec2(fbm(w*.7+t*.03),fbm(w*.7+5.-t*.02))*1.6; vec3 v=vor(w); float cr=smoothstep(.03,.24,v.y); float h=fbm(w*2.+t*.05); vec3 hot=mix(vec3(1.25,.42,.06),vec3(.5,.05,.01),smoothstep(.0,.13,v.y)); c=mix(hot,vec3(.05,.018,.024)+vec3(.13,.02,.012)*h,smoothstep(.05,.2,v.y+h*.1-sh*.06)); c*=1.+.3*(1.-uNight); }
   else if(uWorld<1.5){ float r=vn(q*vec2(1.6,1.6)+vec2(t*.4,t*.2)),r2=vn(q*3.7-t*.3); vec3 V=normalize(vP-cameraPosition); float az=atan(V.z,V.x); float col=vn(vec2(az*26.,1.))*vn(vec2(az*61.,4.)); vec3 nc=mix(vec3(.05,.7,1.),vec3(1.,.12,.55),step(.5,vn(vec2(az*17.,9.)))); nc=mix(nc,vec3(1.,.7,.25),step(.72,vn(vec2(az*23.,19.)))); c=mix(vec3(.10,.13,.2),vec3(.008,.012,.035),uNight); c+=nc*pow(col,1.5)*(.35+.9*r*r2*2.)*(.25+1.1*uNight)*smoothstep(14.,30.,R); c+=vec3(.1,.5,.65)*pow(r*r2,2.)*1.2; }
   else if(uWorld<2.5){ vec2 w=q*.3+vec2(sin(t*.15),t*.05); w+=fbm(w*1.3+t*.04)*1.4; float b=.5+.5*sin(fbm(w)*17.); c=mix(mix(vec3(.18,.5,.5),vec3(.02,.09,.17),uNight),mix(vec3(.55,.78,.66),vec3(.04,.27,.33),uNight),b*.8); vec3 v=vor(q*.55+t*.05); c+=vec3(.3,1.,.8)*smoothstep(.12,.0,v.x)*uNight*1.1; }
   else { vec2 w=q+.6*vec2(sin(q.y*.5+t*.4),cos(q.x*.5+t*.3)); float k=mod(floor(w.x*.5)+floor(w.y*.5),2.); float wv=.5+.5*sin(R*.7-t*.8); c=mix(mix(vec3(.93,.92,.84),vec3(.2,.2,.46),uNight),mix(vec3(.5,.76,.77),vec3(.1,.1,.32),uNight),k); c*=.82+.25*wv; }
   c*=1.-.45*exp(-max(R-14.2,0.)*1.1); c=mix(c,uHaze,sh*.12); c=mix(c,uFog,smoothstep(22.,85.,R)); gl_FragColor=vec4(c,1.); }` });
const dustMat = new THREE.ShaderMaterial({
  uniforms: { ...U, uPx: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `attribute vec4 aR; uniform float uTime,uWorld,uPx; varying vec4 vR; varying float vF; void main(){ vR=aR; float t=uTime; vec3 p=vec3((aR.x-.5)*44.,0.,(aR.y-.5)*44.); float s;
   if(uWorld<.5){ p.y=fract(aR.z+t*(.02+.05*aR.w))*13.-1.; p.x+=sin(t*.6+aR.z*40.)*.9; p.z+=cos(t*.5+aR.w*40.)*.7; s=.05+.07*aR.w; }
   else if(uWorld<1.5){ p.y=12.-fract(aR.z+t*(.9+.35*aR.w))*13.5; p.x+=(12.-p.y)*.12; s=.5; }
   else if(uWorld<2.5){ p.y=.4+aR.z*8.+sin(t*.4+aR.w*30.)*.8; p.x+=sin(t*.17+aR.w*50.)*2.; p.z+=cos(t*.13+aR.z*50.)*2.; s=.06+.12*aR.w; }
   else { p.y=.8+aR.z*10.+sin(t*.3+aR.w*20.)*.6; p.x+=sin(t*.1+aR.y*20.)*2.; s=.1+.12*aR.w; }
   vec4 v=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=uPx*s/-v.z; vF=smoothstep(3.,8.,-v.z); }`,
  fragmentShader: `uniform float uTime,uWorld,uNight; varying vec4 vR; varying float vF; void main(){ vec2 p=gl_PointCoord-.5; float d=length(p); vec3 c; float a;
   if(uWorld<.5){ a=smoothstep(.5,.0,d); c=vec3(1.6,.55,.12)*(.5+.5*sin(uTime*5.+vR.w*90.)); }
   else if(uWorld<1.5){ a=smoothstep(.035,.0,abs(p.x+p.y*.12))*smoothstep(.5,.2,abs(p.y))*.16; c=vec3(.6,.75,1.); }
   else if(uWorld<2.5){ a=smoothstep(.5,.0,d); a*=a; c=mix(vec3(.4,1.,.8),vec3(1.,.6,.9),step(.5,vR.z))*(.3+uNight)*.8; }
   else { float q=vR.w>.5?max(abs(p.x),abs(p.y)):d; a=smoothstep(.32,.28,q)*smoothstep(.2,.24,q)*.7; c=mix(vec3(.9,.7,.5),vec3(.5,.7,1.),step(.5,vR.z))*(.35+uNight*.8); }
   gl_FragColor=vec4(c*a*vF,a); }` });
