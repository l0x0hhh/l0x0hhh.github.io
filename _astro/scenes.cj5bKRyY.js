import{t as e}from"./lyricGravity.DG9KI6iJ.js";import{t}from"./preload-helper.DujfdzVc.js";var n=`#version 300 es
// 表情固定在局部坐标系，尾鳍和胸鳍先绕关节游动，再将整只鲸鱼转向指针。
precision highp float;
layout(location=0) in vec3 vertex;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 values;
uniform float t;
// 0 为取下，1 为戴稳。头梁和耳罩在局部坐标内移动，始终跟随鲸鱼转头。
uniform float listening;
uniform vec2 angles;
out vec3 eyeNormal;
out vec3 point;
out vec2 lens;
out float ao;
flat out float closed;
flat out int surface;
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main(){
 vec3 q=vertex/12000.;
 vec3 n=normalize(normal);
 surface=int(values.x+.5);
 int group=int(values.y+.5);
 ao=values.z/255.;
 point=q;
 lens=vec2(0.);
 closed=smoothstep(.978,.9996,cos(1.445*t+2.2+.32*sin(.78*t)));
 float pulse=t*1.78;
 float yaw=angles.x+.038*sin(pulse);
 // 耳罩贴合时小幅点头，抬起时顺势低头让出空间。
 float dip=smoothstep(.60,.82,listening)*(1.-smoothstep(.82,1.,listening));
 float nod=angles.y+.032*cos(pulse-.5)-.048*dip;
 if(surface>=5&&surface<=8){
   // 先松开两侧耳罩，再向上浮起。只伸展头梁中央，保持耳罩和星徽的圆度。
   float spread=.11*(1.-smoothstep(.56,1.,listening));
   float lift=1.-smoothstep(0.,.84,listening);
   if(abs(q.y)<.8)n.y/=(1.+spread/.8);
   q.y+=spread*clamp(q.y/.8,-1.,1.);
   q.xz+=vec2(.085,.64)*lift;
 }else if(group==2){
   // 两片胸鳍从肩关节向外划水，鳍尖的上下摆动错开半拍。
   float side=sign(q.y);
   vec2 pivot=vec2(-.054,-.262);
   float tilt=.125*cos(pulse-.52+side*.56)-.035;
   q.xz=pivot+rot(tilt)*(q.xz-pivot);
   n.xz=rot(tilt)*n.xz;
   float sweep=side*.09*sin(pulse-.55+side*.54);
   vec2 root=vec2(-.054,side*.842);
   q.xy=root+rot(sweep)*(q.xy-root);
   n.xy=rot(sweep)*n.xy;
   float stroke=side*(.062+.14*cos(pulse-.72+side*.75));
   vec2 shoulder=vec2(root.y,pivot.y);
   q.yz=shoulder+rot(stroke)*(q.yz-shoulder);
   n.yz=rot(stroke)*n.yz;
 }else if(group>=5){
   // 逐颗起伏，使用整颗水珠共享的相位保持球面。
   float order=float(group-5);
   q.z+=.058*sin(pulse*1.18+order*1.42);
   q.x+=.026*cos(pulse*1.03+order);
 }else if(group==4){
   float s=sign(q.y);
   // 眼睛前移到吻部两侧，切线、眨眼和遮挡使用同一个眼球中心。
   vec2 tangent=vec2(.525,s*.851);
   vec2 offset=q.xy-vec2(-1.29,s*.611);
   // 采用当前眼球的切平面半径，避免虹膜在转头和眨眼时拉伸。
   lens=vec2(-s*dot(offset,tangent)/.137,(q.z-.015)/.155);
   // 眨眼时眼睑合成一条弧，眼球向面颊收拢。
   q.z=.015+(q.z-.015)*(1.-.889*closed)+closed*(.014-.035*lens.x*lens.x);
   float visible=.851*sin(yaw)-s*.525*cos(yaw);
   float farEye=1.-smoothstep(.055,.34,visible);
   q.xy-=vec2(-.851,s*.525)*(.014*closed+.077*farEye);
 }else if(surface==0){
   // 对位移函数求导矫正法线，避免尾部弯动时高光留在原处。
   float u=clamp((q.x-.21)/1.66,0.,1.);
   float bend=u*u*(3.-2.*u);
   float slope=6.*u*(1.-u)/1.66;
   float wave=pulse-.83*u;
   vec2 swim=vec2(.112*cos(wave),.194*sin(wave));
   vec2 deriv=vec2(.056*sin(wave),-.097*cos(wave));
   n.x-=dot(n.yz,slope*swim+bend*deriv);
   q.yz+=swim*bend;
   if(point.x>1.14){
     float spread=clamp((point.x-1.14)/.32,0.,1.);
     float flap=.097*sin(pulse-1.1);
     float arch=flap*smoothstep(0.,1.,spread);
     q.z+=arch*point.y*point.y;
     n.x-=flap*6.*spread*(1.-spread)/.32*point.y*point.y*n.z;
     n.y-=2.*arch*point.y*n.z;
   }
   // 正面时沿脊线侧弯，让两片尾叶从肩后斜着探出。扭转和弯曲均同步变换法线。
   float headOn=smoothstep(.46,.975,sin(yaw));
   float curl=clamp((yaw-.53)/1.04,0.,1.06)*smoothstep(-.50,-.12,cos(yaw));
   float reach=clamp((q.x-.20)/1.46,0.,1.);
   // 鳍尖离开额头轮廓后才抬高，转向另一侧时从背后游过。
   float reveal=smoothstep(.30,.79,cos(yaw)+.88*curl);
   float curve=(nod-.44)*headOn+(.58-.43*nod)*headOn*reveal;
   float lean=curve*smoothstep(0.,1.,reach);
   float speed=curve*6.*reach*(1.-reach)/1.46;
   n.x=(n.x-speed*q.x*n.z)/(1.-speed*q.z);
   q.xz=rot(lean)*q.xz;
   n.xz=rot(lean)*n.xz;
   if(curl>.001&&q.x>.15){
     float d=q.x-.15;
     float bank=curl*(.265+.046*sin(pulse-.8));
     float twist=bank*smoothstep(.55,1.30,d);
     float f=clamp((d-.55)/.75,0.,1.);
     n.x-=bank*8.*f*(1.-f)*(q.y*n.z-q.z*n.y);
     q.yz=rot(twist)*q.yz;
     n.yz=rot(twist)*n.yz;
     // 尾柄沿圆弧转向，尾叶接着切线向外舒展，保持分叉的开口。
     float k=.89*curl;
     float path=d*(1.+.138*d*curl);
     float turn=-k*min(path,1.17);
     float straight=max(0.,path-1.17);
     n.x/=(1.+.276*d*curl)*(straight>0.?1.:1.+k*q.y);
     q.xy=vec2(.15-sin(turn)/k,-2.*pow(sin(-.5*turn),2.)/k)+rot(turn)*vec2(straight,q.y);
     n.xy=rot(turn)*n.xy;
   }
 }
 float roll=.037*sin(pulse*.74-.9);
 q.xy=rot(yaw)*q.xy;n.xy=rot(yaw)*n.xy;
 q=vec3(q.x,q.z,-q.y);n=vec3(n.x,n.z,-n.y);
 q.yz=rot(-nod)*q.yz;n.yz=rot(-nod)*n.yz;
 q.xy=rot(roll)*q.xy;n.xy=rot(roll)*n.xy;
 q.x-=.31*cos(yaw);
 q.y+=-.16+.056*sin(pulse-.6)-.029*dip;
 eyeNormal=normalize(n);
 float size=2.14+.08*abs(sin(yaw));
 gl_Position=vec4(q.x/size,q.y*8./(7.*size),-q.z*.265,1.);
}\r
`,r=`#version 300 es
// 柔光箱照亮瓷蓝鲸身，面部彩绘随曲面转动，眼珠与耳机各自保留材质反射。
precision highp float;
uniform float t;
// 眼睛的反光跟着头部朝向改变。
uniform vec2 angles;
uniform float listening;
in vec3 eyeNormal;
in vec3 point;
in vec2 lens;
in float ao;
flat in float closed;
flat in int surface;
out vec4 color;
float sq(float f){return f*f;}
float sat(float f){return clamp(f,0.,1.);}
float ink(float d){
 float aa=max(.0006,.58*fwidth(d));
 return 1.-smoothstep(-aa,aa,d);
}
float spot(vec2 xy,vec2 center,vec2 extent){
 vec2 delta=(xy-center)/extent;
 return exp(-dot(delta,delta));
}
float lightbox(vec3 n,vec3 halfDir,vec3 axis,float width,float height){
 vec3 h=normalize(halfDir);
 vec3 u=normalize(cross(h,axis));
 vec3 v=cross(h,u);
 float d=sq(dot(n,u)/width)+sq(dot(n,v)/height);
 return smoothstep(.2,.88,dot(n,h))*(.6*exp(-d*d)+.4*exp(-d*.55));
}
vec3 glassEye(vec3 n){
 // 眼睑下的深色虹膜、月牙形透光和随视角移动的两面柔光箱。
 vec2 gaze=vec2(.121*cos(angles.x),-.23*(angles.y+.084));
 vec2 iris=lens-gaze;
 float r=length(iris);
 float pool=spot(iris,vec2(.035,-.46),vec2(.62,.38));
 float edge=1.-sat(n.z);
 vec3 c=mix(vec3(.017,.029,.069),vec3(.048,.102,.175),smoothstep(.48,.82,r));
 c+=vec3(.047,.315,.445)*pool*smoothstep(.40,.68,r);
 c+=vec3(.064,.265,.326)*spot(iris,vec2(.09,-.68),vec2(.42,.16));
 c=mix(c,vec3(.023,.037,.084),smoothstep(.76,.987,length(lens)));
 vec2 reflection=lens-.56*gaze;
 c+=vec3(.19,.249,.34)*spot(reflection,vec2(-.12,.56),vec2(.72,.286));
 c+=vec3(.25,.341,.496)*spot(reflection,vec2(-.29,.34),vec2(.31,.29));
 c=mix(c,vec3(1.,.996,.968),ink(length((reflection-vec2(-.267,.32))*vec2(.96,1.095))-.227));
 c=mix(c,vec3(.88,.968,1.),ink(length(reflection-vec2(.257,.53))-.086));
 c+=vec3(.43,.686,.812)*spot(reflection,vec2(.24,-.492),vec2(.084,.071));
 c+=vec3(.118,.19,.275)*edge*edge*edge;
 return mix(c,vec3(.026,.053,.116),smoothstep(.19,.76,closed));
}
vec3 bubble(vec3 n){
 float edge=1.-sat(n.z);
 float lip=spot(n.xy,vec2(-.34,.48),vec2(.26,.2));
 float glow=spot(n.xy,vec2(.16,-.48),vec2(.8,.39));
 vec3 c=mix(vec3(.46,.814,.985),vec3(.05,.59,.88),smoothstep(.0,.6,edge));
 c+=vec3(.34,.23,.055)*glow;
 c=mix(c,vec3(.87,.98,1.),smoothstep(.52,.98,edge));
 c+=vec3(.54,.43,.31)*lip;
 c=mix(c,vec3(1.),ink(length(n.xy-vec2(-.34,.48))-.157));
 c+=.28*spot(n.xy,vec2(.39,.36),vec2(.14));
 return c;
}
vec3 facePaint(vec3 c,vec3 p){
 // 腮红从中心向外晕染。小白点和微笑都使用抗锯齿边界，不投出条状阴影。
 vec2 eye=vec2(dot(vec2(.525,.851),p.xy-vec2(-1.29,.611)),p.z-.015);
 float orbit=length(eye/vec2(.153,.18));
 float cheek=length((p.xz-vec2(-1.12,-.122))/vec2(.119,.06));
 float smileY=-.137+(.066+.016*closed)*sq(min(.237,p.y)/.237);
 float arc=length(vec2(max(0.,p.y-.237),p.z-smileY));
 float smile=ink(arc-.019);
 vec2 uv=vec2(p.x,p.z);
 // 星光沿额角排开，正面能看到亮点，侧面能看到完整的星芒。
 vec2 gem=abs(uv-vec2(-.789,.554))/vec2(.061,.056);
 float stars=ink(gem.x+gem.y+2.15*gem.x*gem.y-1.)
             +ink(length(uv-vec2(-.934,.543))-.024)
             +ink(length(uv-vec2(-.864,.631))-.017);
 c*=1.-.225*(1.-.91*closed)*exp(-sq(orbit)*1.12);
 c=mix(c,vec3(1.,.525,.59),.24*exp(-sq(cheek)*.55));
 c=mix(c,vec3(1.,.591,.666),.89*(1.-smoothstep(.41,1.125,cheek)));
 c=mix(c,vec3(.98,.78,.75),.48*spot(uv,vec2(-1.154,-.108),vec2(.036,.014)));
 c=mix(c,vec3(.86,.963,1.),.65*(ink(length(uv-vec2(-1.084,-.002))-.018)
                              +ink(length(uv-vec2(-1.021,.024))-.012)));
 c=mix(c,vec3(.93,.974,1.),.92*sat(stars)*smoothstep(.38,.59,p.y));
 // 两颗小光斑沿着背部退入浅蓝，呼应耳机上的星形。
 float dust=.63*ink(length(uv-vec2(.646,.214))-.036)+.45*ink(length(uv-vec2(.764,.179))-.022);
 c=mix(c,vec3(.81,.94,1.),dust);
 return mix(c,vec3(.052,.098,.199),smile*(1.-smoothstep(-1.36,-1.26,p.x)));
}
void main(){
 vec3 n=normalize(eyeNormal);
 if(n.z<0.)n=-n;
 vec3 p=vec3(point.x,abs(point.y),point.z);
 if(surface==3){color=vec4(glassEye(n),1.);return;}
 if(surface==9){color=vec4(bubble(n),1.);return;}
 vec3 key=normalize(vec3(-.54,.84,.63));
 vec3 edge=normalize(vec3(.54,.56,-.59));
 float sky=sat(.5+.5*n.y);
 float fill=sat(.46+.52*dot(n,key));
 float back=sat(dot(n,edge));
 float fresnel=pow(1.-sat(n.z),2.8);
 float occlusion=1.-sat(ao);
 float pearl=lightbox(n,vec3(-.40,.54,.74),vec3(.5,.89,0.),.174,.086);
 float panel=lightbox(n,vec3(.52,.54,.64),vec3(-.52,.85,0.),.19,.108);
 float strip=lightbox(n,vec3(.80,.49,.29),vec3(.42,.37,-.84),.5,.085);
 float lobe=pow(sat(dot(n,normalize(vec3(-.39,.58,.72)))),14.);
 float softbox=.45*pearl+.31*panel+.45*strip+.143*lobe;
 vec3 glow=vec3(.35,.63,.94)*sq(back);
 vec3 rim=vec3(.39,.63,.88)*fresnel;
 vec3 c;
 if(surface==0||surface==1||surface==2){
   float illumination=.68*fill+.32*sky;
   vec3 sea=mix(vec3(.033,.187,.531),vec3(.291,.592,.934),smoothstep(.03,.94,illumination));
   // 海蓝向天蓝柔和过渡，暗部从奶白腹面获得一层暖色反光。
   sea+=vec3(.156,.162,.092)*pow(sky,3.);
   sea+=vec3(.082,.024,.052)*spot(n.xy,vec2(-.25,-.67),vec2(1.12,.43));
   sea+=vec3(.004,.119,.132)*sq(back);
   sea+=vec3(.065,.032,.087)*pow(1.-sky,2.);
   if(surface==1){
     // 鳍根转深，向薄鳍尖过渡到浅蓝，保留转动时的高光。
     sea*=vec3(.65,.793,.94);
     sea=mix(sea,vec3(.32,.79,1.),.46*smoothstep(1.26,1.65,p.y));
   }
   vec3 lacquer=mix(vec3(.79,.91,1.),vec3(1.,.99,.961),sat(pearl+lobe));
   sea=mix(sea,vec3(.71,.873,1.),sat(.55*sq(back)+.35*fresnel));
   float reflection=.445*pearl+.285*panel+.59*strip+.182*lobe;
   reflection+=.22*lightbox(n,vec3(-.525,.397,.754),vec3(.42,.916,0.),.075,.049);
   float windowLight=lightbox(n,vec3(-.77,.46,.32),vec3(.27,.69,-.36),.080,.34);
   sea=mix(sea,lacquer,sat(reflection+.235*windowLight));
   sea+=.133*glow;
   sea+=vec3(.108,.103,.061)*spot(n.xy,vec2(.36,.815),vec2(.31,.215));
   // 吻端的奶白从微笑上方扫向脸颊，在下巴处逐渐露出浅浅的鲸腹褶纹。
   float border=.006-.352*(1.-pow(1.-sat((p.x+1.455)/.94),2.55));
   border-=.054*spot(p.xy,vec2(-1.26,.61),vec2(.19,.236));
   float milk=ink(p.z-border)*(1.-smoothstep(.37,.89,p.x));
   float porcelain=sat(.37+.43*n.z-.235*n.x+.27*n.y);
   vec3 cream=mix(vec3(.627,.692,.825),vec3(1.,.994,.982),porcelain);
   cream+=vec3(.093,.045,.008)*sq(1.-sky);
   cream+=.028*softbox+.061*glow;
   cream-=vec3(.032,.047,.059)*fresnel;
   cream+=vec3(.027,.012,.005)*spot(n.xy,vec2(.13,-.59),vec2(.74,.39));
   if(surface==0){
     float fold=p.y/(.188+.077*sat((-p.x-.63)*1.4));
     float ridge=cos(6.28318*fold);
     float throat=smoothstep(.20,.41,-p.z)*(1.-smoothstep(.60,.79,-p.z))
                 *(1.-smoothstep(.52,.80,p.y))*(1.-smoothstep(-1.12,-.49,p.x));
     cream+=throat*(.017*sin(6.28318*fold)-.044*pow(.5-.5*ridge,5.))*vec3(.90,.83,.59);
     vec3 body=mix(sea,cream,milk);
     c=facePaint(body,p);
     float under=spot(p.xz,vec2(.079,-.395),vec2(.23,.162))*smoothstep(.52,.81,p.y);
     float cushion=spot(p.xz,vec2(-.09,.132),vec2(.355,.37))*smoothstep(.53,.86,p.y);
     // 耳罩离开后消去接触阴影和头部烘焙阴影，胸鳍与尾部的遮蔽保持原样。
     float contact=smoothstep(.58,1.,listening);
     c*=1.-.245*under-.27*cushion*contact;
     if(p.x<.7)occlusion*=contact;
   }else c=surface==1?sea:cream;
   c*=1.-occlusion*vec3(.54,.43,.31);
 }else{
   // 耳垫、磨砂金属、镀金环与搪瓷星标分开着色，减少纯白过曝。
   float sheen=pow(sat(dot(n,normalize(key+vec3(0.,0.,1.)))),27.);
   float glint=softbox+.34*sheen;
   float brushed=.5+.5*sin(n.x*6.3+1.3*n.y);
   if(surface==5){
     vec2 badge=p.xz-vec2(-.043,.19);
     float gold=sat(.03+.59*fill+.21*sky+.50*badge.y-.28*badge.x);
     float streak=exp(-sq((badge.y-.56*badge.x-.056)/.049));
     c=mix(vec3(.64,.244,.058),vec3(1.,.833,.403),gold);
     c+=vec3(.22,.27,.24)*glint+.14*brushed*vec3(.94,.69,.25)+.12*rim;
     c=mix(c,vec3(1.,.923,.698),.63*streak);
     if(p.y>1.189){
       float facet=dot(n.xy,vec2(-.594,.804));
       c+=vec3(.128,.117,.088)*facet;
       c+=vec3(.083,.11,.19)*spot(badge,vec2(-.042,.057),vec2(.122,.059));
     }
     // 戴稳时星徽亮一下，随后保留原有的暖色反光。
     float sparkle=smoothstep(.69,.84,listening)*(1.-smoothstep(.84,1.,listening));
     if(p.y>1.189)c=mix(c,vec3(1.,.96,.77),.74*sparkle);
     float gleam=exp(-sq((badge.x+.48*badge.y-1.13*sin(t*.71))/.083));
     c=mix(c,vec3(1.,.964,.83),listening*.62*gleam);
   }else if(surface==8){
     c=mix(vec3(.31,.392,.57),vec3(.90,.95,1.),.23+.65*sky);
     c+=vec3(.99,.99,1.)*(.28*glint+.135*brushed)+.27*glow+.14*rim;
   }else{
     c=mix(vec3(.026,.054,.126),vec3(.167,.241,.375),.68*fill+.26*sky);
     if(surface==7)c+=vec3(.054,.082,.146);
     float disk=step(1.172,p.y);
     float cushion=step(.86,p.y)*step(p.y,1.045)*step(p.z,.528);
     float seam=exp(-sq((p.y-.968)/.009));
     c*=1.-.26*cushion*seam;
     c+=.25*rim+.13*glow+vec3(.28,.34,.46)*glint*(1.-.76*disk);
     c+=disk*vec3(.072,.123,.196)*spot(p.xz,vec2(-.113,.344),vec2(.20,.085));
     c+=disk*vec3(.062,.064,.097)*spot(p.xz,vec2(.015,.041),vec2(.143,.034));
     c*=1.-disk*.33*smoothstep(.171,.223,length(p.xz-vec2(-.043,.19)));
   }
   c*=1.-occlusion*.45;
 }
 color=vec4(clamp(c,0.,1.),1.);
}\r
`,i=`#version 300 es
// 在球面上沿经度自转。背光面和星环按固定光照计算，前后的环分别被球身遮挡。
precision highp float;
in vec2 uv;
uniform sampler2D world;
uniform float turn;
uniform float day;
uniform float zoom;
uniform vec2 viewport;
out vec4 color;
float saturate(float x){return clamp(x,0.,1.);}
void main(){
 // 画布铺满卡片，用同一个长度单位投影两轴，宽卡片上的行星也保持正圆。
 float scale=min(viewport.x*1.02,viewport.y*1.05);
 vec2 xy=uv*viewport/scale*1.64/zoom;
 vec2 p=mat2(.947,.321,-.321,.947)*xy;
 float d=length(p);
 float h=max(0.,.66*xy.x-.68*xy.y);
 vec3 light=mix(vec3(.63,.93,1.),vec3(1.,.875,.675),day);
 vec3 atm=mix(vec3(.23,.57,1.),vec3(1.,.50,.23),day);
 vec3 base=mix(vec3(.035,.055,.13),vec3(.155,.073,.133),day);
 vec3 clouds=mix(vec3(.265,.63,1.),vec3(.93,.51,.25),day);
 vec4 outColor=vec4(0.);
 float glowDist=max(0.,d-1.);
 outColor.rgb=atm*.77+light*.23;
 outColor.a=(.67*exp(-glowDist*28.)+.28*exp(-glowDist*5.))*(h+.16);
 if(d<1.003){
  float z=sqrt(max(0.,1.-d*d));
  vec3 normal=vec3(xy,z);
  vec3 worldP=vec3(p.x,p.y*.98-z*.199,z*.98+p.y*.199);
  float lon=atan(worldP.x,worldP.z)/6.283185+.5+turn;
  float lat=asin(clamp(worldP.y,-1.,1.))/3.141593+.5;
  vec3 map=texture(world,vec2(lon,lat)).rgb;
  float detail=clamp(1.13*map.r+.17*map.g-.13,0.,1.);
  float lambert=saturate(dot(normal,normalize(vec3(.76,-.63,-.265))));
  float withBand=.84+.15*sin(lat*319.+map.g*9.);
  float diff=pow(saturate(lambert*1.28),.84)*withBand;
  vec3 surface=mix(clouds*.55,light,pow(detail,1.3))+.21*map.b;
  vec3 sphere=base*(.51+.78*detail)+surface*diff+.085*clouds*map.g*detail+
   atm*pow(d,13.)*(.08+.47*h)+light*pow(d,94.)*(.16+h*.77);
  sphere+=map.b*vec3(.14,.079,.035)*(.48+diff);
  vec4 planet=vec4(sphere,1.);
  outColor=mix(outColor,planet,1.-smoothstep(.993,1.003,d));
 }
 float r=length(p/vec2(1.,.197));
 if((p.y>0.||d>1.)&&r>1.09&&r<1.72){
  float a=r<1.13?.08:r<1.15?.49:r<1.17?.028:r<1.32?.68:r<1.35?.075:r<1.41?.59:r<1.47?.33:r<1.5?.034:r<1.514?.36:r<1.58?.055:r<1.59?.38:.021;
  float streak=texture(world,vec2(atan(p.x,p.y*5.)/6.283185+turn*1.24,r*.54)).g;
  float factor=saturate(a*(.64+.155*sin(r*319.)*saturate(.007/max(fwidth(r),.0001))+.42*streak)*(.72+.22*xy.x));
  float opacity=factor+outColor.a*(1.-factor);
  outColor.rgb=(outColor.rgb*outColor.a*(1.-factor)+(light+.075)*factor)/max(.001,opacity);
  outColor.a=opacity;
 }
 float moonPhase=turn*6.283185*(39./25.)+1.47;
 vec2 moon=vec2(cos(moonPhase)*1.49,sin(moonPhase)*.49);
 float nearSide=sin(moonPhase);
 if(nearSide>0.||d>1.){
   float md=length(p-moon);
   outColor=mix(outColor,vec4(light,.62),exp(-md*75.));
   float radius=.035;
   vec3 small=normalize(vec3((p-moon)/radius,sqrt(max(.0001,1.-md*md/(radius*radius)))));
   vec3 satellite=base*1.6+light*max(0.,dot(small,normalize(vec3(.92,-.48,.24))));
   outColor=mix(outColor,vec4(satellite,1.),1.-smoothstep(radius-.008,radius+.006,md));
 }
 // 让透明区的颜色保持为零。输出前先把颜色乘上透明度。
 float alpha=saturate(outColor.a);
 color=vec4(clamp(outColor.rgb,0.,1.)*alpha,alpha);
}\r
`,a=`#version 300 es
out vec2 uv;
void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2))*2.-1.;uv=p*vec2(1.,-1.);gl_Position=vec4(p,0.,1.);}`,o=(e,t,n,r=9)=>e+(t-e)*(1-Math.exp(-r*n)),s=(e,t,n)=>Math.max(t,Math.min(n,e)),c=()=>+!![`day`,`paper`].includes(document.documentElement.dataset.theme||`night`);async function l(l,u,d){let f=u===`whale`,p=l.getContext(`webgl2`,{alpha:!0,depth:f,antialias:!0,premultipliedAlpha:!0,powerPreference:`low-power`});if(!p)return null;let m=p,h=[],g=(e,t)=>{let n=m.createShader(e);if(h.push(()=>m.deleteShader(n)),m.shaderSource(n,t),m.compileShader(n),!m.getShaderParameter(n,m.COMPILE_STATUS))throw Error(m.getShaderInfoLog(n)||`shader`);return n},_=m.createProgram();h.push(()=>m.deleteProgram(_));let v=()=>{for(;h.length;)h.pop()()};try{if(m.attachShader(_,g(m.VERTEX_SHADER,f?n:a)),m.attachShader(_,g(m.FRAGMENT_SHADER,f?r:i)),m.linkProgram(_),!m.getProgramParameter(_,m.LINK_STATUS))throw Error(m.getProgramInfoLog(_)||`program`);m.useProgram(_);let u=e=>m.getUniformLocation(_,e),p=await fetch(f?`/assets/whale-model.gz?v=2`:`/assets/orbit-map.webp`,{signal:d});if(!p.ok)throw Error(`场景资源读取失败`);if(f){let e=await p.arrayBuffer(),t=new Uint8Array(e,0,2);if(t[0]===31&&t[1]===139){let t=new Blob([e]).stream().pipeThrough(new DecompressionStream(`gzip`));e=await new Response(t).arrayBuffer()}if(d.aborted)return v(),null;let[n,r]=new Uint32Array(e,0,2);if(!n||!r||8+n*12+r*2!==e.byteLength)throw Error(`模型不完整`);let i=(e,t)=>{let n=m.createBuffer();h.push(()=>m.deleteBuffer(n)),m.bindBuffer(e,n),m.bufferData(e,t,m.STATIC_DRAW)},a=new Uint8Array(e,8,n*12),c=new Uint16Array(e,8+n*12,r),f=new Uint16Array(r),g=0,_=r;for(let e=0;e<r;e+=3){let t=a[c[e]*12+9],n=t>=5&&t<=8;n&&(_-=3),f.set(c.subarray(e,e+3),n?_:g),n||(g+=3)}i(m.ARRAY_BUFFER,a),i(m.ELEMENT_ARRAY_BUFFER,f),[m.SHORT,m.BYTE,m.UNSIGNED_BYTE].forEach((e,t)=>{m.enableVertexAttribArray(t),m.vertexAttribPointer(t,3,e,t===1,12,[0,6,9][t])}),m.enable(m.DEPTH_TEST),m.blendFunc(m.CONSTANT_ALPHA,m.ONE_MINUS_CONSTANT_ALPHA);let y=()=>m.drawElements(m.TRIANGLES,r-g,m.UNSIGNED_SHORT,g*2);function b(e){if(e>=.54){m.drawElements(m.TRIANGLES,r,m.UNSIGNED_SHORT,0);return}if(m.drawElements(m.TRIANGLES,g,m.UNSIGNED_SHORT,0),e===0)return;m.colorMask(!1,!1,!1,!1),y(),m.colorMask(!0,!0,!0,!0),m.depthFunc(m.EQUAL),m.enable(m.BLEND);let t=e/.54;m.blendColor(0,0,0,t*t*(3-2*t)),y(),m.disable(m.BLEND),m.depthFunc(m.LESS)}let x=()=>Number(document.body.classList.contains(`has-music`)),S=u(`angles`),C=u(`t`),w=u(`listening`),T=.53,E=-.157,D=T,O=E,k=D,A=O,j=x(),M=()=>matchMedia(`(prefers-reduced-motion: reduce)`).matches,N=e=>{if(e.pointerType===`touch`||e.buttons||M()||l.closest(`.arranging`)||document.querySelector(`dialog[open]`))return;let t=l.getBoundingClientRect(),n=(e.clientX-t.x-t.width/2)/Math.max(t.width,innerWidth*.215),r=(e.clientY-t.y-t.height/2)/Math.max(t.height,innerHeight*.36);k=Math.PI*.5+1.19*Math.tanh(n),A=-.084-.355*Math.tanh(r)};function P(){k=T,A=E}let F=new AbortController,I={passive:!0,signal:F.signal};return window.addEventListener(`pointermove`,N,I),document.documentElement.addEventListener(`pointerleave`,P,I),window.addEventListener(`blur`,P,I),h.push(()=>F.abort()),{busy:()=>j!==x()||Math.abs(k-D)+Math.abs(A-O)>.004,draw(e,t){D=o(D,k,t,8.6),O=o(O,A,t,8.6),m.viewport(0,0,l.width,l.height),m.clear(m.COLOR_BUFFER_BIT|m.DEPTH_BUFFER_BIT),m.uniform2f(S,D,O);let n=x();j=l.dataset.active?s(j+(n?t/.48:-t/.4),0,1):n,m.uniform1f(w,j),m.uniform1f(C,e),b(j);let r=j===1?`on`:j===0?`off`:`moving`;l.dataset.headphones!==r&&(l.dataset.headphones=r),l.dataset.yaw=String(Math.round(D*180/Math.PI)),l.dataset.pitch=String(Math.round(O*180/Math.PI))},dispose:v}}let y=await createImageBitmap(await p.blob());if(d.aborted)return y.close(),v(),null;let b=m.createTexture();h.push(()=>m.deleteTexture(b)),m.bindTexture(m.TEXTURE_2D,b),m.texParameteri(m.TEXTURE_2D,m.TEXTURE_MIN_FILTER,m.LINEAR_MIPMAP_LINEAR),m.texParameteri(m.TEXTURE_2D,m.TEXTURE_MAG_FILTER,m.LINEAR),m.texParameteri(m.TEXTURE_2D,m.TEXTURE_WRAP_T,m.CLAMP_TO_EDGE),m.texParameteri(m.TEXTURE_2D,m.TEXTURE_WRAP_S,m.REPEAT),m.texImage2D(m.TEXTURE_2D,0,m.RGBA,m.RGBA,m.UNSIGNED_BYTE,y),m.generateMipmap(m.TEXTURE_2D),y.close();let x=c(),S=0,C=.27,w=u(`turn`),T=u(`day`),E=u(`zoom`),D=u(`viewport`);m.uniform1i(u(`world`),0);let O=l.parentElement,k=O.closest(`.workbench`),A,j=!1,M=!1,N=0,P=0,F=10,I=0;h.push(()=>{M=!0,A?.dispose(),delete l.dataset.horizon,delete l.dataset.optics});function L(){j=!0,t(async()=>{let{createHorizon:e}=await import(`./render.CkxNuvXy.js`);return{createHorizon:e}},[]).then(({createHorizon:e})=>{M||d.aborted||m.isContextLost()||(A=e(m),l.dataset.optics=`ready`,O.dataset.gravity&&(N=1))}).catch(()=>{})}return{busy:()=>!!O.dataset.gravity||N>0||Math.abs(x-c())>.005,draw(t,n){if(!j&&k?.hasAttribute(`data-lyrics`)&&L(),m.useProgram(_),x=o(x,c(),n,5),S=o(S,+!!l.parentElement?.matches(`:hover`),n,5),C=(C+n*(.041+.046*S))%25,m.viewport(0,0,l.width,l.height),m.uniform2f(D,l.width,l.height),m.uniform1f(T,s(x,0,1)),m.uniform1f(w,C),m.uniform1f(E,1+.052*S),m.drawArrays(m.TRIANGLES,0,3),l.dataset.longitude=String(Math.round(C*360)%360),!A)return;let r=O.dataset.gravity;if(!r&&!N){P=0,I=0;return}let i=r===`pull`;i?P||=performance.now():P=0;let a=i?s((performance.now()-P)/e,0,1):0,u=s((a-.8)/.2,0,1),d=u*u*(3-2*u),f=r?1-d:0;if((N=r?Math.min(f,N+n*6.5):Math.max(0,N-n*6.5))<=0){delete l.dataset.horizon;return}l.dataset.horizon||(l.dataset.horizon=`live`),F+=n*(i?2.8:1.3);let p=Math.sin(a*Math.PI);I=o(I,r===`near`?0:1,n,17);let h=.87+I*.13-d*.11;try{A.draw(F,N,h,.74+.26*I+.32*p)}catch{m.bindFramebuffer(m.FRAMEBUFFER,null),m.activeTexture(m.TEXTURE0),m.disable(m.BLEND),A.dispose(),A=void 0,N=0,delete l.dataset.optics,delete l.dataset.horizon}},dispose:v}}catch(e){throw v(),e}}export{l as createModel};