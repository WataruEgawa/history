// In bind space the upper lip sits at y=.056 and the canthi at y=.141.
// Move the painted and sculpted features together, before skinning. The
// eye joint still handles blinking, independent of this expression.
export const strain = `
  vEffort=clamp(expression[unitIndex],0.,1.);
  float lateral=abs(position.x);
  bool face=abs(surface.w+4.)<.4;
  bool browHair=abs(surface.w+3.)<.4 && position.z>.063 && lateral<.096 && position.y<.192;
  if (face || browHair) {
    float front=smoothstep(.04,.096,position.z);
    float jaw=1.-smoothstep(.043,.107,position.y);
    float mouth=1.-smoothstep(.006,.043,lateral);
    float chin=(1.-smoothstep(.051,.058,position.y))*mouth;
    float brow=(1.-smoothstep(.005,.021,abs(position.y-.167)))*(1.-smoothstep(.031,.079,lateral));
    float effort=vEffort*front;
    transformed.y-=effort*(.007*brow+.005*jaw+.0075*chin);
    transformed.x*=1.+.054*effort*mouth*jaw;
    transformed.z+=effort*(.002*brow-.004*chin);
    if(face) {
      transformed.x*=1.+vDye*.46*jaw;
      transformed.y-=vDye*.018*jaw;
    }
  }
`;

// Scaled elliptical masks follow the sockets, nose, cheek and jaw of the
// shared face topology. Use the swatch for reflectance and fine relief, not
// complexion: the vertex pigment remains specific to each original role.
export const complexion = `
  if (flesh) {
    vec2 skinUV=vec2(rest.x+.17*rest.z,rest.y)*6.8+vec2(.39+vDye,.16);
    vec3 texelSkin=texture2D(skinTile,skinUV).rgb;
    vec3 pore=texelSkin.r>.2?texelSkin-vec3(.715,.491,.348):vec3(0.);
    diffuseColor.rgb*=vec3(1.005,.968,.946)+pore*vec3(3.3,3.8,4.1);
    relief+=pore.g*.72;
    roughnessFactor+=.81*pore.g;
    if(faceSkin) {
      float lat=abs(rest.x);
      vec2 xy=vec2(lat,rest.y);
      float front=smoothstep(.019,.097,rest.z);
      float cheek=spot(xy,vec2(.071,.104),vec2(.037,.021))*front;
      float socket=spot(xy,vec2(.051,.146),vec2(.036,.022))*front;
      float nose=spot(xy,vec2(0.,.103),vec2(.028,.021))*front;
      float center=spot(xy,vec2(0.,.158),vec2(.047,.094))*front;
      float lidHeight=.14-.009*(1.-pow(clamp(abs(lat-.051)*38.,0.,1.),2.));
      float tired=spot(xy,vec2(.05,lidHeight-.006),vec2(.024,.0027))*front;
      float bridge=spot(xy,vec2(.008,.174),vec2(.002,.012))*front;
      float temple=smoothstep(.072,.121,lat);
      float hairline=smoothstep(.183,.244,rest.y+.035*temple+.13*pore.g);
      float lowerLid=spot(xy,vec2(.051,lidHeight),vec2(.019,.002))*front;
      float frown=spot(xy,vec2(.043,.161+lat*.076),vec2(.043,.007))*front;
      diffuseColor.rgb*=1.-.51*hairline-.19*temple-.22*lowerLid-.37*frown;
      diffuseColor.rgb*=1.+(cheek+.76*nose)*vec3(.052,-.106,-.086)
        -socket*vec3(.32,.41,.37)-tired*vec3(.16,.18,.15)-.33*bridge*vEffort;
      roughnessFactor-=.077*cheek+.096*center+.044*nose;
      // A recessed mouth with a narrow highlight on the lower lip.
      float mouthY=.0556-.0014*exp(-pow(abs(lat-.017)/.011,2.))+.0007*sin(rest.x*42.);
      float dy=rest.y-mouthY;
      float span=(1.-smoothstep(.024,.037,lat))*front;
      float part=vEffort*(1.-smoothstep(.012,.032,lat));
      float separation=(1.-smoothstep(.0008+.001*part,.002+.0015*part+footprint*.23,abs(dy)))*span;
      float arch=.0015*exp(-pow(abs(lat-.009)/.006,2.));
      float lip=(1.-smoothstep(.004,.009+arch,abs(dy)))*span;
      float naris=spot(xy,vec2(.012,.092),vec2(.0058,.003))*front;
      diffuseColor.rgb*=1.-lip*vec3(.116,.41,.32);
      diffuseColor.rgb*=1.-.93*separation;
      float teeth=span*vEffort*smoothstep(-.00014,.0011,dy)*(1.-smoothstep(.016,.028,lat));
      diffuseColor.rgb+=vec3(.325,.254,.182)*separation*teeth;
      diffuseColor.rgb*=1.-naris*vec3(.85,.92,.92);
      roughnessFactor+=.39*separation-.13*lip;
      // Short uneven stubble, clipped at the mouth, with a denser line
      // along the jaw and sideburns. Dissolve the tips as they go subpixel.
      if(motif< -3.9) {
        float cutoff=.034+.87*max(lat-.035,0.)+.017*smoothstep(.08,.11,lat);
        float jaw=1.-smoothstep(cutoff-.009,cutoff+.022,rest.y+.085*pore.g);
        float upper=spot(xy,vec2(.02,.073),vec2(.022,.011));
        float beard=max(jaw,upper)*(1.-lip)*smoothstep(-.02,.078,rest.z);
        float tip=smoothstep(.257,.43,speckle(vec3(skinUV*vec2(159.,101.),vDye)));
        float roots=(.76+vDye)*(1.+tip*.95*(1.-smoothstep(.0005,.004,footprint)));
        diffuseColor.rgb*=1.-min(1.52,roots)*beard*vec3(.49,.37,.23);
        roughnessFactor+=.092*beard;
      }
    }
  }
`;

// The emblem belongs to the invented player cast. The paired border, crest
// and field share the drape's pattern coordinates along a moving cloth chain.
export const embroidery = `
  if(vWear.z>.25) {
    bool scarf=vWear.z<.75;
    vec2 uvMark=vWear.xy;
    if(scarf) uvMark.y=fract(3.*uvMark.y);
    vec2 q=(uvMark-vec2(.5,scarf?.58:.465))*vec2(1.,scarf?2.1:1.73);
    float r=length(q);
    float aa=max(.003,footprint*(scarf?1.69:.71));
    float a=atan(q.y,q.x+.00001);
    float spoke=cos(a*(scarf?5.:8.));
    float petal=abs(r-.141-.054*spoke);
    float rays=max(abs(r-.27)-.035,.043*(.68-spoke));
    float lines=min(abs(r-.221),abs(r-.329));
    float rim=abs(abs(uvMark.x-.5)-.397);
    float width=min(min(petal-.023,lines-.008),min(rays,rim-.006));
    float crest=1.-smoothstep(-aa,aa,min(width,r-.055));
    float weight=(1.-smoothstep(.019,.085,footprint))*(1.-smoothstep(.82,.98,vWear.y));
    float circle=(1.-smoothstep(.315,.35,r));
    float stitch=weight*crest*(.88+.12*thread);
    diffuseColor.rgb*=1.-.42*weight*circle;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.68,.412,.147),stitch*.81);
    relief+=.32*stitch;
    metalnessFactor+=.32*stitch;
    roughnessFactor-=.16*stitch;
    thread=max(thread,stitch);
  }
`;

// A continuous patina beneath the higher-frequency scuffs. The low-contrast
// swatch keeps broad marks stationary on moving parts.
export const patina = `
  if(!flesh && !eye && !tress && vFinish.z<1.) {
    vec2 ageUV=clothUV+vec2(.18,vDye);
    float stain=texture2D(skinTile,ageUV*.73).g;
    stain=stain>.25?clamp((.491-stain)*15.,-.78,.86):0.;
    float scuff=speckle(rest*108.+vDye*27.)*visibility;
    float dirt=vWear.w*(.53+.42*stain+.14*scuff);
    float dust=clamp(dirt+.18*smoothstep(.29,.81,stain),0.,.85);
    if(hide || metalnessFactor>.2) {
      vec2 axis=vec2(.86,.51);
      float score=speckle(vec3(dot(clothUV,axis)*19.,dot(clothUV,vec2(-axis.y,axis.x))*510.,vDye));
      float scratch=smoothstep(.39,.49,score)*(1.-smoothstep(.001,.008,footprint));
      float worn=grain*.35+scuff*.51+stain*.41;
      roughnessFactor+=worn*.23-.092*scratch;
      relief+=worn*(hide?.36:.127)-.052*scratch;
      diffuseColor.rgb*=1.+worn*(hide?.51:.36);
      diffuseColor.rgb+=vec3(.046,.034,.023)*scratch;
    }
    vec3 silt=vec3(.102,.066,.04)*(.83+.19*scuff);
    diffuseColor.rgb=mix(diffuseColor.rgb,silt,dust*.71);
    roughnessFactor=mix(roughnessFactor,.92,dust);
    metalnessFactor*=1.-dust;
  }
`;
