#version 300 es
precision highp float;
in vec2 uv;
out vec4 pixel;
uniform sampler2D coast, planes, boat, kites;
uniform vec2 travel;
uniform float phase, dark, anchor, rise;
const vec2 paper = vec2(1816.,866.);
const vec3 amber = vec3(1.,.69,.29);

float grain(vec2 p) {
  vec3 h = fract(p.xyx * vec3(.1031,.11369,.13787));
  h += dot(h,h.yzx + 19.19);
  return fract((h.x+h.y)*h.z);
}
float falloff(vec2 delta, float r) {
  return 1.-smoothstep(0.,r,length(delta));
}
// Feathered tips trail the shoulder. Each bird alternates between a glide and a short beat.
float gull(vec2 point, vec2 center, float size, float offset) {
  float t = phase+offset;
  center += vec2(81.*sin(phase)+12.*sin(2.*t),22.*sin(t)+7.*cos(3.*t));
  vec2 v = (point-center)/size;
  float a = abs(v.x);
  float flap = smoothstep(-.24,.78,sin(3.*t));
  float beat = sin(16.*phase+offset*3.-1.3*a);
  float y = v.y + v.x*(.21+.12*sin(t)) + .25*sqrt(a) - .13*a*a
            + a*(.13+flap*.46*beat);
  float ink = max(.105*(1.-a), .068*max(0.,1.-abs(a-.43)*2.));
  float wing = (1.-smoothstep(ink,ink+.058,abs(y)))*(1.-smoothstep(.89,1.,a));
  return max(wing,1.-smoothstep(.115,.16,length(v*vec2(.64,1.))));
}
float fronds(vec2 p, vec2 center,float radius) {
  vec2 q=(p-center)/radius;
  return (1.-smoothstep(.64,1.12,length(q))) * (.36 + .64*smoothstep(.06,.6,length(q)));
}
vec4 pose(vec2 coord,float frame) {
  vec2 cell=vec2(mod(frame,8.),floor(mod(frame,32.)/8.));
  return texture(kites,(cell+clamp(coord,.01,.99))/vec2(8,4));
}
// Match the 32 orthographic poses of the bent cross spar. A gust moves
// the bridle first, then travels along the loose paper tail.
vec3 kite(vec3 ink,vec2 point,float sky) {
  float a = phase*3. + .45*sin(phase*2.);
  vec2 apex = vec2(anchor>900. ? 935. : 851.,134.)
    + vec2(43.*sin(phase)+12.*sin(a),22.*cos(phase*2.)+8.*cos(a)) - travel*1.8;
  vec2 q = point-apex;
  float line=clamp(q.y/(541.-apex.y),0.,1.);
  float arc=mix(apex.x,824.,line)-sin(3.14159*line)*(38.+9.*sin(a));
  float thread=(1.-smoothstep(.11,1.16,abs(point.x-arc)))*step(0.,q.y);
  ink=mix(ink,vec3(.35,.19,.12),.5*thread*sky);
  float len=q.y-24.;
  if(len>0. && len<125.) {
    float u=len/125.;
    float wind=.2+.25*cos(a);
    float trail=wind*20. - 56.*u + (6.+12.*u)*sin(u*8.-phase*6.)*smoothstep(.0,.22,u);
    float ribbon=q.x-trail;
    float wide=1.+1.5*pow(abs(sin(u*14.-phase*6.)),2.);
    float strip=1.-smoothstep(wide-.6,wide+.7,abs(ribbon));
    ink=mix(ink, mix(vec3(.79,.22,.08),vec3(.96,.55,.07),step(.66,fract(u*4.))),
            strip*(1.-smoothstep(.8,1.,u)));
  }
  if(abs(q.x)<42. && abs(q.y)<42.) {
    vec2 coord=q/84.+.5;
    float f=a*5.092958;
    vec4 sail=mix(pose(coord,floor(f)),pose(coord,floor(f)+1.),fract(f));
    ink=mix(ink,sail.rgb,sail.a);
  }
  return ink;
}
void main(){
  vec2 p = (uv-.5)*paper*.987 + .5*paper;
  vec3 mask = texture(planes,p/paper).rgb;
  p += travel*(.14+mask.r);
  vec2 point=p;
  float surf = mask.g;
  float sky = mask.b;
  float swell=0.;
  if(p.y<465. && p.x>855.) {
    // Drift the distant bank independently of the red disk and roof lines.
    float cloud = smoothstep(225.,270.,distance(p,vec2(1254.,359.))) *
       (1.-smoothstep(1510.,1610.,p.x))*smoothstep(850.,940.,p.x);
    p.x += sky*cloud*(19.*sin(phase)+5.*sin(2.*phase));
  }
  if(p.x>800. && p.y>235. && p.y<635.) {
    float leaf = fronds(p,vec2(879,504),47.) + fronds(p,vec2(1013,483),35.)
          + fronds(p,vec2(1294,421),48.) + fronds(p,vec2(1776,368),77.)
          + fronds(p,vec2(1706,437),60.) + fronds(p,vec2(1447,555),51.);
    p += leaf*vec2(3.4*sin(3.*phase+p.x*.03)+1.15*sin(7.*phase+p.y*.09),
                   1.7*cos(4.*phase+p.x*.045));
  }
  if(surf>.001) {
    float deep = smoothstep(644.,866.,p.y);
    // Compress the wave train toward the horizon and let it break diagonally.
    float wave = 180.*log(1.+(p.y-625.)*.013);
    float run = wave*.215 + p.x*.008 - phase*4.;
    swell = sin(run)+.53*sin(1.65*run+.45*sin(p.x*.025)+.6*phase);
    float foam = smoothstep(1150.,1630.,p.x) * sin(3.*phase+p.y*.049);
    p += surf*(vec2((4.+5.*deep)*cos(run)+8.*foam, (1.+3.1*deep)*swell+2.*foam)
      + vec2(1.8,.45)*sin(p.y*.78+p.x*.063-8.*phase));
  }
  // Lift the printed sun in the sky plane only. Keep the silhouette pinned
  // to the shore, and carry the same displacement into the evening grade.
  vec2 sunCenter=vec2(1254.,359.);
  vec2 lift=vec2(36.,90.)*rise;
  float solarMask=sky*(1.-smoothstep(228.,315.,distance(p,sunCenter)));
  vec2 skyPoint=p+lift*solarMask;
  vec3 c = texture(coast,skyPoint/paper).rgb;
  c += vec3(-.055,.018,.065)*rise*sky;
  float radius=length(skyPoint-sunCenter);
  if(radius>227. && radius<285. && sky>.85) {
    vec2 axis=skyPoint-sunCenter;
    float angle=atan(axis.y,axis.x);
    float ticks=1.-smoothstep(.04,.28,abs(sin(angle*48.)));
    float edge=mod(floor(angle*48./3.14159+.5),4.)==0. ? 270. : 249.;
    float ray=ticks*smoothstep(228.,231.,radius)*(1.-smoothstep(edge-2.,edge,radius));
    c=mix(c,vec3(.77,.29,.12),.8*ray*(1.-dark));
  }
  if(surf>.001) {
    float glitter = sin(p.y*.78 + 8.*phase + 1.5*sin(p.x*.12))*sin(p.x*.15+p.y*.13-7.*phase);
    float reflection = falloff(vec2((p.x-1110.)*.68,0),114.);
    c += surf*(.038*swell + vec3(1.,.88,.48)*smoothstep(.56,1.,glitter)*(.16+.52*reflection));
  }
  if(point.x>645. && point.x<1050. && point.y<545. && dark<.78) c=mix(kite(c,point,sky),c,smoothstep(.57,.78,dark));
  if(point.y>530.-76.*rise && abs(point.x-anchor)<270.) {
    // Hinge the flag at the mast, roll about the waterline, then reflect the hull.
    // The boat sits nearer than the skyline. Keep it on the water as
    // the distant shore recedes behind the controls.
    vec2 b=(point-vec2(anchor,776.-76.*rise)+travel*(1.05-mask.r)) / (anchor>900.?.66:1.);
    b -= vec2(13.*sin(phase)+3.*cos(4.*phase), 4.3*sin(4.*phase)+1.9*sin(7.*phase+.5));
    float roll=.021*sin(4.*phase+.85)+.009*sin(7.*phase);
    b=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*b;
    b.y += smoothstep(-40.,14.,b.x)*(1.-smoothstep(-138.,-120.,b.y))*3.2*sin(b.x*.1-10.*phase);
    vec2 dims=vec2(400,209), pivot=vec2(200,184);
    vec4 hull=texture(boat,(b+pivot)/dims);
    if(b.y>0.) {
      float rip=sin(b.y*.47+b.x*.02-6.*phase)+.5*sin(b.y*1.4+7.*phase);
      vec2 r=vec2(b.x+rip*12., -b.y*1.34+3.*rip);
      vec4 mirror=texture(boat,(r+pivot)/dims);
      c=mix(c,mirror.rgb,mirror.a*.47*(1.-smoothstep(0.,74.,b.y)));
    }
    c*=1.-.45*falloff(vec2(b.x*.1,b.y-2.),22.);
    c=mix(c,hull.rgb,hull.a);
    sky*=1.-hull.a;
  }
  float birds=0.;
  if(point.x>740. && point.x<1250. && point.y<395. && point.y>140.) {
    vec2 f=point+travel*.36;
    birds=max(gull(f,vec2(965,250),29.,.1),gull(f,vec2(917,288),22.,.6));
    birds=max(birds,gull(f,vec2(970,305),17.,1.2));
    birds=max(birds,gull(f,vec2(1024,286),21.,.9));
    birds=max(birds,gull(f,vec2(1071,302),16.,.4));
  }
  // The middle stop keeps the paper light under the title while the
  // architecture cools and the last sunlight catches the breaking surf.
  float blueHour=smoothstep(.5,1.,dark);
  float afterglow=smoothstep(.0,.5,dark)*(1.-blueHour);
  vec3 evening=c;
  if(afterglow>.001){
    float glow=falloff(point-vec2(1254.,359.),520.);
    float sun=smoothstep(.29,.56,c.r-c.g)*(1.-smoothstep(220.,235.,distance(skyPoint,sunCenter)))*sky;
    vec3 peach=mix(vec3(.81,.41,.43),vec3(1.,.76,.43),smoothstep(.0,.76,uv.y));
    vec3 sunset=mix(c*vec3(1.,.97,.94),c*peach+vec3(.04,.01,.045),smoothstep(.13,.68,uv.x));
    sunset+=sun*vec3(.17,.33,.17)+glow*vec3(.12,.045,.0);
    vec3 dusk=c*vec3(.81,.59,.6)+vec3(.072,.025,.095);
    dusk+=surf*vec3(.57,.205,.027)*smoothstep(.42,1.,c.r);
    evening=mix(dusk,sunset,sky);
    evening+=amber*(.96*falloff(point-vec2(1650,124),21.)+.55*falloff(point-vec2(1133,430),16.));
  }
  vec3 grade=mix(c,evening,afterglow);
  if(blueHour>.001) {
    float luminance = dot(c,vec3(.27,.65,.08));
    vec3 night = mix(vec3(.015,.065,.115),vec3(.36,.65,.68),luminance*luminance);
    night+=vec3(.31,.066,.028)*max(0.,c.r-c.g);
    float moon = (1.-smoothstep(214.,222.,distance(skyPoint,sunCenter)))*sky;
    vec3 air = mix(vec3(.026,.115,.21),vec3(.2,.415,.485),uv.y);
    vec2 street = point / vec2(5.,7.);
    float window = smoothstep(.78,.99,grain(floor(street))) * smoothstep(.43,.94,c.r)
                  * step(point.y,631.) * smoothstep(535.,602.,point.y)
                  * falloff(fract(street)-.5,.64);
    window+=.54*(falloff(point-vec2(1132,430),14.)+falloff(point-vec2(1168,431),13.));
    window+=.64*falloff(vec2(mod(point.x-962.,24.)-12.,point.y-603.),9.)
           *step(968.,point.x)*step(point.x,1100.);
    night=mix(night,amber,clamp(window*1.14,0.,1.));
    float star = grain(floor(point/21.));
    vec2 seed=vec2(fract(star*81.),fract(star*197.));
    float fleck = smoothstep(805.,958.,point.x)*step(.89,star)*falloff(mod(point,21.)-(seed*16.+2.5),1.7)*(.52+.4*cos(3.*phase+star*82.));
    air+=.24*(luminance-.88)+fleck+.31*falloff(point-vec2(1254,359),430.);
    night=mix(night,air,sky);
    night=mix(night,vec3(1.,.84,.59)+.5*(luminance-.6),moon);
    night+=surf*vec3(.46,.33,.19)*smoothstep(.62,.96,c.r);
    night+=surf*amber*falloff(vec2((point.x-1140.)*.27,swell*14.),50.)*.26;
    vec2 lamp=point-vec2(1650.,124.);
    float angle=.11+.135*sin(phase*2.);
    float beam=(1.-smoothstep(.0,.083,abs(lamp.y/max(1.,-lamp.x)-angle)))
              * smoothstep(-820.,-40.,lamp.x)*step(lamp.x,0.)*sky;
    night+=amber*(.45*beam + 1.1*falloff(lamp,28.) + .3*falloff(lamp,86.));
    grade=mix(grade,night,blueHour);
  }
  pixel=vec4(mix(grade,vec3(.05,.23,.234)*(1.-dark*.7),birds*.95),1.);
}
