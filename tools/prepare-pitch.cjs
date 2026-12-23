/**
 * Build the stadium backdrop from the team's existing shot.webp photograph.
 * This is optional source preparation, not a step in serving or deploying the site.
 * Run with Node and sharp installed. No network, generative models or external service.
 * All coordinates below refer to the 859 x 645 shot from the team.
 */
const sharp = require('sharp');
const {join} = require('node:path');
const path = file => join(__dirname, '..', 'assets', 'img', file);
const clamp = (n,min=0,max=1) => Math.max(min,Math.min(n,max));
function smooth(lo,hi,v) {
  const x = clamp((v-lo)/(hi-lo));
  return x*x*(3-2*x);
}
async function build() {
  const {data: source, info} = await sharp(path('shot.webp')).removeAlpha()
    .raw().toBuffer({resolveWithObject:true});
  const {width:w,height:h}=info;
  if (w!==859 || h!==645) throw new Error('This layout needs the original 859 x 645 match photo.');
  const pixel = (x,y) => 3*(Math.round(y)*w + Math.round(x));
  const frame = Buffer.from(source);
  // Use a neighboring stretch of stands to clear the central players behind the lineup.
  for(let y=200;y<=352;y++) for(let x=288;x<505;x++){
    const weight = smooth(289,303,x)*(1-smooth(488,504,x))*smooth(200,212,y);
    const donor = pixel(711-(x-303)*0.7,y + (y<300 ? 1 : 0));
    for(let c=0;c<3;c++) {
      const p=pixel(x,y)+c;
      frame[p]=source[p]*(1-weight)+source[donor+c]*weight;
    }
  }
  // Patch only obstructed areas with grass from the same row. Continue the white
  // diagonal at the original slope. Preserve the touchline and visible corners.
  const patchGrass = (x,y,donor,blend) => {
    for(let c=0;c<3;c++){
      const p=pixel(x,y)+c;
      frame[p]=frame[p]*(1-blend)+source[donor+c]*blend;
    }
  };
  for(let y=350;y<488;y++){
    for(let x=290;x<=502;x++){
      const left=y>399?352:297;
      const right=y<378?492:y<405?440:425;
      const factor=smooth(left,left+10,x)*(1-smooth(right-9,right,x))*smooth(350,355,y)*(1-smooth(480,488,y));
      let donor;
      if(y<372) donor=pixel(525+(x-300)*.69,y+2);
      else if(y<406) donor=pixel(252+((x-302+125)%52),y);
      else if(y<444) donor=pixel(x+105,y-7);
      else donor=pixel(x-91,y);
      patchGrass(x,y,donor,factor);
    }
  }
  // Cover the original ball using adjacent turf. The new ball shares the lighting and
  // perspective of the three robots in render-lineup.py.
  for(let y=436;y<490;y++) for(let x=562;x<616;x++){
    const radius=Math.hypot(x-588.3,y-462.5);
    if(radius<27) {
      const donor=y>=481 ? pixel(x+58,y-6) : pixel(x-103,y);
      patchGrass(x,y,donor,1-smooth(24,27,radius));
    }
  }
  // Graduated depth of field. Keep the foreground turf in focus.
  const raw={width:w,height:h,channels:3};
  const near=await sharp(frame,{raw}).blur(1.12).raw().toBuffer();
  const far=await sharp(frame,{raw}).blur(3.13).raw().toBuffer();
  for(let y=0;y<h;y++) {
    const farMix=smooth(132,228,y)*(1-smooth(348,425,y));
    const midMix=1-smooth(350,455,y);
    for(let k=y*w*3;k<(y+1)*w*3;k++){
      const base=near[k]*midMix+frame[k]*(1-midMix);
      frame[k]=Math.round(base*(1-farMix)+far[k]*farMix);
    }
  }
  await sharp(frame,{raw}).webp({quality:95}).toFile(path('pitch.webp'));
}
build().catch(error=>{console.error(error);process.exitCode=1;});
