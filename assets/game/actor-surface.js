// Each rank stays in one opaque skinned mesh. Stitching, skin, hair and
// polished surfaces use material tags in the actor's rest-space coordinates.
import { MeshStandardMaterial, DoubleSide, RepeatWrapping, TextureLoader } from './three.js';

import { strain, complexion, embroidery, patina } from './actor-visuals.js';

const silks = new WeakMap(),
  skins = new WeakMap();
function swatch(scene, cache, path) {
  if (typeof document === 'undefined') return null;
  if (!cache.has(scene)) {
    const map = new TextureLoader().load(path.href);
    map.wrapT = map.wrapS = RepeatWrapping;
    map.anisotropy = 2;
    cache.set(scene, map);
  }
  return cache.get(scene);
}

export function surface(scene, flashes, tone, stride, expression) {
  const mat = new MeshStandardMaterial({ vertexColors: true, side: DoubleSide });
  // Also expose the sampler to the scene's texture disposal pass.
  mat.brocade = swatch(scene, silks, new URL('./brocade.webp', import.meta.url));
  mat.complexion = swatch(scene, skins, new URL('./complexion.webp', import.meta.url));
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.expression = { value: expression };
    shader.uniforms.skinTile = { value: mat.complexion };
    shader.uniforms.flash = { value: flashes };
    shader.uniforms.stride = { value: stride };
    shader.uniforms.tone = { value: tone };
    shader.uniforms.brocadeTile = { value: mat.brocade };
    shader.vertexShader =
      `attribute vec4 surface;
      attribute vec4 wear;
      uniform float expression[24];
      varying vec4 vFinish;
      varying vec4 vWeave;
      varying float vDye;
      varying float vEffort;
      varying vec4 vWear;
      uniform float flash[24];
      uniform float tone[24];
      uniform int stride;
      ` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        int unitIndex=int(skinIndex.x)/stride;
        vFinish=vec4(surface.xyz,flash[unitIndex]);
        vWeave=vec4(uv,position.z,surface.w);
        vDye=tone[unitIndex];
        vWear=wear;
        ${strain}`,
      );
    shader.fragmentShader =
      `varying vec4 vFinish;
      varying vec4 vWeave;
      varying float vDye;
      varying float vEffort;
      varying vec4 vWear;
      uniform sampler2D brocadeTile;
      uniform sampler2D skinTile;
      float spot(vec2 p,vec2 center,vec2 radius) {
        vec2 d=(p-center)/radius;
        return exp(-dot(d,d));
      }

      float speckle(vec3 p) {
        p=fract(floor(p)*vec3(.1031,.11369,.13787));
        p+=dot(p,p.yzx+19.19);
        return fract((p.x+p.y)*p.z)-.5;
      }
      ` +
      shader.fragmentShader.replace(
        '#include <metalnessmap_fragment>',
        `
    #include <metalnessmap_fragment>
    float motif=vWeave.w;
    vec3 rest=vWeave.xyz;
    vec2 clothUV=vec2(rest.x+.37*rest.z, rest.y);
    float footprint=length(fwidth(clothUV));
    float visibility=1.-smoothstep(.009,.038,footprint);
    float grain=speckle(rest*689.)*(1.-smoothstep(.001,.012,footprint));
    float relief=0.;
    float thread=0.;
    bool eye=motif < -4.5;
    bool faceSkin=motif < -3.5 && !eye;
    bool tress=abs(motif+3.)<.4;
    bool flesh=faceSkin || abs(motif+1.)<.4;
    bool hide=abs(motif+2.)<.4;
    bool woven=motif>-.5 && (vFinish.x>.655 || abs(motif-9.)<.45);
    roughnessFactor=vFinish.x;
    metalnessFactor=vFinish.y;
    // The same soldier keeps his own complexion, dye and scuffing even as
    // the moving formation is re-packed into different draw slots.
    diffuseColor.rgb*=1.+vDye*(flesh?vec3(1.16,1.38,1.58):vec3(1.33,.71,.38));
    if (eye) {
      // The iris is painted onto the same curved surface as the sclera.
      // Its upper part disappears under the lid instead of sitting on top.
      vec2 delta=vec2(abs(rest.x)-.0492,rest.y-.1418);
      float radius=length(delta), aa=max(.0005,footprint*.43);
      float fibers=sin(21.*atan(delta.y,delta.x+.00001)+4.*sin(732.*delta.y));
      vec3 iris=vec3(.084,.037,.017)*(.9+.2*fibers-41.*delta.y);
      iris*=.26+.74*(1.-smoothstep(.006,.0093,radius));
      iris=mix(vec3(.005,.004,.006),iris,smoothstep(.004,.004+aa,radius));
      diffuseColor.rgb=mix(iris,diffuseColor.rgb*.71,smoothstep(.0094,.0094+aa,radius));
      vec2 glint=vec2(rest.x-(sign(rest.x)*.0492-.0032),rest.y-.1446);
      diffuseColor.rgb+=vec3(.96,.86,.74)*(1.-smoothstep(.001,.002+aa*.21,length(glint)))*visibility;
    }
    if (tress) {
      float lock=clothUV.x+.016*sin(rest.y*17.+rest.z*14.)+.002*sin(rest.x*91.);
      float strands=sin(lock*1227.)*.38+sin(lock*523.)*.35+sin(lock*148.)*.27;
      relief=.092*strands;
      diffuseColor.rgb*=.96+.98*strands*visibility;
      roughnessFactor+=.072+.08*strands*visibility;
    }
    ${complexion}
    if (woven) {
      // Compressive folds curl around arms and knees. The broad component
      // still reads at play distance; the actual weave fades below a pixel.
      float fall=clothUV.x+.043*sin(6.*rest.y+rest.z*11.);
      float tension=sin(27.*fall+3.*rest.y);
      float gather=sin(51.*rest.y+14.*rest.z+9.*fall+1.7*tension);
      float bias=sin(23.*rest.y-18.*fall);
      float tuck=sin(43.*fall+14.*rest.z+1.6*bias+.6*gather);
      float valley=1.-smoothstep(.0,.85,abs(tuck-.22));
      float gathers=smoothstep(.02,.13,abs(rest.x)+abs(rest.z));
      float fold=(.092-.56*valley)*(.63+.36*bias)+.16*tension+.24*gather*(.5+.5*tuck);
      float fiber=sin(clothUV.y*533.+2.*sin(122.*clothUV.x))*sin(clothUV.x*365.);
      float wovenLight=texture2D(brocadeTile,clothUV*1.76).r;
      thread=smoothstep(.27,.63,wovenLight);
      float detail=motif>8.5?.81:motif<.5?.27:.16;
      diffuseColor.rgb*=1.+fold*.33*gathers+.055*fiber*visibility+detail*(wovenLight-.33)*.85;
      if(motif>8.5) {
        diffuseColor.rgb+=vec3(.089,.044,.016)*thread;
        metalnessFactor+=.21*thread;
      }
      roughnessFactor-=thread*.21*detail;
      relief+=gathers*fold*.87+.074*fiber*visibility+detail*(wovenLight-.3)*.54;
    }
    if(motif>.5 && motif<8.5) {
      vec2 cellUV=clothUV*vec2(4.,4.);
      vec2 phase=fract(cellUV)-.5;
      vec2 edge=abs(phase);
      float fade=1.-smoothstep(.016,.085,footprint);
      float line=max(.012,footprint*2.);
      vec3 textile=diffuseColor.rgb;
      if(motif<1.5) {
        float dark=sign(phase.x*phase.y)*smoothstep(0.,line,min(min(edge.x,edge.y),.5-max(edge.x,edge.y)));
        textile=mix(textile,vec3(.009,.018,.029),.49+.49*dark);
      } else if(motif<2.5) {
        textile*=1.-.42*step(.19,edge.x)-.32*step(.215,edge.y);
        float stripe=1.-smoothstep(.008,.022+line,abs(max(edge.x,edge.y)-.343));
        textile=mix(textile,vec3(.68,.43,.19),stripe*.68);
      } else if(motif<3.5) {
        float diamond=edge.x+edge.y;
        float silkMark=1.-smoothstep(.025,.034+line,abs(diamond-.23));
        textile=mix(textile,vec3(.84,.78,.57),max(silkMark,1.-step(.08,diamond))*.82);
      } else if(motif<4.5) {
        float strand=abs(fract((abs(phase.x*2.)-phase.y)*4.)-.5);
        textile*=.5+.5*smoothstep(.12,.39,strand);
      } else if(motif<5.5) {
        float petal=length(phase)-.109-.033*cos(6.*atan(phase.y,phase.x+.00001));
        textile=mix(textile,vec3(.64,.35,.06),.87*(1.-smoothstep(.017,.023+line,abs(petal))));
      } else if (motif<6.5) {
        vec2 tiles=cellUV*vec2(2.65,4.);
        tiles.x+=.5*mod(floor(tiles.y),2.);
        vec2 q=fract(tiles)-.5;
        float edgeScale=length(vec2(q.x,min(q.y,.0)*.91));
        float plate=1.-smoothstep(.404,.536,edgeScale);
        float shine=1.-smoothstep(.016,.083,abs(edgeScale-.39));
        textile*=.27+plate*(.69-.36*q.y)+.47*shine;
        relief+=.43*plate*fade;
        roughnessFactor-=.074*shine*fade;
      } else if (motif<7.5) {
        vec2 metal=cellUV*vec2(11.,14.);
        metal.x+=.5*mod(floor(metal.y),2.);
        vec2 link=fract(metal)-.5;
        float ring=abs(length(link)-.362);
        float highlight=(1.-smoothstep(.05,.153,ring))*(1.+link.y);
        relief+=.11*highlight;
        textile*=mix(1.,.32+highlight,.93*(1.-smoothstep(.008,.032,footprint)));
      } else {
        vec2 folds=fract(vec2(cellUV.x+cellUV.y,cellUV.x-cellUV.y)*1.75);
        float seam=min(abs(folds.x-.5),abs(folds.y-.5));
        relief+=.187*smoothstep(.01,.32,seam);
        textile*=.61+.45*smoothstep(.018,.14,seam);
      }
      diffuseColor.rgb=mix(diffuseColor.rgb,textile,fade);
    }
    if(motif>10.5) {
      // Varnished wood grain in the undeformed surface, with fine lines
      // fading at distance so the pattern stays still as the camera moves.
      vec2 wood=motif>11.5 ? rest.yx : rest.xy;
      float vein=wood.y+.42*rest.z+.013*sin(wood.x*14.)+.004*sin(wood.x*31.+rest.z*22.);
      float rings=sin(vein*178.+.9*sin(vein*60.));
      float fibers=sin(vein*593.+rings*2.7);
      float line=(.18*rings+.09*fibers*visibility)*(1.-smoothstep(.01,.03,footprint));
      diffuseColor.rgb*=1.+vec3(.78,1.02,1.25)*line;
      roughnessFactor+=.16*line;
      relief+=.048*line;
    } else if(motif>9.5) {
      // Overlapped lacquer scales and paired rows of lacing. Map around
      // the body instead of projecting the front decoration onto its sides.
      float theta=atan(rest.x,rest.z+.00001)/6.2831853;
      float groove=abs(fract(theta*26.)-.5);
      float panel=abs(fract(theta*8.)-.5);
      float tie=abs(fract(theta*13.)-.5);
      float knot=abs(fract(21.*rest.y+tie*.71)-.5);
      float ridge=fract(rest.y*14.-.018*sin(theta*50.));
      float overlap=(1.-smoothstep(.014,.175,ridge));
      float crest=1.-smoothstep(.061,.224,abs(ridge-.79));
      float seam=1.-smoothstep(.012,.086,groove);
      float lacing=(1.-smoothstep(.057,.106,tie))*(1.-smoothstep(.18,.43,knot));
      float line=1.-smoothstep(.011,.039,panel);
      float falloff=1.-smoothstep(.022,.064,footprint);
      float facet=(1.+.133*sin(floor(theta*26.)*34.1)-.51*seam-.39*line)*(1.-.64*overlap+.29*crest);
      diffuseColor.rgb*=mix(1.,facet,falloff);
      diffuseColor.rgb+=(vec3(.22,.047,.016)*lacing+vec3(.059,.039,.017)*crest)*falloff;
      relief+=(lacing*.43-.27*seam-.56*line+.42*crest-.64*overlap)*falloff;
      roughnessFactor+=.17*lacing+.091*overlap-.047*crest;
    }
    ${embroidery}
    ${patina}
    diffuseColor.rgb*=1.+visibility*grain*(woven?.24:.091);
    relief+=(woven?.026:.013)*grain;
    if(eye) relief=0.;
    roughnessFactor=clamp(roughnessFactor+.044*grain*visibility,.17,1.);
    totalEmissiveRadiance+=vFinish.z*diffuseColor.rgb+max(0.,vFinish.w)*vec3(1.,.58,.22)+max(0.,-vFinish.w)*vec3(.14,.85,1.);
   `,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
      // Screen-space differentiation keeps relief attached to moving fabric
      // across a joint, even as the four bone weights vary across its width.
      vec3 flowX=dFdx(-vViewPosition),flowY=dFdy(-vViewPosition);
      vec3 dirX=cross(flowY,normal),dirY=cross(normal,flowX);
      float metric=dot(flowX,dirX);
      vec3 delta=dirX*dFdx(relief)+dirY*dFdy(relief);
      normal=normalize(normal-.0037*visibility*sign(metric)*delta/max(.0000003,abs(metric)));
      `,
      )
      .replace(
        '#include <opaque_fragment>',
        `
      // Broad highlights across locks, soft grazes on cloth and thin
      // skin. Modulate with light reaching this point so shadows stay intact.
      vec3 viewDir=normalize(vViewPosition);
      float edgeLight=pow(1.-clamp(dot(viewDir,normal),0.,1.),3.);
      vec3 bounce=min(vec3(1.),.19+sqrt(max(outgoingLight,vec3(0.))));
      float upLight=smoothstep(-.66,.72,normal.y);
      if (tress) {
        float streak=exp(-42.*pow(abs(normal.y-.29),2.));
        outgoingLight+=vec3(.72,.77,.91)*bounce*(.15*edgeLight+.092*streak)*(.59+relief*.47);
      } else if(flesh) {
        outgoingLight+=bounce*vec3(.24,.082,.039)*edgeLight;
      } else if(woven) {
        vec3 nap=mix(vec3(.26,.31,.42),vec3(.64,.45,.31),thread);
        outgoingLight+=nap*bounce*(.24+.64*upLight)*edgeLight;
      } else if(metalnessFactor>.2 || hide) {
        outgoingLight+=bounce*vec3(.24,.27,.33)*edgeLight*(hide?.25:1.)*upLight;
      }
      #include <opaque_fragment>
    `,
      );
  };
  mat.customProgramCacheKey = () => 'garment';
  return mat;
}
