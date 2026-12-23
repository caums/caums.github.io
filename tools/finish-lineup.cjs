/**
 * Prepare the transparent render for the real stadium. Node 20+, sharp.
 *    node tools/finish-lineup.cjs /path/to/players.png
 * The mesh, ball, reflections and ground contact are all one Blender render.
 */
const sharp = require('sharp');
const { join } = require('node:path');

async function convert(input) {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const raw = {width, height, channels: 4};
  // The photograph already has ambient lighting. Keep the team's floor texture
  // visible through the shadow catcher, strengthening its very soft penumbra.
  const clamp = x => Math.min(1, Math.max(0,x));
  for (let y = Math.round(height * .68); y < height; y++) {
    const depth = clamp((y / height - .68) * 9);
    for (let x=0; x<width; x++) {
      const p = (y * width + x)*4;
      const a = data[p+3]/255;
      if (a>=.96 || a===0) continue;
      const edge = clamp(Math.min(x, width-x) / width * 16);
      const fade = clamp((height-y) / height * 25);
      const shadow = depth * clamp((.96 - a)*4);
      const strength = 1 - Math.pow(1-a,1.81);
      data[p+3] = Math.round(255*(a*(1-shadow) + strength*shadow*edge*fade));
    }
  }
  // Break the perfectly smooth line where a foot or the ball meets the turf.
  // Locate the bottom silhouette of each grounded object in the full render.
  let seed = 2024;
  const random = () => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296);
  const contacts = [[.19,.89,.022],[.558,.93,.025],[.65,.944,.042],[.817,.878,.019]];
  for (const [cx,cy,half] of contacts) {
    for (let x=Math.round((cx-half)*width); x<(cx+half)*width; x++) {
      const minY = Math.round((cy-.008)*height);
      let y = Math.round((cy+.012)*height);
      for (; y>minY; --y) if (data[4*(y*width+x)+3] >= 254) break;
      if (y<=minY) continue;
      const blade = Math.round((.15+random()**2)*width*.0027);
      const tone = 12 + random()*15;
      for(let j=0; j<blade; j++) {
        const index = ((y-j)*width + x)*4;
        const amount = .76*(1-j/blade);
        for(const [c,ratio] of [1,1.44,.93].entries()) {
          data[index+c]=Math.round((1-amount)*data[index+c]+amount*ratio*tone);
        }
      }
    }
  }
  await sharp(data,{raw}).resize({width:1640,withoutEnlargement:true})
    .webp({quality:93,alphaQuality:95,effort:6})
    .toFile(join(__dirname,'..','assets','img','players.webp'));
}
convert(process.argv[2]).catch(error=>{console.error(error);process.exitCode=1;});

