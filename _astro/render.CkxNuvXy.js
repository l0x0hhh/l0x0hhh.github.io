var e=Math.sqrt(27)/2,t=3*Math.PI/319;function n(e){return 1.5*e*e-e}function r(){let r=new Float32Array(245760),i=new Float32Array(768);for(let a=0;a<768;a++){let o=1+.01*Math.sinh(-5.3+13*a/767);if(o<=0){for(let e=1;e<320;e++)r[e*768+a]=1;continue}let s=0,c=1/(o*e),l=o<=1?320:640;for(let e=1;e<l;e++){let o=n(s),l=c+t*o/2,u=n(s+t*c/2),d=c+t*u/2,f=n(s+t*l/2),p=c+t*f,m=n(s+t*d),h=s+t*(c+2*(l+d)+p)/6;if(c+=t*(o+2*(u+f)+m)/6,h>=1){for(;e<320;e++)r[e*768+a]=1;break}if(h<=0){i[a]=(e-1+s/(s-h))*t-Math.PI;break}e<320&&(r[e*768+a]=h),s=h}}return{width:768,height:320,orbit:r,deflection:i}}function i(){let e=new Uint8Array(1048576),t=535729,n=()=>(t=Math.imul(t,1664525)+0x3c6ef35f>>>0)>>>24,r=e=>e*e*(3-2*e);for(let[t,i]of[8,32,128,512].entries()){let a=Uint8Array.from({length:i*i},n);for(let n=0;n<512;n++){let o=n*i/512,s=r(o%1),c=Math.floor(o)*i,l=Math.floor(o+1)%i*i;for(let o=0;o<512;o++){let u=o*i/512,d=r(u%1),f=Math.floor(u),p=(f+1)%i,m=a[c+f]*(1-d)+a[c+p]*d,h=a[l+f]*(1-d)+a[l+p]*d;e[(n*512+o)*4+t]=Math.round(m+(h-m)*s)}}}return{size:512,rgba:e}}var a=`// 在天球上生成恒星与尘埃。保存平方根空间的辐亮度，便于暗部使用八位贴图和 mipmap。
uniform sampler2D field;

vec3 hash3(vec2 p) {
  vec3 x = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
  x += dot(x, x.yxz + 33.33);
  return fract((x.xxy + x.yzz) * x.zyx);
}

vec3 stars(vec2 p, float width, float energy) {
  vec2 cell = floor(p);
  vec3 h = hash3(cell);
  vec2 v = (fract(p) - .5 - (h.xy - .5) * .76) / width;
  float d2 = dot(v,v);
  float lum = pow(h.z, 9.) * energy;
  vec3 tint = mix(vec3(.54,.69,1.), vec3(1.,.81,.63), h.x);
  return tint * lum * (exp(-d2) + .024 * exp(-.10*d2));
}

float dust(vec2 p) {
  vec2 q = p + .46 * textureLod(field,p*.53,0.).rg;
  float f = 0.;
  float a = .55;
  for (int i = 0; i < 6; i++) {
    f += a * (textureLod(field, q, 0.).r - .5);
    q = mat2(1.62,1.23,-1.23,1.62) * q + .07;
    a *= .58;
  }
  return f;
}

void main(){
  vec2 p = uv - .5;
  float f = dust(p * 2.7 + vec2(.45,.08));
  float wisps = dust(p * 5.9 + f*.13);
  float y = p.y - p.x*.36 - .11 + .056*f;
  float lane = exp(-75.*y*y);
  float cloud = pow(max(.0, .33 + f + .52*wisps), 2.3);
  vec3 fog = mix(vec3(.40,.52,.72),vec3(1.,.68,.4), smoothstep(-.16,.31,wisps+.28*lane));
  vec3 light = fog * (.0014 + .012*lane) * cloud;
  vec3 lights = stars(uv*365.,.091,.042) + stars(uv*152.+19.,.055,.17)
              + stars(uv*51. + 7.,.028,.65);
  light += lights * (.28 + .7*lane + cloud*.65);
  color = vec4(sqrt(light), 1.);
}
`,o=`// 吸积盘以史瓦西半径和轨道周数为坐标。所有角向采样均跨整周连续。
uniform sampler2D field;
uniform float clockTime;
uniform int quality;

float macro(vec2 p) { return textureLod(field, p, 0.).r - .5; }
float mid(vec2 p) { return textureLod(field, p, 0.).g - .5; }

// 标量势的垂直梯度给出二维无散流，扰动流线时保留细丝的方向。
vec2 curl(vec2 p) {
  vec2 e = vec2(.016,0.);
  return vec2(macro(p+e.yx)-macro(p-e.yx), macro(p-e.xy)-macro(p+e.xy));
}

float fbm(vec2 p) {
  return macro(p) + .54*macro(p*vec2(2.,2.17)+.43)
       + .29*macro(p*vec2(4.,4.45)+.37) + .17*macro(p*vec2(8.,9.3));
}

// 两批错时生成的涡团按局部角速度平流，消散时才重置剪切量。
float eddies(float phase, float rho, float omega, float offset) {
  float epoch = clockTime / 14. + offset;
  float life = fract(epoch);
  float birth = floor(epoch) - offset;
  float x = phase + omega * (14.*life) + birth*.391;
  vec2 st = vec2(x, rho*.54 + birth*.781);
  float a = macro(st);
  float b = mid(st*vec2(1.,1.36) + a*.035);
  float envelope = sin(3.14159265*life);
  float hot = smoothstep(.26,.52,a+.25*b);
  return envelope*envelope * (a*.86 + b*.42 + hot*hot*.88);
}

// 热斑的中心与物质一起运行，内缘先行，外缘落后。峰值处仍保留局部纤维。
float knot(float r, float phase, float omega, float offset){
  float epoch = clockTime/12. + offset;
  float life = fract(epoch);
  float n = floor(epoch)+offset;
  float center = 4.85 + 1.48*sin(n*17.4+.8);
  float longitude = phase + omega*(life*12.) + n*.618 + .23;
  float dx = (fract(longitude+.5)-.5)/(.012 + life*.041);
  float dy = (r-center)/(.079*center);
  float envelope = sin(3.14159265*life);
  return envelope*envelope*exp(-dx*dx-dy*dy);
}

float density(float r, float phase, float footprint) {
  float rho = log(r/2.42);
  float omega = max(1./96., min(1./19., pow(3.12/r,1.5) / 21.));
  float T = clockTime;
  float cloud = eddies(phase,rho,omega,.0) + eddies(phase,rho,omega,.5);
  float hot = knot(r,phase,omega,.0) + knot(r,phase,omega,.33) + knot(r,phase,omega,.66);
  // 限制长时间运行时的差速累积，保留随流场移动的短程形变。
  float drift = .21*sin(rho*3.7+T*.14) + .058*sin(rho*7.1+T*.23);
  float orbitPhase = phase + .021*T + drift*.29;
  vec2 p = vec2(orbitPhase, rho*1.32+.002*T);
  vec2 velocity = quality == 0 ? vec2(0.) : curl(p*vec2(2.,1.73));
  vec2 q = p + velocity*vec2(.073,.029);
  float waves = quality == 0 ? macro(q+vec2(.0,.38)) : fbm(q+vec2(.0,.38));
  float warp = .014*waves + .006*mid(q) + .007*velocity.y;
  float angular = mid(q*vec2(7.,.83) + vec2(.033*T,.0));
  float s = rho + warp + .0036*angular;
  float structure = .6*macro(vec2(orbitPhase, s*3.7))
                  + .55*mid(vec2(orbitPhase*2., s*1.94 + .006*T));
  float aa = max(.00001, footprint / r);
  vec2 strand = vec2(orbitPhase*2. + .061*waves, s*1.17+.007*T);
  vec2 filament = textureLod(field, strand, max(.0, log2(aa*490.))).ba - .5;
  float detail = filament.x*.68 + filament.y*.54;
  if (quality > 0) {
    vec2 fine = vec2(orbitPhase*3., (s + filament.x*.0023)*2.42 - .004*T);
    detail += .62 * (textureLod(field, fine, max(.0,log2(aa*860.))).b-.5);
    detail += .34 * (textureLod(field, fine*.5+vec2(orbitPhase*.5,.46), max(.0,log2(aa*620.))).a-.5);
  }
  detail *= 1.-smoothstep(.004,.025,aa);
  float turbulence = mid(vec2(orbitPhase*9.+.036*waves,s*.79+.011*T));
  float wisps = .84*turbulence + .38*angular;
  if (quality > 0) wisps += .5*(textureLod(field,vec2(orbitPhase*6.,s*.65),.5).b-.5);
  float filterWidth = smoothstep(.009,.061,aa);
  float luminosity = cloud*1.28 + .78*waves + structure*(1.54-.84*filterWidth)
                   + detail*1.31 + wisps*(1.-.84*filterWidth) + 1.85*hot;
  // 以连续的肩部曲线压缩高温峰值，保留峰顶纹理。
  float intensity = luminosity*1.84 - .84;
  float excess = max(intensity-1.22,0.);
  return exp2(intensity-excess+excess/(1.+.46*excess));
}

vec3 plasma(float r, float phase, float impact, float footprint, float outer, float order) {
  if (r <= 2.34 || r >= outer) return vec3(0.);
  float heat = density(r,phase,footprint);
  if (quality>0 && footprint > .005*r) {
    float spread = min(footprint*.355, .033*r);
    float filtered = .5*(density(r+spread,phase,footprint)+density(r-spread,phase,footprint));
    heat = mix(heat,filtered,(quality==2 ? .61 : .47)*smoothstep(.005,.012,footprint/r));
  }
  float inner = smoothstep(2.34,3.19,r);
  float radius = (r-2.34)/(outer-2.34);
  float taper = 1.-smoothstep(.38,1.,radius);
  float emission = inner * taper * pow(3.45/r,2.47);
  float facing = smoothstep(-.36,.38,sin(phase*6.2831853));
  emission *= mix(.55,1.,facing);
  // 圆轨道气体的局部速度、引力红移与沿光线方向的相对论增亮。
  float redshift = sqrt(1. - 1./r);
  float beta = sqrt(.5/(r-1.));
  float alongRay = clamp(-impact*redshift/r,-1.,1.);
  float doppler = sqrt(1.-beta*beta) / (1. - beta*alongRay);
  float shift = redshift * doppler;
  float flux = pow(shift,2.48);
  float temperature = clamp(1.11 - .72 * log(r/2.5) + .12*log2(heat)
                             + .68 * (shift - .86), 0., 1.);
  vec3 warm = mix(vec3(.40,.088,.02),vec3(1.,.39,.117), smoothstep(.0,.68,temperature));
  warm = mix(warm,vec3(1.,.829,.599),smoothstep(.52,1.,temperature));
  return warm * emission * flux * heat * 1.95 * order;
}
`,s=`// 沿同一条弯曲光路采集薄盘的连续交点及出射方向。屏幕单位为临界冲量参数。
uniform sampler2D orbit;
uniform sampler2D escapeAngle;
uniform sampler2D sky;
uniform vec2 resolution;
uniform vec2 viewAngle;
uniform float zoom;
// 仅在拖动时出现，跳过独立版的十秒开场。
const float intro = 10.;
const float PI = 3.14159265359;
const float CRITICAL = 2.59807621135;

float inverseRadius(float x, float phi) {
  float h = float(textureSize(orbit,0).y);
  return textureLod(orbit,vec2(x,(phi/(3.*PI)*(h-1.)+.5)/h),0.).r;
}

vec3 starField(float b, vec2 direction, float x){
  float deflect = textureLod(escapeAngle,vec2(x,.5),0.).r;
  float a = atan(b/5.)-deflect;
  vec3 ray = vec3(direction*sin(a),cos(a));
  vec2 pitch = vec2(cos(viewAngle.y),sin(viewAngle.y));
  vec2 yaw = vec2(cos(viewAngle.x),sin(viewAngle.x));
  ray.yz = mat2(pitch.x,-pitch.y,pitch.y,pitch.x)*ray.yz;
  ray.xz = mat2(yaw.x,-yaw.y,yaw.y,yaw.x)*ray.xz;
  vec2 point = ray.xy / max(.05,1.+ray.z) * .86;
  float visibility = 1. - smoothstep(.43,.498,max(abs(point.x),abs(point.y)));
  vec3 radiance = texture(sky,point+.5,-.45).rgb;
  return radiance*radiance * visibility * smoothstep(1.52,3.35,b)*.85;
}

void main(){
  float aspect = resolution.x/resolution.y;
  float radius = min(.215,.192*aspect)*zoom;
  float pixel = 1./(radius*resolution.y);
  vec2 screen = (uv-.5)*vec2(aspect,1.)/radius;
  float roll = radians(8.);
  vec2 p = mat2(cos(roll),-sin(roll),sin(roll),cos(roll))*screen;
  float b = max(length(p),1.e-6);
  vec2 d = p/b;
  float elevation = radians(10.) + viewAngle.y;
  float sinI = sin(elevation), cosI = cos(elevation);
  float width = float(textureSize(orbit,0).x);
  float coord = (asinh((b-1.)*100.)+5.3)/13.;
  float x = (coord*(width-1.)+.5)/width;

  // 旋转到光线所在平面。与盘面的相交条件是 dot(diskNormal, position)=0。
  float phi = .5*PI + atan(d.y*cosI,sinI);
  float phase = (atan(cos(phi)/cosI,d.x*sin(phi)) + viewAngle.x)/(2.*PI);
  float impact = CRITICAL*b*d.x*cosI;
  float outer = clamp(aspect*.495/radius*zoom*CRITICAL-1.,7.25,18.);
  float r1 = 1./max(.001,inverseRadius(x,phi));
  float r2 = 1./max(.001,inverseRadius(x,phi+PI));
  float r3 = 1./max(.001,inverseRadius(x,phi+2.*PI));
  float w1 = length(vec2(dFdx(r1),dFdy(r1)));
  float w2 = length(vec2(dFdx(r2),dFdy(r2)));
  float w3 = length(vec2(dFdx(r3),dFdy(r3)));
  vec3 space = starField(b,d,x);
  float firstLight = smoothstep(.05,2.,intro);
  float ignition = smoothstep(1.66,5.,intro);
  float diskGain = .035*firstLight + .965*ignition;

  vec3 front = plasma(r1,phase,impact,w1,outer,1.);
  float veil = 1. - .96*smoothstep(.0,.073,front.r);
  float dim = 1.-smoothstep(3.5,6.3,r2);
  vec3 back = plasma(r2,phase+.5,impact,w2,outer,.34*dim) * veil;
  vec3 sub = plasma(r3,phase,impact,w3,outer,.093) * veil;
  back *= smoothstep(1.017,1.065,b) * (1.-smoothstep(.26,.82,w2));
  sub *= 1.-smoothstep(.14,.49,w3);
  vec3 light = front*diskGain + (back+sub)*ignition;
  float opticalDepth = smoothstep(.003,.14,light.r);
  vec3 base = vec3(.00056,.00084,.00142)*smoothstep(.99,1.115,b);
  light += base + space * firstLight * (1.-.95*opticalDepth);

  // 由临界曲线内外亚像素覆盖率控制光子环，保留方向差异。
  float sigma = max(.0024,.59*pixel);
  float proximity = (b-1.002)/sigma;
  float ring = exp(-.5*proximity*proximity)*(.0020/sigma);
  float beam = pow(1.06+.43*d.x,-2.);
  light += ignition * veil * beam * vec3(1.,.65,.32) * (ring + .056*exp(-abs(b-1.)*65.));

  float aperture = smoothstep(.978,1.155,b) * (.28 + .72*smoothstep(1.018,1.38,b));
  // RGBA8 以两次开方存储高动态范围，避免依赖浮点颜色附件。
  color = vec4(sqrt(sqrt(light / 12.)),max(aperture,opticalDepth));
}
`,c=`// 小卡片采用同一帧的分级纹理提取暖色高光，在黑洞内部用遮挡掩码抑制扩散。
uniform sampler2D image;
uniform float presence;
uniform float flare;
vec3 film(vec3 x){
  vec3 c = x * (1.45*x + .58) / (x * (1.45*x + .91) + .54);
  return mix(12.92*c, 1.055*pow(c, vec3(1./2.4))-.055, step(vec3(.0031308),c));
}

vec3 energy(float level){
  vec3 s=textureLod(image,uv,level).rgb;
  vec3 light=12.*s*s*s*s;
  return light*smoothstep(.008,.18,light.r);
}
void main(){
  vec4 frame=textureLod(image,uv,0.);
  vec3 c=frame.rgb*frame.rgb;
  vec3 glow=.10*energy(1.)+.12*energy(2.5)+.19*energy(4.)+.24*energy(5.5);
  vec3 rgb=film((12.*c*c+glow*frame.a*vec3(1.,.76,.48))*flare);
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
  color=vec4((rgb+grain/255.)*presence,presence);
}
`,l=`#version 300 es
out vec2 uv;
void main(){
 uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 gl_Position=vec4(uv*2.-1.,0.,1.);
}`,u=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 uv;
out vec4 color;
`;function d(e){let t=[];function n(){for(;t.length;)t.pop()()}function d(n){let r=e.createProgram();t.push(()=>e.deleteProgram(r));function i(t,n){let i=e.createShader(t);e.shaderSource(i,n),e.compileShader(i),e.attachShader(r,i),e.deleteShader(i)}if(i(e.VERTEX_SHADER,l),i(e.FRAGMENT_SHADER,u+n),e.linkProgram(r),!e.getProgramParameter(r,e.LINK_STATUS))throw Error(e.getProgramInfoLog(r)||`horizon`);return r}let f=e.TEXTURE_2D;function p(n,r,i,a=null){let o=e.createTexture();t.push(()=>e.deleteTexture(o)),e.activeTexture(e.TEXTURE0+n),e.bindTexture(f,o);let s=a instanceof Float32Array;e.texParameteri(f,e.TEXTURE_MIN_FILTER,s?e.LINEAR:e.LINEAR_MIPMAP_LINEAR),e.texParameteri(f,e.TEXTURE_MAG_FILTER,e.LINEAR);let c=n===1?e.REPEAT:e.CLAMP_TO_EDGE;return e.texParameteri(f,e.TEXTURE_WRAP_S,c),e.texParameteri(f,e.TEXTURE_WRAP_T,c),s?e.texImage2D(f,0,e.R16F,r,i,0,e.RED,e.FLOAT,a):e.texImage2D(f,0,e.RGBA8,r,i,0,e.RGBA,e.UNSIGNED_BYTE,a),a&&!s&&e.generateMipmap(f),o}function m(t,n){e.useProgram(t);let r=n=>e.getUniformLocation(t,n);for(let[t,i]of Object.entries(n))e.uniform1i(r(t),i);return r}try{let l=d(a),u=d(o+`
`+s),h=d(c),{size:g,rgba:_}=i();p(1,g,g,_);let{width:v,height:y,orbit:b,deflection:x}=r();p(2,v,y,b),p(3,v,1,x);let S=e.createFramebuffer();t.push(()=>e.deleteFramebuffer(S));function C(t){if(e.bindFramebuffer(e.FRAMEBUFFER,S),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,f,t,0),e.checkFramebufferStatus(e.FRAMEBUFFER)!==e.FRAMEBUFFER_COMPLETE)throw Error(`horizon buffer`)}C(p(4,768,768)),m(l,{field:1}),e.viewport(0,0,768,768),e.drawArrays(e.TRIANGLES,0,3),e.generateMipmap(f);let w=p(5,1,1),T=m(u,{field:1,orbit:2,escapeAngle:3,sky:4,quality:1}),E=T(`clockTime`),D=T(`viewAngle`),O=T(`zoom`),k=T(`resolution`),A=m(h,{image:5}),j=A(`presence`),M=A(`flare`),N=0,P=0;return{dispose:n,draw(t,n,r,i){let a=e.drawingBufferWidth,o=e.drawingBufferHeight;a&&o&&(e.activeTexture(e.TEXTURE5),N!==a||P!==o?(N=a,P=o,e.texImage2D(f,0,e.RGBA8,N,P,0,e.RGBA,e.UNSIGNED_BYTE,null),C(w)):e.bindFramebuffer(e.FRAMEBUFFER,S),e.viewport(0,0,N,P),e.useProgram(u),e.uniform2f(k,N,P),e.uniform2f(D,.013*Math.sin(t*.43),.008*Math.sin(t*.6)),e.uniform1f(E,t),e.uniform1f(O,r),e.drawArrays(e.TRIANGLES,0,3),e.bindFramebuffer(e.FRAMEBUFFER,null),e.generateMipmap(f),e.useProgram(h),e.uniform1f(j,n),e.uniform1f(M,i),e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA),e.drawArrays(e.TRIANGLES,0,3),e.disable(e.BLEND),e.activeTexture(e.TEXTURE0))}}}catch(e){throw n(),e}finally{e.bindFramebuffer(e.FRAMEBUFFER,null),e.activeTexture(e.TEXTURE0),e.viewport(0,0,e.drawingBufferWidth,e.drawingBufferHeight)}}export{d as createHorizon};