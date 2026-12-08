import React,{useEffect,useMemo,useRef,useState}from'react';
import{createRoot}from'react-dom/client';
import JSZip from'jszip';
import{Brush,Pencil,Eraser,PaintBucket,Pipette,Minus,Square,Circle, SprayCan,Sun,Moon,Replace,WandSparkles,FlipHorizontal,FlipVertical,Undo2,Redo2,Download,Upload,Save,Trash2,Grid3X3,Search,FolderOpen,Layers,Palette,Plus}from'lucide-react';
import './style.css';

const DEFAULT_JAVA_VERSION='26.3';
const DEFAULT_BEDROCK_VERSION='1.26.60.5';
const JAVA_RAW_BASE='https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/13f6f6ec4fae33d9724b16ed1e332657a6c125c8/';
const BEDROCK_RAW_BASE='https://raw.githubusercontent.com/Mojang/bedrock-samples/15701fa9c13923f12662984c32c124327e40e3d3/';
const DEFAULT_JAVA_OPTION={id:DEFAULT_JAVA_VERSION,label:'26.3 · Release',repo:'InventivetalentDev/minecraft-assets',ref:DEFAULT_JAVA_VERSION,texturePrefix:'assets/minecraft/textures/',exportRoot:''};
const DEFAULT_BEDROCK_OPTION={id:DEFAULT_BEDROCK_VERSION,label:'1.26.60.5 · Stable (Minecraft 26.63 content line)',repo:'Mojang/bedrock-samples',ref:'v1.26.60.5',texturePrefix:'resource_pack/textures/',exportRoot:'resource_pack/',manifestPath:'resource_pack/manifest.json'};
const ASSET_CATEGORIES=['Blocks','Items','Block textures','Item textures','Entity textures','GUI','Particles','Environment','Other textures','All textures'];
const fallbackColors=['#20252b','#555e66','#8b949b','#c3cbd0','#f4eee0','#9b4033','#d36b49','#efa35e','#e6cf79','#99b56a','#50764a','#4d9c88','#579dc7','#3f5f9e','#7557a6','#b17db8','#e3a7a6','#55372b','#936a4b','#d5b18b'];

const AUTOSAVE_DB_NAME='voxel-studio-autosave';
const AUTOSAVE_STORE_NAME='sessions';
const AUTOSAVE_RECORD_KEY='latest';
const LEGACY_AUTOSAVE_KEY='voxel-studio-autosave-v1';
function openAutosaveDatabase(){
 return new Promise((resolve,reject)=>{
  if(typeof indexedDB==='undefined'){reject(new Error('IndexedDB is unavailable'));return}
  const request=indexedDB.open(AUTOSAVE_DB_NAME,1);
  request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains(AUTOSAVE_STORE_NAME))db.createObjectStore(AUTOSAVE_STORE_NAME)};
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(request.error||new Error('Could not open autosave storage'));
  request.onblocked=()=>reject(new Error('Autosave storage is blocked by another open app window'));
 })
}
async function readAutosaveRecord(){
 const db=await openAutosaveDatabase();
 try{return await new Promise((resolve,reject)=>{
  const tx=db.transaction(AUTOSAVE_STORE_NAME,'readonly'),request=tx.objectStore(AUTOSAVE_STORE_NAME).get(AUTOSAVE_RECORD_KEY);
  let value=null;request.onsuccess=()=>{value=request.result||null};request.onerror=()=>reject(request.error||new Error('Could not read autosave'));
  tx.oncomplete=()=>resolve(value);tx.onerror=()=>reject(tx.error||new Error('Could not read autosave'));tx.onabort=()=>reject(tx.error||new Error('Autosave read was interrupted'));
 })}finally{db.close()}
}
async function writeAutosaveRecord(record){
 const db=await openAutosaveDatabase();
 try{return await new Promise((resolve,reject)=>{
  const tx=db.transaction(AUTOSAVE_STORE_NAME,'readwrite');
  tx.objectStore(AUTOSAVE_STORE_NAME).put(record,AUTOSAVE_RECORD_KEY);
  tx.oncomplete=()=>resolve(true);tx.onerror=()=>reject(tx.error||new Error('Could not write autosave'));tx.onabort=()=>reject(tx.error||new Error('Autosave write was interrupted'));
 })}finally{db.close()}
}
function defaultVersionForEdition(edition){return edition==='java'?DEFAULT_JAVA_VERSION:DEFAULT_BEDROCK_VERSION}
function normalizeMinecraftVersion(edition,version){
 const value=String(version||'').trim();
 if(edition==='bedrock'&&(!value||value==='26.63'||value==='1.26.63'||value===DEFAULT_BEDROCK_VERSION))return DEFAULT_BEDROCK_VERSION;
 return value||defaultVersionForEdition(edition);
}
function assetVersion(asset){return normalizeMinecraftVersion(asset?.edition||'bedrock',asset?.minecraftVersion)}
const keyFor=a=>(a.edition||'')+':'+assetVersion(a)+':'+a.category+':'+a.id+':'+(a.path||a.texturePaths?.[0]||'');
const selectionKeyFor=a=>(a?.edition||'')+':'+assetVersion(a)+':'+(a?.category||'')+':'+(a?.id||'');
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const fallbackPixels=(name,width,height=width)=>Array.from({length:width*height},()=>'#ffffff00');
const rgbaHex=(r,g,b,a=255)=>'#'+[r,g,b,a].map(v=>Math.max(0,Math.min(255,v)).toString(16).padStart(2,'0')).join('');
const toRGBA=value=>{if(value==='#ffffff00')return[255,255,255,0];const s=value.replace('#','');return s.length===8?[parseInt(s.slice(0,2),16),parseInt(s.slice(2,4),16),parseInt(s.slice(4,6),16),parseInt(s.slice(6,8),16)]:[parseInt(s.slice(0,2),16),parseInt(s.slice(2,4),16),parseInt(s.slice(4,6),16),255]};
function getAssetPath(a){return a?.path||a?.texturePaths?.[0]||''}
function textureImageUrl(a,edition){
 const path=getAssetPath(a);if(!path)return '';
 const base=a?.sourceBase||((edition||a?.edition)==='java'?JAVA_RAW_BASE:BEDROCK_RAW_BASE);
 return base+path;
}
const textureEditKeyFor=a=>{const path=getAssetPath(a);return path?(a?.edition||'')+':'+assetVersion(a)+':'+path:keyFor(a)};
function normalizeTextureEdits(edits){
 const normalized={};
 for(const [legacyKey,entry] of Object.entries(edits||{})){
  const key=entry?.asset?textureEditKeyFor(entry.asset):legacyKey;
  normalized[key]={...entry};
 }
 return normalized;
}
function findEditForAsset(edits,a){
 const key=textureEditKeyFor(a);
 if(edits?.[key])return edits[key];
 let match=null;
 for(const entry of Object.values(edits||{}))if(entry?.asset&&textureEditKeyFor(entry.asset)===key)match=entry;
 return match;
}
function pixelsToCanvas(pixels,width,height=width){
 const c=document.createElement('canvas');c.width=width;c.height=height;
 const ctx=c.getContext('2d',{willReadFrequently:true});
 const image=ctx.createImageData(width,height);
 for(let i=0;i<width*height;i++)image.data.set(toRGBA(pixels[i]||'#ffffff00'),i*4);
 ctx.putImageData(image,0,0);
 return c;
}
function pixelsToDataUrl(pixels,width,height=width){return pixelsToCanvas(pixels,width,height).toDataURL('image/png')}
function resourcePath(a,edition){
 const path=getAssetPath(a);if(!path)return '';
 if(a?.exportRoot&&path.startsWith(a.exportRoot))return path.slice(a.exportRoot.length);
 if(edition==='java')return path.startsWith('assets/')?path:(path.startsWith('textures/')?'assets/minecraft/'+path:path);
 return path.startsWith('resource_pack/')?path.slice('resource_pack/'.length):path;
}
function textureCategory(path){const parts=path.split('/'),i=parts.indexOf('textures'),folder=(parts[i+1]||'').toLowerCase();if(folder==='block'||folder==='blocks')return 'Block textures';if(folder==='item'||folder==='items')return 'Item textures';if(folder==='entity')return 'Entity textures';if(folder==='gui'||folder==='ui')return 'GUI';if(folder==='particle'||folder==='particles')return 'Particles';if(folder==='environment')return 'Environment';return 'Other textures'}
async function fetchGithubJson(url){
 const response=await fetch(url,{headers:{Accept:'application/vnd.github+json'}});
 if(!response.ok){
  let detail='';try{const body=await response.json();detail=body.message||''}catch{}
  throw new Error(detail||('GitHub download failed ('+response.status+')'));
 }
 return response.json();
}
async function fetchGithubPages(urlForPage,maxPages=10){
 const records=[];
 for(let page=1;page<=maxPages;page++){
  const entries=await fetchGithubJson(urlForPage(page));
  if(!Array.isArray(entries))throw new Error('GitHub returned an invalid version archive list.');
  records.push(...entries);
  if(entries.length<100)break;
 }
 return records;
}
async function fetchRawJson(url){const response=await fetch(url);if(!response.ok)return null;return response.json()}
function sortVersionOptions(a,b){return b.id.localeCompare(a.id,undefined,{numeric:true,sensitivity:'base'})}
function buildJavaVersionOptions(branchPages){
 const names=[...new Set((branchPages||[]).flat().map(branch=>branch?.name).filter(Boolean))];
 const available=names.filter(name=>{
  const release=name.match(/^(\d+)\.(\d+)(?:\.(\d+))?/);
  if(release){
   const major=Number(release[1]),minor=Number(release[2]),patch=Number(release[3]||0);
   return major>1||(major===1&&(minor>6||(minor===6&&patch>=1)));
  }
  const snapshot=name.match(/^(\d{2})w(\d{2})[a-z]/i);
  return !!snapshot&&(Number(snapshot[1])>13||(Number(snapshot[1])===13&&Number(snapshot[2])>=38));
 });
 const options=available.map(name=>{
  const type=/snapshot|^\d{2}w|oneblock/i.test(name)?'Snapshot':/pre|rc/i.test(name)?'Pre-release':'Release';
  return{id:name,label:name+' · '+type,repo:'InventivetalentDev/minecraft-assets',ref:name,texturePrefix:'assets/minecraft/textures/',exportRoot:''};
 });
 if(!options.some(option=>option.id===DEFAULT_JAVA_VERSION))options.push(DEFAULT_JAVA_OPTION);
 return options.sort(sortVersionOptions);
}
function buildBedrockVersionOptions(releases,stableCommits,betaCommits){
 const options=[],seen=new Set();
 for(const release of releases||[]){
  if(!release?.tag_name||release.draft)continue;
  const id=release.tag_name.replace(/^v/i,'');
  if(!/^\d+\.\d+/.test(id)||seen.has(id))continue;
  const preview=!!release.prerelease||/preview|beta|alpha/i.test(release.tag_name);
  options.push({id,label:id+' · '+(preview?'Preview':'Stable'),repo:'Mojang/bedrock-samples',ref:release.tag_name,texturePrefix:'resource_pack/textures/',exportRoot:'resource_pack/',manifestPath:'resource_pack/manifest.json'});
  seen.add(id);
 }
 const addArchive=(commits,channel)=>{
  for(const commit of commits||[]){
   const message=commit?.commit?.message||'',match=message.match(/(\d+\.\d+(?:\.\d+){1,2})/);
   if(!match||seen.has(match[1])||!commit.sha)continue;
   const id=match[1],root=channel==='Stable'?'stable/resource/':'beta/resource/';
   options.push({id,label:id+' · '+channel+' (archive)',repo:'bedrock-dot-dev/packs',ref:commit.sha,texturePrefix:root+'textures/',exportRoot:root,manifestPath:root+'manifest.json'});
   seen.add(id);
  }
 };
 addArchive(stableCommits,'Stable');addArchive(betaCommits,'Preview');
 if(!seen.has(DEFAULT_BEDROCK_VERSION))options.push(DEFAULT_BEDROCK_OPTION);
 return options.sort(sortVersionOptions);
}
function legacyJavaPackFormat(version){
 const match=String(version||'').match(/^(\d+)\.(\d+)(?:\.(\d+))?/);
 if(!match)return 97;
 const major=Number(match[1]),minor=Number(match[2]),patch=Number(match[3]||0);
 if(major>=26){if(minor<=1)return 84;if(minor===2)return 90;if(minor===3)return 97;return 100+(minor-4)*5}
 if(major!==1)return 97;
 if(minor<=8)return 1;if(minor<=10)return 2;if(minor<=12)return 3;if(minor<=14)return 4;
 if(minor===15)return 5;if(minor===16)return patch<=1?5:6;if(minor===17)return 7;if(minor===18)return 8;
 if(minor===19)return patch<3?9:patch===3?12:13;
 if(minor===20)return patch<=1?15:patch===2?18:patch<=4?22:32;
 if(minor===21){if(patch<=1)return 34;if(patch<=3)return 42;if(patch===4)return 46;if(patch===5)return 55;if(patch<=7)return 63;if(patch===8)return 64;if(patch===9)return 69;if(patch===10)return 75;return 80}
 return 84;
}
function engineVersionParts(version){const match=String(version||'').match(/^(\d+)\.(\d+)\.(\d+)/);return match?[Number(match[1]),Number(match[2]),Number(match[3])]:[1,26,60]}
function buildEditionCatalog(data,edition){
 const sourceBase=edition==='java'?JAVA_RAW_BASE:BEDROCK_RAW_BASE;
 const minecraftVersion=edition==='java'?(data.version||DEFAULT_JAVA_VERSION):(data.sampleVersion||DEFAULT_BEDROCK_VERSION);
 const exportRoot=edition==='java'?'':'resource_pack/';
 const classicDoorSpecies=edition==='bedrock'?{acacia_door:'acacia',birch_door:'birch',dark_oak_door:'dark_oak',iron_door:'iron',jungle_door:'jungle',spruce_door:'spruce',wooden_door:'wood'}:{};
 const textureEntries=data.textures.map(t=>{const file=t.path.split('/').pop();return{id:file.replace(/\.(png|tga|jpe?g)$/i,''),category:textureCategory(t.path),path:t.path,texturePaths:[t.path],texture:t.path,edition,minecraftVersion,sourceBase,exportRoot}});
 const grouped={};for(const c of ASSET_CATEGORIES)grouped[c]=[];
 grouped.Blocks=data.blocks.map(x=>{const species=classicDoorSpecies[x.id],original=x.textures||[],textures=species?['resource_pack/textures/blocks/door_'+species+'_lower.png','resource_pack/textures/blocks/door_'+species+'_upper.png'].filter(path=>original.includes(path)):original;return{id:x.id,category:'Blocks',texturePaths:textures,path:textures[0]||'',texture:textures.join(', '),edition,minecraftVersion,sourceBase,exportRoot}});
 grouped.Items=data.items.map(x=>({id:x.id,category:'Items',texturePaths:x.textures||[],path:(x.textures||[])[0]||'',texture:(x.textures||[]).join(', '),edition,minecraftVersion,sourceBase,exportRoot}));
 for(const a of textureEntries)grouped[a.category].push(a);
 grouped['All textures']=textureEntries;
 return{...grouped,version:data.version,minecraftVersion,packFormat:data.packFormat||null,sampleVersion:data.sampleVersion||null,minEngineVersion:data.minEngineVersion||null,textureCount:textureEntries.length,sourceBase,exportRoot};
}
function buildTreeEditionCatalog(tree,edition,minecraftVersion,sourceBase,texturePrefix,exportRoot,metadata={}){
 const files=(tree||[]).filter(item=>item.type==='blob'&&item.path.startsWith(texturePrefix)&&/\.(png|tga|jpe?g|webp)$/i.test(item.path));
 const textureEntries=files.map(item=>{
  const path=item.path,file=path.split('/').pop();
  return{id:file.replace(/\.(png|tga|jpe?g|webp)$/i,''),category:textureCategory(path),path,texturePaths:[path],texture:path,edition,minecraftVersion,sourceBase,exportRoot};
 });
 const grouped={};for(const category of ASSET_CATEGORIES)grouped[category]=[];
 grouped.Blocks=textureEntries.filter(item=>item.category==='Block textures').map(item=>({...item,category:'Blocks'}));
 grouped.Items=textureEntries.filter(item=>item.category==='Item textures').map(item=>({...item,category:'Items'}));
 for(const item of textureEntries)grouped[item.category].push(item);
 grouped['All textures']=textureEntries;
 return{...grouped,version:minecraftVersion,minecraftVersion,packFormat:metadata.packFormat||null,minEngineVersion:metadata.minEngineVersion||null,textureCount:textureEntries.length,sourceBase,exportRoot};
}
async function loadRemoteVersionCatalog(edition,minecraftVersion,bedrockVersionOptions){
 if(edition==='java'){
  const repo='InventivetalentDev/minecraft-assets';
  const treeData=await fetchGithubJson('https://api.github.com/repos/'+repo+'/git/trees/'+encodeURIComponent(minecraftVersion)+'?recursive=1');
  if(treeData.truncated)throw new Error('GitHub returned a shortened texture archive for this version.');
  const sourceBase='https://raw.githubusercontent.com/'+repo+'/'+encodeURIComponent(minecraftVersion)+'/';
  const gameVersion=await fetchRawJson(sourceBase+'game-version.json');
  const packFormat=gameVersion?.pack_version?.resource_major||legacyJavaPackFormat(minecraftVersion);
  const library=buildTreeEditionCatalog(treeData.tree,'java',minecraftVersion,sourceBase,'assets/minecraft/textures/','',{packFormat});
  if(!library.textureCount)throw new Error('No standalone Java texture images were found for this version.');
  return library;
 }
 const option=(bedrockVersionOptions||[]).find(item=>item.id===minecraftVersion)||(minecraftVersion===DEFAULT_BEDROCK_VERSION?DEFAULT_BEDROCK_OPTION:{
  id:minecraftVersion,label:minecraftVersion,repo:'Mojang/bedrock-samples',ref:'v'+minecraftVersion,texturePrefix:'resource_pack/textures/',exportRoot:'resource_pack/',manifestPath:'resource_pack/manifest.json'
 });
 const repo=option.repo||'Mojang/bedrock-samples',ref=option.ref||('v'+minecraftVersion);
 const treeData=await fetchGithubJson('https://api.github.com/repos/'+repo+'/git/trees/'+encodeURIComponent(ref)+'?recursive=1');
 if(treeData.truncated)throw new Error('GitHub returned a shortened texture archive for this version.');
 const sourceBase='https://raw.githubusercontent.com/'+repo+'/'+encodeURIComponent(ref)+'/';
 const manifest=await fetchRawJson(sourceBase+(option.manifestPath||'resource_pack/manifest.json'));
 const minEngineVersion=manifest?.header?.min_engine_version||engineVersionParts(minecraftVersion);
 const library=buildTreeEditionCatalog(treeData.tree,'bedrock',minecraftVersion,sourceBase,option.texturePrefix||'resource_pack/textures/',option.exportRoot??'resource_pack/',{minEngineVersion});
 if(!library.textureCount)throw new Error('No standalone Bedrock texture images were found for this version.');
 return library;
}
function decodeTgaBuffer(buffer){
 const bytes=new Uint8Array(buffer);
 if(bytes.length<18)throw new Error('Invalid TGA header');
 const idLength=bytes[0],colorMapType=bytes[1],imageType=bytes[2];
 const width=bytes[12]|(bytes[13]<<8),height=bytes[14]|(bytes[15]<<8),depth=bytes[16],descriptor=bytes[17];
 if(colorMapType!==0)throw new Error('Color-mapped TGA is not supported');
 if(![2,3,10,11].includes(imageType))throw new Error('Unsupported TGA image type');
 if(!width||!height||![8,16,24,32].includes(depth))throw new Error('Unsupported TGA dimensions or pixel depth');
 const bpp=depth/8,total=width*height,out=new Uint8ClampedArray(total*4);
 let offset=18+idLength,written=0;
 const sample=()=>{
  if(offset+bpp>bytes.length)throw new Error('Unexpected end of TGA pixel data');
  const p=bytes.slice(offset,offset+bpp);offset+=bpp;let r,g,b,a=255;
  if(imageType===3||imageType===11){r=g=b=p[0];if(bpp===2)a=p[1]}
  else if(bpp===1){r=g=b=p[0]}
  else if(bpp===2){const v=p[0]|(p[1]<<8);b=Math.round((v&31)*255/31);g=Math.round(((v>>5)&31)*255/31);r=Math.round(((v>>10)&31)*255/31);if(descriptor&15)a=(v&0x8000)?255:0}
  else{b=p[0];g=p[1];r=p[2];if(bpp===4)a=p[3]}
  return[r,g,b,a]
 };
 const store=(rgba,index)=>{
  const row=Math.floor(index/width),col=index%width;
  const x=(descriptor&16)?width-1-col:col;
  const y=(descriptor&32)?row:height-1-row;
  const pos=(y*width+x)*4;out[pos]=rgba[0];out[pos+1]=rgba[1];out[pos+2]=rgba[2];out[pos+3]=rgba[3];
 };
 if(imageType===2||imageType===3){while(written<total)store(sample(),written++)}
 else{while(written<total){if(offset>=bytes.length)throw new Error('Unexpected end of TGA RLE data');const packet=bytes[offset++],count=(packet&127)+1;if(packet&128){const p=sample();for(let i=0;i<count&&written<total;i++)store(p,written++)}else{for(let i=0;i<count&&written<total;i++)store(sample(),written++)}}}
 return{width,height,data:out}
}
function decodeTgaToCanvas(buffer){const decoded=decodeTgaBuffer(buffer),c=document.createElement('canvas');c.width=decoded.width;c.height=decoded.height;const ctx=c.getContext('2d');ctx.putImageData(new ImageData(decoded.data,decoded.width,decoded.height),0,0);return c}
async function tgaToDataUrl(url){const response=await fetch(url,{mode:'cors'});if(!response.ok)throw new Error('Texture download failed');return decodeTgaToCanvas(await response.arrayBuffer()).toDataURL('image/png')}
async function loadTexturePixels(url){let source;if(/\.tga(?:[?#].*)?$/i.test(url)){const response=await fetch(url,{mode:'cors'});if(!response.ok)throw new Error('Texture download failed ('+response.status+')');source=decodeTgaToCanvas(await response.arrayBuffer())}else{source=await new Promise((resolve,reject)=>{const img=new Image();img.crossOrigin='anonymous';img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('Texture image failed to load'));img.src=url})}const width=source.width||source.naturalWidth,height=source.height||source.naturalHeight;if(!width||!height)throw new Error('Texture image has invalid dimensions');const c=document.createElement('canvas');c.width=width;c.height=height;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=false;ctx.drawImage(source,0,0,width,height);const d=ctx.getImageData(0,0,width,height).data;return{width,height,pixels:Array.from({length:width*height},(_,i)=>rgbaHex(d[i*4],d[i*4+1],d[i*4+2],d[i*4+3]))}}
function encodeTgaBlob(pixels,width,height=width){const header=new Uint8Array(18),data=new Uint8Array(width*height*4);header[2]=2;header[12]=width&255;header[13]=(width>>8)&255;header[14]=height&255;header[15]=(height>>8)&255;header[16]=32;header[17]=40;pixels.forEach((v,i)=>{const[r,g,b,a]=toRGBA(v);const j=i*4;data[j]=b;data[j+1]=g;data[j+2]=r;data[j+3]=a});return new Blob([header,data],{type:'image/x-tga'})}
function paintAt(data,width,height,x,y,color,radius=0){const out=[...data];for(let yy=-radius;yy<=radius;yy++)for(let xx=-radius;xx<=radius;xx++){const px=x+xx,py=y+yy;if(px>=0&&py>=0&&px<width&&py<height&&xx*xx+yy*yy<=radius*radius+0.5)out[py*width+px]=color}return out}
function shade(hex,amount){const [r,g,b,a]=toRGBA(hex);return rgbaHex(r+amount,g+amount,b+amount,a)}
function linePoints(x0,y0,x1,y1){const pts=[];let dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1,err=dx+dy;while(true){pts.push([x0,y0]);if(x0===x1&&y0===y1)break;const e2=2*err;if(e2>=dy){err+=dy;x0+=sx}if(e2<=dx){err+=dx;y0+=sy}}return pts}
function drawShape(base,width,height,tool,from,to,color){let out=[...base];const{x:x0,y:y0}=from,{x:x1,y:y1}=to;const left=Math.max(0,Math.min(x0,x1)),right=Math.min(width-1,Math.max(x0,x1)),top=Math.max(0,Math.min(y0,y1)),bottom=Math.min(height-1,Math.max(y0,y1));if(tool==='line'){for(const[x,y]of linePoints(x0,y0,x1,y1))if(x>=0&&y>=0&&x<width&&y<height)out[y*width+x]=color;return out}if(tool==='rectangle'||tool==='filledRectangle'){for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++)if(tool==='filledRectangle'||x===left||x===right||y===top||y===bottom)out[y*width+x]=color;return out}if(tool==='ellipse'||tool==='filledEllipse'){const cx=(x0+x1)/2,cy=(y0+y1)/2,rx=Math.max(.5,(right-left+1)/2),ry=Math.max(.5,(bottom-top+1)/2);for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){const d=((x-cx)/rx)**2+((y-cy)/ry)**2;if(d<=1&&(tool==='filledEllipse'||d>=.58))out[y*width+x]=color}return out}return out}
function flood(data,width,height,start,color){const out=[...data],idx=start.y*width+start.x,target=out[idx];if(target===color)return out;const stack=[idx],seen=new Uint8Array(width*height);while(stack.length){const i=stack.pop();if(seen[i]||out[i]!==target)continue;seen[i]=1;out[i]=color;const x=i%width,y=Math.floor(i/width);if(x>0)stack.push(i-1);if(x<width-1)stack.push(i+1);if(y>0)stack.push(i-width);if(y<height-1)stack.push(i+width)}return out}
const toolsList=[
 ['pencil','Pencil',Pencil],['brush','Brush',Brush],['eraser','Eraser',Eraser],['fill','Fill bucket',PaintBucket],['picker','Eyedropper',Pipette],
 ['line','Line',Minus],['rectangle','Rectangle',Square],['filledRectangle','Filled rectangle',Square],['ellipse','Ellipse',Circle],['filledEllipse','Filled ellipse',Circle],
 ['spray','Spray',SprayCan],['brighten','Brighten',Sun],['darken','Darken',Moon],['replace','Replace colour',Replace],['noise','Pixel noise',WandSparkles]
];
function App(){
 const [catalog,setCatalog]=useState({java:null,bedrock:null});
 const [catalogReady,setCatalogReady]=useState(false),[catalogError,setCatalogError]=useState('');
 const [javaVersionOptions,setJavaVersionOptions]=useState([DEFAULT_JAVA_OPTION]);
 const [bedrockVersionOptions,setBedrockVersionOptions]=useState([DEFAULT_BEDROCK_OPTION]);
 const [versionsLoading,setVersionsLoading]=useState(true),[versionLoading,setVersionLoading]=useState(false);
 const [versionError,setVersionError]=useState(''),[versionListError,setVersionListError]=useState('');
 const catalogCacheRef=useRef({}),loadedVersionRef=useRef({edition:'bedrock',version:DEFAULT_BEDROCK_VERSION}),versionLoadToken=useRef(0);
 const [category,setCategory]=useState('Blocks'),[active,setActive]=useState({id:'grass_block',category:'Blocks',texture:'textures/blocks/grass_top',path:'resource_pack/textures/blocks/grass_top.png',texturePaths:['resource_pack/textures/blocks/grass_top.png'],edition:'bedrock',minecraftVersion:DEFAULT_BEDROCK_VERSION}),[query,setQuery]=useState('');
 const [width,setWidth]=useState(16),[height,setHeight]=useState(16),[pixels,setPixels]=useState(fallbackPixels('grass_block',16)),[color,setColor]=useState('#6f9b43'),[tool,setTool]=useState('pencil'),[brushSize,setBrushSize]=useState(1),[grid,setGrid]=useState(true),[zoom,setZoom]=useState(24),[colorPanelOpen,setColorPanelOpen]=useState(false),[hexDraft,setHexDraft]=useState('#6F9B43');
 const [history,setHistory]=useState([]),[future,setFuture]=useState([]),[projects,setProjects]=useState([]),[page,setPage]=useState('editor');
 const [packName,setPackName]=useState('My Resource Pack'),[description,setDescription]=useState('A custom Minecraft resource pack.'),[author,setAuthor]=useState('Creator'),[edition,setEdition]=useState('bedrock'),[minecraftVersion,setMinecraftVersion]=useState(DEFAULT_BEDROCK_VERSION),[versionSearch,setVersionSearch]=useState(''),[notice,setNotice]=useState('');
 const [edits,setEdits]=useState({}),[selectedFaces,setSelectedFaces]=useState({}),[activeLoaded,setActiveLoaded]=useState(false),[autosaveReady,setAutosaveReady]=useState(false),[autosaveStatus,setAutosaveStatus]=useState('Loading saved work…'),[exporting,setExporting]=useState(false);
 const canvas=useRef(null),file=useRef(null),colorPickerAnchor=useRef(null),drawing=useRef(false),strokeStart=useRef(null),strokeBase=useRef(null),pixelsRef=useRef(pixels),editsRef=useRef({}),selectedFacesRef=useRef({}),assetRef=useRef(active),widthRef=useRef(width),heightRef=useRef(height),autosaveRestored=useRef(false),autosaveReadyRef=useRef(false),autosaveWriteQueue=useRef(Promise.resolve()),loadToken=useRef(0),historyRef=useRef([]),futureRef=useRef([]),historyByAsset=useRef({}),futureByAsset=useRef({}),thumbnailCacheRef=useRef(new Map());
 const library=catalog[edition]||null;
 const currentCategoryAssets=versionLoading?[]:(library?.[category]||[]);
 const filtered=useMemo(()=>currentCategoryAssets.filter(a=>a.id.toLowerCase().includes(query.toLowerCase())).sort((a,b)=>a.id.localeCompare(b.id)),[currentCategoryAssets,query]);
 const editsByTexture=useMemo(()=>{const index=new Map();for(const entry of Object.values(edits||{}))if(entry?.asset&&entry?.pixels)index.set(textureEditKeyFor(entry.asset),entry);return index},[edits]);
 const currentAssetCount=library?((library.Blocks.length||0).toLocaleString()+' blocks · '+(library.Items.length||0).toLocaleString()+' items · '+(library.textureCount||0).toLocaleString()+' textures'):'Loading edition catalog…';
  const versionOptions=edition==='java'?javaVersionOptions:bedrockVersionOptions;
  const filteredVersionOptions=versionOptions.filter(option=>(option.id+' '+option.label).toLowerCase().includes(versionSearch.trim().toLowerCase()));
 function setPixelsSafe(next){const value=typeof next==='function'?next(pixelsRef.current):next;pixelsRef.current=value;setPixels(value)}
 function commitHistory(next){historyRef.current=next;historyByAsset.current[keyFor(assetRef.current)]=next;setHistory(next)}
 function commitFuture(next){futureRef.current=next;futureByAsset.current[keyFor(assetRef.current)]=next;setFuture(next)}
 function switchActiveAsset(next){const previous=assetRef.current,faces={...selectedFacesRef.current};if(previous?.path)faces[selectionKeyFor(previous)]=previous.path;if(next?.path)faces[selectionKeyFor(next)]=next.path;selectedFacesRef.current=faces;setSelectedFaces(faces);const oldKey=keyFor(previous);historyByAsset.current[oldKey]=historyRef.current;futureByAsset.current[oldKey]=futureRef.current;assetRef.current=next;const nextKey=keyFor(next);const nextHistory=historyByAsset.current[nextKey]||[];const nextFuture=futureByAsset.current[nextKey]||[];historyRef.current=nextHistory;futureRef.current=nextFuture;setHistory(nextHistory);setFuture(nextFuture);setActive(next)}
 function clearAllHistory(){historyByAsset.current={};futureByAsset.current={};historyRef.current=[];futureRef.current=[];setHistory([]);setFuture([])}
 function pushHistory(){commitHistory([...historyRef.current,{pixels:[...pixelsRef.current],width:widthRef.current,height:heightRef.current,size:widthRef.current}]);commitFuture([])}
 
 function persistAutosave(nextEdits=editsRef.current,nextActive=assetRef.current){
  if(!autosaveReadyRef.current)return Promise.resolve(false);
  const record={version:4,packName,edition,minecraftVersion,description,author,category,active:nextActive,selectedFaces:selectedFacesRef.current,width:widthRef.current,height:heightRef.current,edits:nextEdits,updatedAt:Date.now()};
  setAutosaveStatus('Saving…');
  const pending=autosaveWriteQueue.current.catch(()=>{}).then(async()=>{
   try{
    await writeAutosaveRecord(record);
    try{localStorage.removeItem(LEGACY_AUTOSAVE_KEY)}catch{}
   }catch(databaseError){
    localStorage.setItem(LEGACY_AUTOSAVE_KEY,JSON.stringify(record));
   }
   return true;
  });
  autosaveWriteQueue.current=pending;
  pending.then(()=>setAutosaveStatus('Saved')).catch(error=>{
   setAutosaveStatus('Save failed');
   setNotice('Autosave failed: '+(error?.message||'browser storage is unavailable')+'. Export your resource pack ZIP to keep a backup.');
  });
  return pending;
 }
 function updateEdits(a,px=pixelsRef.current,w=widthRef.current,h=heightRef.current){
  const next={...editsRef.current,[textureEditKeyFor(a)]:{pixels:[...px],width:w,height:h,size:w,asset:a,updatedAt:Date.now()}};
  editsRef.current=next;setEdits(next);persistAutosave(next,a)
 }
 useEffect(()=>{
  let cancelled=false;
  const restore=async()=>{
   try{
    try{setProjects(JSON.parse(localStorage.getItem('voxel-projects')||'[]'))}catch{setProjects([])}
    let databaseSave=null,legacySave=null;
    try{databaseSave=await readAutosaveRecord()}catch{}
    try{const raw=localStorage.getItem(LEGACY_AUTOSAVE_KEY);if(raw)legacySave=JSON.parse(raw)}catch{}
    const saved=[databaseSave,legacySave].filter(Boolean).sort((a,b)=>(Number(b.updatedAt)||0)-(Number(a.updatedAt)||0))[0]||null;
    if(saved?.edits&&typeof saved.edits==='object'){
     const restoredEdits=normalizeTextureEdits(saved.edits);editsRef.current=restoredEdits;setEdits(restoredEdits);
     if(saved.packName)setPackName(saved.packName);
     if(saved.edition==='java'||saved.edition==='bedrock')setEdition(saved.edition);
     setMinecraftVersion(normalizeMinecraftVersion(saved.edition||'bedrock',saved.minecraftVersion));
     if(saved.category)setCategory(saved.category);
     const restoredFaces={...(saved.selectedFaces&&typeof saved.selectedFaces==='object'?saved.selectedFaces:{})};if(saved.active?.id&&saved.active.path)restoredFaces[selectionKeyFor(saved.active)]=saved.active.path;selectedFacesRef.current=restoredFaces;setSelectedFaces(restoredFaces);
     if(saved.description!==undefined)setDescription(saved.description);
     if(saved.author!==undefined)setAuthor(saved.author);
     if(saved.active?.id){assetRef.current=saved.active;setActive(saved.active);autosaveRestored.current=true}
     const restoredWidth=Math.max(1,Math.min(2048,Number(saved.width)||16));
     const restoredHeight=Math.max(1,Math.min(2048,Number(saved.height)||restoredWidth));
     widthRef.current=restoredWidth;heightRef.current=restoredHeight;
     setWidth(restoredWidth);setHeight(restoredHeight);
     if(legacySave&&(legacySave.updatedAt||0)>=(databaseSave?.updatedAt||0)){
      try{await writeAutosaveRecord({...saved,version:3});localStorage.removeItem(LEGACY_AUTOSAVE_KEY)}catch{}
     }
    }
   }catch(error){
    if(!cancelled)setNotice('Your last autosave could not be restored: '+(error?.message||'unknown storage error')+'. Your manually saved projects may still be available.')
   }
   if(!cancelled){autosaveReadyRef.current=true;setAutosaveReady(true);setAutosaveStatus('Autosave ready')}
  };
  restore();
  return()=>{cancelled=true}
 },[]);
 useEffect(()=>{if(autosaveReady&&!versionLoading)persistAutosave()},[autosaveReady,versionLoading,active,selectedFaces,edition,minecraftVersion,packName,description,author,category,width,height]);
 useEffect(()=>{
  const saveBeforeExit=()=>{
   if(!autosaveReadyRef.current||versionLoading)return;
   if(drawing.current){
    drawing.current=false;
    updateEdits(assetRef.current,pixelsRef.current,widthRef.current,heightRef.current);
   }else{
    persistAutosave(editsRef.current,assetRef.current);
   }
  };
  window.addEventListener('pagehide',saveBeforeExit);
  return()=>window.removeEventListener('pagehide',saveBeforeExit)
 },[packName,edition,minecraftVersion,description,author,category,versionLoading]);
 useEffect(()=>setHexDraft(color.slice(0,7).toUpperCase()),[color]);
 useEffect(()=>{if(!colorPanelOpen)return;const onPointerDown=e=>{if(!colorPickerAnchor.current?.contains(e.target))setColorPanelOpen(false)};const onKeyDown=e=>{if(e.key==='Escape')setColorPanelOpen(false)};document.addEventListener('pointerdown',onPointerDown);window.addEventListener('keydown',onKeyDown);return()=>{document.removeEventListener('pointerdown',onPointerDown);window.removeEventListener('keydown',onKeyDown)}},[colorPanelOpen]);
 useEffect(()=>{try{localStorage.setItem('voxel-projects',JSON.stringify(projects))}catch{setNotice('Storage is full. Export your project ZIP to keep a backup.') }},[projects]);
 useEffect(()=>{
  let cancelled=false;
  const loadVersionLists=async()=>{
   setVersionsLoading(true);
   const storageKey='voxel-minecraft-version-options-v2';
   try{
    const cached=JSON.parse(localStorage.getItem(storageKey)||'null');
    if(cached?.savedAt>Date.now()-12*60*60*1000&&Array.isArray(cached.java)&&Array.isArray(cached.bedrock)&&cached.java.length&&cached.bedrock.length){
     if(!cancelled){setJavaVersionOptions(cached.java);setBedrockVersionOptions(cached.bedrock);setVersionsLoading(false)}
     return;
    }
   }catch{}
   try{
    const [javaBranches,bedrockReleases,stableCommits,betaCommits]=await Promise.all([
     fetchGithubPages(page=>'https://api.github.com/repos/InventivetalentDev/minecraft-assets/branches?per_page=100&page='+page),
     fetchGithubPages(page=>'https://api.github.com/repos/Mojang/bedrock-samples/releases?per_page=100&page='+page),
     fetchGithubPages(page=>'https://api.github.com/repos/bedrock-dot-dev/packs/commits?path=stable/resource/manifest.json&per_page=100&page='+page),
     fetchGithubPages(page=>'https://api.github.com/repos/bedrock-dot-dev/packs/commits?path=beta/resource/manifest.json&per_page=100&page='+page)
    ]);
    const javaOptions=buildJavaVersionOptions([javaBranches]);
    const bedrockOptions=buildBedrockVersionOptions(bedrockReleases,stableCommits,betaCommits);
    if(!cancelled){
     setJavaVersionOptions(javaOptions);setBedrockVersionOptions(bedrockOptions);setVersionListError('');
     try{localStorage.setItem(storageKey,JSON.stringify({savedAt:Date.now(),java:javaOptions,bedrock:bedrockOptions}))}catch{}
    }
   }catch(error){
    if(!cancelled)setVersionListError('Could not refresh the full Minecraft version list. Cached or bundled versions remain available. '+(error?.message||''));
   }finally{if(!cancelled)setVersionsLoading(false)}
  };
  loadVersionLists();
  return()=>{cancelled=true}
 },[]);
 useEffect(()=>{let cancelled=false;Promise.all([
  fetch(import.meta.env.BASE_URL+'data/minecraft-java-26.3.json?v=1.2.0').then(r=>{if(!r.ok)throw new Error('Java catalog download failed');return r.json()}),
  fetch(import.meta.env.BASE_URL+'data/minecraft-bedrock-26.63.json?v=1.2.0').then(r=>{if(!r.ok)throw new Error('Bedrock catalog download failed');return r.json()})
 ]).then(([javaData,bedrockData])=>{
  if(cancelled)return;
  const javaLibrary=buildEditionCatalog(javaData,'java'),bedrockLibrary=buildEditionCatalog(bedrockData,'bedrock');
  catalogCacheRef.current['java:'+DEFAULT_JAVA_VERSION]=javaLibrary;
  catalogCacheRef.current['bedrock:'+DEFAULT_BEDROCK_VERSION]=bedrockLibrary;
  loadedVersionRef.current={edition:'bedrock',version:DEFAULT_BEDROCK_VERSION};
  setCatalog({java:javaLibrary,bedrock:bedrockLibrary});setCatalogReady(true);
  const initial=bedrockLibrary.Blocks.find(x=>x.id==='grass_block')||bedrockLibrary.Blocks[0];
  if(initial&&!autosaveRestored.current){assetRef.current=initial;setActive(initial)}
 }).catch(error=>{if(!cancelled){setCatalogError('The bundled Minecraft catalog could not be loaded: '+(error?.message||'refresh and try again'));setCatalogReady(false)}});
 return()=>{cancelled=true}
 },[]);
 useEffect(()=>{
  if(!catalogReady||!autosaveReady||versionsLoading)return;
  const desired=normalizeMinecraftVersion(edition,minecraftVersion),loaded=loadedVersionRef.current;
  if(loaded.edition!==edition||loaded.version!==desired)activateMinecraftVersion(edition,desired,{preserveActive:true});
 },[catalogReady,autosaveReady,versionsLoading]);
 useEffect(()=>{widthRef.current=width;heightRef.current=height},[width,height]);
 useEffect(()=>{assetRef.current=active;setActiveLoaded(false);const token=++loadToken.current;const saved=findEditForAsset(editsRef.current,active);if(saved){const w=saved.width||saved.size||16,h=saved.height||saved.size||w;widthRef.current=w;heightRef.current=h;setWidth(w);setHeight(h);setPixelsSafe(saved.pixels);setActiveLoaded(true);return}
 const primary=textureImageUrl(active,active.edition||edition);
 const useFallback=message=>{if(token!==loadToken.current)return;const w=16,h=16;widthRef.current=w;heightRef.current=h;setWidth(w);setHeight(h);setPixelsSafe(fallbackPixels(active.id,w,h));setActiveLoaded(true);if(message)setNotice(message)};
 if(!primary){useFallback('This block or item has no single texture file. Browse All textures or select a texture component when available.');return()=>{loadToken.current++}}
 loadTexturePixels(primary).then(result=>{if(token!==loadToken.current)return;widthRef.current=result.width;heightRef.current=result.height;setWidth(result.width);setHeight(result.height);setPixelsSafe(result.pixels);setActiveLoaded(true)}).catch(error=>useFallback('Could not load the exact vanilla texture for '+active.id+': '+error.message+'. Check the connection and try again.'));
 return()=>{loadToken.current++}
 },[active,edition]);
 useEffect(()=>{
  const c=canvas.current;if(!c)return;
  const draw=()=>{
   const ctx=c.getContext('2d');if(!ctx)return;
   c.width=width*zoom;c.height=height*zoom;
   ctx.clearRect(0,0,c.width,c.height);ctx.imageSmoothingEnabled=false;
   pixels.forEach((v,i)=>{ctx.fillStyle=v;ctx.fillRect((i%width)*zoom,Math.floor(i/width)*zoom,zoom,zoom)});
   if(!grid)return;
   // Keep grid strokes at a steady CSS-pixel thickness even when a high-resolution
   // texture is scaled down to fit the editor.
   const rect=c.getBoundingClientRect();
   const scaleX=c.width/Math.max(1,rect.width),scaleY=c.height/Math.max(1,rect.height);
   const minorX=Math.max(.01,scaleX*.85),minorY=Math.max(.01,scaleY*.85);
   ctx.fillStyle='rgba(5,12,22,.58)';
   for(let x=0;x<=width;x++)if(x%8!==0)ctx.fillRect(x*zoom-minorX/2,0,minorX,c.height);
   for(let y=0;y<=height;y++)if(y%8!==0)ctx.fillRect(0,y*zoom-minorY/2,c.width,minorY);
   // Stronger subdivisions make large canvases easier to read without cluttering
   // the individual pixels with heavy strokes.
   const majorX=Math.max(minorX,scaleX*1.2),majorY=Math.max(minorY,scaleY*1.2);
   ctx.fillStyle='rgba(112,211,255,.34)';
   for(let x=0;x<=width;x+=8)ctx.fillRect(x*zoom-majorX/2,0,majorX,c.height);
   for(let y=0;y<=height;y+=8)ctx.fillRect(0,y*zoom-majorY/2,c.width,majorY);
  };
  draw();
  window.addEventListener('resize',draw);
  return()=>window.removeEventListener('resize',draw);
 },[pixels,width,height,zoom,grid,page]);
 useEffect(()=>{const onKeyDown=e=>{if(!(e.ctrlKey||e.metaKey)||e.altKey)return;const target=e.target;if(target?.closest?.('input,textarea,select,[contenteditable="true"],[role="textbox"]'))return;const key=e.key.toLowerCase();if(key==='z'&&!e.shiftKey){e.preventDefault();undo()}else if(key==='y'||(key==='z'&&e.shiftKey)){e.preventDefault();redo()}};window.addEventListener('keydown',onKeyDown);return()=>window.removeEventListener('keydown',onKeyDown)},[history,future,active,width,height]);
 function point(e){const r=canvas.current.getBoundingClientRect();return{x:Math.max(0,Math.min(width-1,Math.floor((e.clientX-r.left)*width/r.width))),y:Math.max(0,Math.min(height-1,Math.floor((e.clientY-r.top)*height/r.height)))}}
 function chooseAsset(a){if(!a||versionLoading)return;const base={...a,edition,path:a.path||a.texturePaths?.[0]||''},remembered=selectedFacesRef.current[selectionKeyFor(base)],path=remembered&&base.texturePaths?.includes(remembered)?remembered:base.path,next={...base,path};if(keyFor(next)===keyFor(active))return;switchActiveAsset(next)}
 function chooseTextureFace(path){if(versionLoading||!path||path===active.path)return;switchActiveAsset({...active,path})}
 async function activateMinecraftVersion(nextEdition,nextVersion,{preserveActive=false}={}){
  const desired=normalizeMinecraftVersion(nextEdition,nextVersion);
  if(loadedVersionRef.current.edition===nextEdition&&loadedVersionRef.current.version===desired){
   setEdition(nextEdition);setMinecraftVersion(desired);setVersionError('');return true;
  }
  const request=++versionLoadToken.current,previous={...loadedVersionRef.current};
  setVersionLoading(true);setVersionError('');setEdition(nextEdition);setMinecraftVersion(desired);
  try{
   const cacheKey=nextEdition+':'+desired;
   let nextLibrary=catalogCacheRef.current[cacheKey];
   if(!nextLibrary)nextLibrary=await loadRemoteVersionCatalog(nextEdition,desired,bedrockVersionOptions);
   if(request!==versionLoadToken.current)return false;
   if(!nextLibrary?.textureCount)throw new Error('This version archive has no usable texture images.');
   catalogCacheRef.current[cacheKey]=nextLibrary;
   setCatalog(current=>({...current,[nextEdition]:nextLibrary}));
   loadedVersionRef.current={edition:nextEdition,version:desired};
   if(!preserveActive){
    setCategory('Blocks');setQuery('');
    const first=nextLibrary.Blocks?.find(asset=>asset.id==='grass_block')||nextLibrary.Blocks?.[0]||nextLibrary.Items?.[0]||nextLibrary['All textures']?.[0];
    if(first)switchActiveAsset({...first,edition:nextEdition,minecraftVersion:desired,path:first.path||first.texturePaths?.[0]||''});
   }
   setVersionLoading(false);setVersionError('');
   if(!preserveActive)setNotice('Loaded '+(nextEdition==='java'?'Java ':'Bedrock ')+desired+' · '+nextLibrary.textureCount.toLocaleString()+' texture images.');
   return true;
  }catch(error){
   if(request!==versionLoadToken.current)return false;
   setEdition(previous.edition);setMinecraftVersion(previous.version);setVersionLoading(false);
   const message=error?.message||'Could not load the requested Minecraft version.';
   setVersionError(message);setNotice('Could not load '+desired+': '+message);
   return false;
  }
 }
 function switchMinecraftVersion(nextVersion){if(nextVersion===minecraftVersion&&edition===loadedVersionRef.current.edition)return;activateMinecraftVersion(edition,nextVersion)}
  async function loadExactVersionFromSearch(){
   const requested=versionSearch.trim().replace(/^v/i,'');
   if(!requested){setNotice('Enter a Minecraft version ID first.');return}
   if(!/^[a-z0-9._-]+$/i.test(requested)){setVersionError('Use only letters, numbers, dots, underscores, or hyphens in a version ID.');return}
   const loaded=await activateMinecraftVersion(edition,requested);
   if(!loaded)return;
   if(edition==='java'){
    const option={id:requested,label:requested+' · Custom archive',repo:'InventivetalentDev/minecraft-assets',ref:requested,texturePrefix:'assets/minecraft/textures/',exportRoot:''};
    setJavaVersionOptions(current=>current.some(item=>item.id===requested)?current:[...current,option].sort(sortVersionOptions));
   }else{
    const option={id:requested,label:requested+' · Custom sample pack',repo:'Mojang/bedrock-samples',ref:'v'+requested,texturePrefix:'resource_pack/textures/',exportRoot:'resource_pack/',manifestPath:'resource_pack/manifest.json'};
    setBedrockVersionOptions(current=>current.some(item=>item.id===requested)?current:[...current,option].sort(sortVersionOptions));
   }
   setVersionSearch('');
  }
  function switchEdition(nextEdition){if(nextEdition===edition)return;setVersionSearch('');activateMinecraftVersion(nextEdition,defaultVersionForEdition(nextEdition))}
 function undo(){if(versionLoading)return;const stack=historyRef.current;if(!stack.length)return;const previous=stack[stack.length-1],w=previous.width||previous.size||16,h=previous.height||previous.size||w;commitFuture([{pixels:[...pixelsRef.current],width:widthRef.current,height:heightRef.current},...futureRef.current]);commitHistory(stack.slice(0,-1));widthRef.current=w;heightRef.current=h;setWidth(w);setHeight(h);setPixelsSafe(previous.pixels);updateEdits(active,previous.pixels,w,h)}
 function redo(){if(versionLoading)return;const stack=futureRef.current;if(!stack.length)return;const next=stack[0],w=next.width||next.size||16,h=next.height||next.size||w;commitHistory([...historyRef.current,{pixels:[...pixelsRef.current],width:widthRef.current,height:heightRef.current}]);commitFuture(stack.slice(1));widthRef.current=w;heightRef.current=h;setWidth(w);setHeight(h);setPixelsSafe(next.pixels);updateEdits(active,next.pixels,w,h)}
 function operateClick(x,y){const base=[...pixelsRef.current];if(tool==='fill'){const out=flood(base,width,height,{x,y},color);setPixelsSafe(out);updateEdits(active,out);return}
 if(tool==='replace'){const target=base[y*width+x];const out=base.map(v=>v===target?color:v);setPixelsSafe(out);updateEdits(active,out);return}
 }
 function drawAt(base,x,y,mode){if(mode==='pencil')return paintAt(base,width,height,x,y,color,0);if(mode==='brush')return paintAt(base,width,height,x,y,color,Math.max(1,brushSize)-1);if(mode==='eraser')return paintAt(base,width,height,x,y,'#ffffff00',Math.max(1,brushSize)-1);if(mode==='brighten'||mode==='darken'){const amount=mode==='brighten'?22:-22;const out=[...base],idx=y*width+x;out[idx]=shade(out[idx],amount);return out}if(mode==='spray'||mode==='noise'){const out=[...base],radius=mode==='spray'?Math.max(2,brushSize*2):Math.max(1,brushSize);const dots=mode==='spray'?Math.max(3,brushSize*4):Math.max(6,brushSize*8);for(let k=0;k<dots;k++){const dx=Math.floor((Math.random()*2-1)*radius),dy=Math.floor((Math.random()*2-1)*radius);const xx=x+dx,yy=y+dy;if(xx>=0&&yy>=0&&xx<width&&yy<height&&dx*dx+dy*dy<=radius*radius)out[yy*width+xx]=mode==='noise'?(Math.random()>.5?shade(color,Math.floor(Math.random()*50)):shade(color,-Math.floor(Math.random()*50))):color}return out}return base}
 function startDraw(e){if(!activeLoaded||versionLoading)return;const p=point(e);if(tool==='picker'){setColor(pixelsRef.current[p.y*width+p.x]);setTool('pencil');return}
 pushHistory();drawing.current=true;strokeStart.current=p;strokeBase.current=[...pixelsRef.current];canvas.current.setPointerCapture?.(e.pointerId);
 if(['fill','replace'].includes(tool)){operateClick(p.x,p.y);drawing.current=false;return}
 if(['line','rectangle','filledRectangle','ellipse','filledEllipse'].includes(tool)){setPixelsSafe(drawShape(strokeBase.current,width,height,tool,p,p,color));return}
 setPixelsSafe(drawAt(strokeBase.current,p.x,p.y,tool))
 }
 function moveDraw(e){if(!drawing.current)return;const p=point(e);if(['line','rectangle','filledRectangle','ellipse','filledEllipse'].includes(tool)){setPixelsSafe(drawShape(strokeBase.current,width,height,tool,strokeStart.current,p,color));return}setPixelsSafe(prev=>drawAt(prev,p.x,p.y,tool))}
 function endDraw(){if(!drawing.current)return;drawing.current=false;strokeStart.current=null;strokeBase.current=null;updateEdits(active)}
 function transform(mode){if(versionLoading)return;pushHistory();const out=Array(width*height).fill('#ffffff00');for(let y=0;y<height;y++)for(let x=0;x<width;x++){const sx=mode==='horizontal'?width-1-x:x,sy=mode==='vertical'?height-1-y:y;out[y*width+x]=pixelsRef.current[sy*width+sx]}setPixelsSafe(out);updateEdits(active,out)}
 function resizeCanvas(newSize){if(versionLoading)return;const oldWidth=width,oldHeight=height,src=pixelsRef.current,canvasEl=document.createElement('canvas');canvasEl.width=oldWidth;canvasEl.height=oldHeight;const ctx=canvasEl.getContext('2d');const img=ctx.createImageData(oldWidth,oldHeight);src.forEach((p,i)=>{const[r,g,b,a]=toRGBA(p);img.data.set([r,g,b,a],i*4)});ctx.putImageData(img,0,0);const tmp=document.createElement('canvas');tmp.width=newSize;tmp.height=newSize;const tx=tmp.getContext('2d');tx.imageSmoothingEnabled=false;tx.drawImage(canvasEl,0,0,newSize,newSize);const data=tx.getImageData(0,0,newSize,newSize).data;const next=Array.from({length:newSize*newSize},(_,i)=>rgbaHex(data[i*4],data[i*4+1],data[i*4+2],data[i*4+3]));pushHistory();widthRef.current=newSize;heightRef.current=newSize;setWidth(newSize);setHeight(newSize);setPixelsSafe(next);updateEdits(active,next,newSize,newSize)}
 function exportPng(){if(versionLoading)return;const c=document.createElement('canvas');c.width=width;c.height=height;const x=c.getContext('2d');pixelsRef.current.forEach((v,i)=>{x.fillStyle=v;x.fillRect(i%width,Math.floor(i/width),1,1)});c.toBlob(b=>{if(!b)return;const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=active.id+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(u),1200)})}
 async function exportPack(){
  if(versionLoading||!activeLoaded||exporting){setNotice('Wait for the selected Minecraft version and texture to finish loading before exporting.');return}
  setExporting(true);
  try{
   const selectedVersion=normalizeMinecraftVersion(edition,minecraftVersion);
   const all=normalizeTextureEdits(editsRef.current);
   const currentKey=textureEditKeyFor(active);
   if(all[currentKey])all[currentKey]={...all[currentKey],asset:active,pixels:[...pixelsRef.current],width:widthRef.current,height:heightRef.current,size:widthRef.current,updatedAt:Date.now()};
   const entriesByPath=new Map();
   for(const entry of Object.values(all)){
    const asset=entry?.asset;
    if(!asset||!Array.isArray(entry.pixels)||(asset.edition||edition)!==edition||assetVersion(asset)!==selectedVersion)continue;
    const path=resourcePath(asset,asset.edition||edition);
    if(path)entriesByPath.set(path,entry);
   }
   if(!entriesByPath.size)setNotice('No edited textures are saved for '+(edition==='java'?'Java ':'Bedrock ')+selectedVersion+' yet. Edit a texture before exporting.');
   const zip=new JSZip();
   let count=0,index=0;
   for(const [path,entry] of entriesByPath){
    const width=Number(entry.width||entry.size||16),height=Number(entry.height||entry.size||width);
    if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||entry.pixels.length!==width*height)throw new Error('The saved pixel data for '+path+' is incomplete. Reopen that texture and save it again.');
    let blob;
    const ext=path.split('.').pop().toLowerCase();
    if(ext==='tga')blob=encodeTgaBlob(entry.pixels,width,height);
    else{
     const canvas=pixelsToCanvas(entry.pixels,width,height);
     blob=await new Promise((resolve,reject)=>canvas.toBlob(result=>result?resolve(result):reject(new Error('The browser could not encode '+path+'. Try exporting again.')),ext==='jpg'||ext==='jpeg'?'image/jpeg':'image/png'));
    }
    if(!blob)throw new Error('The texture '+path+' could not be encoded, so the pack was not downloaded.');
    zip.file(path,blob);
    count++;
    index++;
    if(index%8===0){setNotice('Preparing resource pack… '+index+' of '+entriesByPath.size+' textures');await new Promise(resolve=>setTimeout(resolve,0))}
   }
   if(edition==='bedrock'){
    const uuid=()=>crypto.randomUUID(),minEngineVersion=library?.minEngineVersion||engineVersionParts(selectedVersion);
    zip.file('manifest.json',JSON.stringify({format_version:2,header:{name:packName,description,uuid:uuid(),version:[1,0,0],min_engine_version:minEngineVersion},modules:[{type:'resources',uuid:uuid(),version:[1,0,0]}],metadata:{authors:[author]}},null,2));
    zip.file('pack_icon.png',await new Promise((resolve,reject)=>{const canvas=document.createElement('canvas');canvas.width=canvas.height=64;const ctx=canvas.getContext('2d');ctx.fillStyle='#79a85a';ctx.fillRect(0,0,64,64);ctx.fillStyle='#142016';ctx.font='bold 38px sans-serif';ctx.fillText('V',15,48);canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Could not create the pack icon.'))) }));
   }else zip.file('pack.mcmeta',JSON.stringify({pack:{pack_format:ResourcePackFormat(edition),description}},null,2));
   const expectedFiles=count+(edition==='bedrock'?2:1);
   const actualFiles=Object.values(zip.files).filter(item=>!item.dir).length;if(actualFiles!==expectedFiles)throw new Error('The resource pack file check failed. Expected '+expectedFiles+' files but prepared '+actualFiles+'. Nothing was downloaded.');
   setNotice('Building resource pack… 0%');
   const blob=await zip.generateAsync({type:'blob'},progress=>setNotice('Building resource pack… '+Math.round(progress.percent)+'%'));
   const url=URL.createObjectURL(blob),link=document.createElement('a');
   link.href=url;link.download=slug(packName)+(edition==='bedrock'?'.mcpack':'.zip');link.click();
   setTimeout(()=>URL.revokeObjectURL(url),1500);
   setNotice('Exported '+count+' edited texture file'+(count===1?'':'s')+' for '+(edition==='java'?'Java ':'Bedrock ')+selectedVersion+'.');
  }catch(error){
   setNotice('Pack export failed: '+(error?.message||'unknown error')+'. Your edits are still saved in the editor.');
  }finally{setExporting(false)}
 }
 function ResourcePackFormat(){return parseInt(library?.packFormat,10)||legacyJavaPackFormat(minecraftVersion)}
 function saveCurrentProject(){
  if(versionLoading){setNotice('Finish loading the selected Minecraft version before saving this project.');return null}
  if(!activeLoaded){setNotice('The selected texture is still loading. Wait for it to finish, then save again.');return null}
  const w=widthRef.current,h=heightRef.current,px=[...pixelsRef.current],nextEdits={...normalizeTextureEdits(editsRef.current),[textureEditKeyFor(active)]:{asset:active,pixels:px,width:w,height:h,size:w,updatedAt:Date.now()}};
  editsRef.current=nextEdits;setEdits(nextEdits);
  const existing=projects.find(p=>p.name===packName);
  const project={id:existing?.id||Date.now(),name:packName,edition,minecraftVersion,description,author,selectedFaces:{...selectedFacesRef.current},edits:nextEdits};
  const nextProjects=[project,...projects.filter(p=>p.id!==project.id&&p.name!==packName)];
  try{localStorage.setItem('voxel-projects',JSON.stringify(nextProjects))}
  catch(error){setNotice('Could not save this project in browser storage. Your current project has been kept open. Export a resource pack ZIP to make a backup.');return null}
  setProjects(nextProjects);
  const autosavePromise=persistAutosave(nextEdits,active);
  return{project,autosavePromise}
 }
 function save(){const saved=saveCurrentProject();if(saved)setNotice('Project saved in My projects')}
 async function newProject(){
  if(versionLoading){setNotice('Finish loading the selected Minecraft version before creating a new project.');return}
  if(!activeLoaded){setNotice('Wait for the selected texture to finish loading before creating a new project.');return}
  if(!autosaveReadyRef.current){setNotice('Your saved work is still being restored. Please try again in a moment.');return}
  const saved=saveCurrentProject();if(!saved)return;
  try{await saved.autosavePromise}catch{}
  const usedNames=new Set([...projects.map(p=>p.name),saved.project.name]);
  let newName='New Resource Pack',suffix=2;
  while(usedNames.has(newName)){newName='New Resource Pack '+suffix;suffix++}
  const nextActive={...assetRef.current};
  const nextFaces=nextActive.path?{[selectionKeyFor(nextActive)]:nextActive.path}:{};
  editsRef.current={};setEdits({});thumbnailCacheRef.current.clear();
  selectedFacesRef.current=nextFaces;setSelectedFaces(nextFaces);
  assetRef.current=nextActive;
  clearAllHistory();
  widthRef.current=16;heightRef.current=16;setWidth(16);setHeight(16);
  setPixelsSafe(fallbackPixels(nextActive.id||'new_texture',16));
  setActiveLoaded(false);
  setCategory(nextActive.category||'Blocks');setQuery('');
  setPackName(newName);setDescription('A custom Minecraft resource pack.');setAuthor('Creator');
  setActive(nextActive);
  setPage('editor');
  setNotice('Saved "'+saved.project.name+'" to My projects and created "'+newName+'".');
 }
 async function loadProject(p){
  const targetEdition=p.edition==='java'?'java':'bedrock',targetVersion=normalizeMinecraftVersion(targetEdition,p.minecraftVersion);
  const loaded=await activateMinecraftVersion(targetEdition,targetVersion,{preserveActive:true});if(!loaded)return;
  clearAllHistory();editsRef.current=normalizeTextureEdits(p.edits||{});setEdits(editsRef.current);
  const allEntries=Object.values(editsRef.current);
  const entry=allEntries.find(item=>item?.asset&&(item.asset.edition||targetEdition)===targetEdition&&assetVersion(item.asset)===targetVersion)||allEntries[0];
  const faces={...(p.selectedFaces||{})};
  if(entry?.asset?.id&&entry.asset.path)faces[selectionKeyFor({...entry.asset,edition:targetEdition,minecraftVersion:targetVersion})]=entry.asset.path;
  selectedFacesRef.current=faces;setSelectedFaces(faces);setPackName(p.name);setEdition(targetEdition);setMinecraftVersion(targetVersion);setDescription(p.description||'');setAuthor(p.author||'');
  if(entry){
   const restoredAsset={...entry.asset,edition:targetEdition,minecraftVersion:targetVersion};
   const w=entry.width||entry.size||16,h=entry.height||entry.size||w;widthRef.current=w;heightRef.current=h;setWidth(w);setHeight(h);assetRef.current=restoredAsset;setActive(restoredAsset);setPixelsSafe(entry.pixels);
  }
  persistAutosave(editsRef.current,entry?.asset||assetRef.current);setPage('editor');
}
 function importFile(f){if(!f||versionLoading)return;const img=new Image();img.onload=()=>{const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingEnabled=false;x.drawImage(img,0,0,w,h);const d=x.getImageData(0,0,w,h).data;const next=Array.from({length:w*h},(_,i)=>rgbaHex(d[i*4],d[i*4+1],d[i*4+2],d[i*4+3]));pushHistory();widthRef.current=w;heightRef.current=h;setWidth(w);setHeight(h);setPixelsSafe(next);updateEdits(active,next,w,h);URL.revokeObjectURL(img.src)};img.onerror=()=>setNotice('Could not import that image. Try PNG or WebP.');img.src=URL.createObjectURL(f)}
 function thumbnailUrl(a){const key=textureEditKeyFor(a),changed=editsByTexture.get(key);if(!changed)return textureImageUrl(a,edition);const cached=thumbnailCacheRef.current.get(key);if(cached?.entry===changed)return cached.url;const url=pixelsToDataUrl(changed.pixels,changed.width||changed.size,changed.height||changed.size||changed.width||changed.size);thumbnailCacheRef.current.set(key,{entry:changed,url});return url}
 const toolsRow=(list)=>list.map(([id,label,Icon])=><button key={id} title={label} aria-label={label} className={'tool-button '+(tool===id?'selected':'')} onClick={()=>setTool(id)}><Icon/><span>{label}</span></button>);
 return <div className="app"><header><div className="brand">▦ VOXEL<span>STUDIO</span><small>MINECRAFT TEXTURE WORKSHOP</small></div><nav>{[['editor','Texture editor'],['projects','My projects'],['pixel','Pixel art']].map(([id,t])=><button key={id} className={page===id?'active':''} onClick={()=>setPage(id)}>{t}</button>)}</nav><button className="primary" onClick={exportPack} disabled={versionLoading||!activeLoaded||exporting}><Download size={15}/> {exporting?'Building pack…':versionLoading?'Loading version…':'Export pack'}</button></header>
 <section className="neon-banner" aria-label="Voxel Studio pixel art workshop">
  <div className="banner-copy">
   <div className="banner-kicker"><span className="live-dot"/> PIXEL WORLD LAB <span className="kicker-divider">/</span> TEXTURE WORKSHOP</div>
   <h2>Build worlds <span>one pixel</span> at a time.</h2>
   <p>Shape the little details that make a whole world feel alive.</p>
   <div className="banner-tags"><span>PIXEL PERFECT</span><span>JAVA + BEDROCK</span><span>YOUR CREATIVE SPACE</span></div>
  </div>
  <div className="neon-scene" aria-hidden="true">
   <div className="scene-stars"/>
   <div className="scene-sun"/>
   <div className="scene-mountain mountain-back"/>
   <div className="scene-mountain mountain-front"/>
   <div className="scene-city"><i className="scene-building b-one"/><i className="scene-building b-two"/><i className="scene-building b-three"/><i className="scene-building b-four"/><i className="scene-building b-five"/></div>
   <div className="scene-grid"/>
   <div className="scene-cube cube-one"/><div className="scene-cube cube-two"/><div className="scene-cube cube-three"/>
  </div>
 </section>
 {page==='editor'&&<><div className="projectbar"><b>WORKSPACE /</b><input value={packName} onChange={e=>setPackName(e.target.value)}/><span className={"autosave-status "+(autosaveStatus==="Saved"?"is-saved":autosaveStatus==="Save failed"?"is-error":"")} role="status" aria-live="polite">{autosaveStatus}</span><div className="color-picker-anchor" ref={colorPickerAnchor}><button type="button" className={"color-launcher "+(colorPanelOpen?"active":"")} onClick={()=>setColorPanelOpen(v=>!v)} aria-expanded={colorPanelOpen} aria-controls="drawing-colour-popover" title="Open drawing colour picker"><Palette/><span>Open Colour Picker</span><i className="color-chip" style={{backgroundColor:color.slice(0,7)}}/><small>{color.slice(0,7).toUpperCase()}</small></button>{colorPanelOpen&&<section className="color-popover" id="drawing-colour-popover" aria-label="Drawing colour picker"><div className="color-popover-head"><div><b>DRAWING COLOUR</b><small>Choose the colour for your next stroke</small></div><button type="button" className="picker-close" onClick={()=>setColorPanelOpen(false)} aria-label="Close colour picker">×</button></div><label className="picker-color-row"><span>Choose colour</span><input type="color" className="picker-color-input" aria-label="Choose drawing colour" value={color.slice(0,7)} onChange={e=>setColor(e.target.value)}/></label><label className="picker-hex-row"><span>HEX</span><input type="text" value={hexDraft} maxLength={7} spellCheck="false" onChange={e=>{const value=e.target.value.toUpperCase();setHexDraft(value);if(/^#[0-9A-F]{6}$/.test(value))setColor(value.toLowerCase())}} onBlur={()=>setHexDraft(color.slice(0,7).toUpperCase())} aria-label="Hex colour value"/></label><div className="picker-swatches" aria-label="Quick colour swatches">{fallbackColors.map(c=><button type="button" key={c} className={"picker-swatch "+(color.slice(0,7).toLowerCase()===c.toLowerCase()?"selected":"")} style={{"--swatch":c}} onClick={()=>setColor(c)} title={"Use "+c} aria-label={"Use colour "+c}/>)}</div><button type="button" className="pipette-action" onClick={()=>{setTool("picker");setColorPanelOpen(false)}}><Pipette/> Sample colour from texture</button></section>}</div><button onClick={undo} disabled={versionLoading||!history.length} title={"Undo "+history.length+" previous actions (Ctrl+Z)"}><Undo2/> Undo {history.length>0&&<small className="history-count">{history.length}</small>} <kbd>Ctrl Z</kbd></button><button onClick={redo} disabled={versionLoading||!future.length} title={"Redo "+future.length+" actions (Ctrl+Y or Ctrl+Shift+Z)"}><Redo2/> Redo {future.length>0&&<small className="history-count">{future.length}</small>} <kbd>Ctrl Y</kbd></button><button onClick={()=>file.current.click()} disabled={versionLoading}><Upload/> Import PNG</button><input ref={file} hidden type="file" accept="image/png,image/webp" onChange={e=>{importFile(e.target.files[0]);e.target.value=''}}/><button onClick={save} disabled={versionLoading||!activeLoaded} title={activeLoaded?'Save this project':'Wait for the selected texture to finish loading'}><Save/> Save</button><button className="new-project-button" onClick={newProject} disabled={versionLoading||!activeLoaded||!autosaveReady} title="Save the current project, then start a separate new project"><Plus/> New Project</button></div>
 <main><aside className="assets"><div className="aside-title"><h3>Vanilla assets</h3><span>{edition==='java'?'JAVA ':'BEDROCK '}{minecraftVersion}</span></div><div className="searchbox"><Search/><input placeholder="Search blocks, items, and textures..." value={query} onChange={e=>setQuery(e.target.value)}/></div><div className="tabs">{ASSET_CATEGORIES.map(c=><button key={c} className={category===c?'active':''} onClick={()=>setCategory(c)}>{c}{library&&c==='Blocks'?' · '+library.Blocks.length:c==='Items'&&library?' · '+library.Items.length:c==='All textures'&&library?' · '+library.textureCount:''}</button>)}</div>{catalogError&&<p className="warning">{catalogError}</p>}{!catalogReady&&<p className="muted">Loading the bundled Minecraft texture libraries…</p>}{versionLoading&&<p className="muted">Downloading the {edition==='java'?'Java':'Bedrock'} {minecraftVersion} texture archive…</p>}<div className="assetlist">{filtered.map(a=><button key={keyFor(a)} disabled={versionLoading} className={'asset-card '+(active.id===a.id&&active.category===category&&active.path===a.path?'chosen':'')} onClick={()=>chooseAsset(a)}><img loading="lazy" src={thumbnailUrl(a)||undefined} onError={async e=>{const img=e.currentTarget;if(/\.tga$/i.test(a.path||'')&&!img.dataset.tgaTried){img.dataset.tgaTried='1';try{img.src=await tgaToDataUrl(thumbnailUrl(a))}catch{img.style.opacity='.12'}}else img.style.opacity='.12'}}/><span>{a.id.replaceAll('_',' ')}</span></button>)}</div><div className="asset-foot">Showing {filtered.length.toLocaleString()} of {currentCategoryAssets.length.toLocaleString()} {category.toLowerCase()}</div>{category==='Blocks'&&<p className="asset-component-note">Many blocks use multiple separate 2D textures. Choose a texture component in the right-hand panel; this editor edits one component at a time, not a complete 3D block model.</p>}</aside>
 <section className="workspace"><div className="workhead"><div><small>TEXTURE WORKSPACE · {active.category.toUpperCase()}</small><h1>{active.id.replaceAll('_',' ')} <em>{width} × {height} PNG</em></h1></div><div className="work-actions"><button onClick={()=>setGrid(!grid)} className={grid?'active':''}><Grid3X3/> Grid</button><button onClick={()=>setZoom(z=>Math.max(8,z-2))}>−</button><button onClick={()=>setZoom(z=>Math.min(48,z+2))}>＋</button></div></div><div className="canvasstage"><div className="canvas-wrap"><canvas ref={canvas} onPointerDown={startDraw} onPointerMove={moveDraw} onPointerUp={endDraw} onPointerCancel={endDraw}/></div></div><div className="tool-dock"><div className="color-control-bar"><div className="color-control-title"><Palette/><div><b>DRAW COLOUR</b><small>Current colour for your drawing tools</small></div></div><label className="active-color-field" title="Open the colour selector"><input type="color" aria-label="Choose drawing colour" value={color.slice(0,7)} onChange={e=>setColor(e.target.value)}/><span>{color.slice(0,7).toUpperCase()}</span><small>Change</small></label><div className="quick-colors" aria-label="Quick colour choices">{fallbackColors.slice(0,10).map(c=><button type="button" key={c} className={color.slice(0,7).toLowerCase()===c.toLowerCase()?"quick-color selected":"quick-color"} style={{"--swatch":c}} onClick={()=>setColor(c)} title={"Use "+c} aria-label={"Use colour "+c}/>)}</div><button type="button" className="canvas-picker-button" onClick={()=>setTool("picker")} title="Choose a colour directly from the texture"><Pipette/> Pick from canvas</button></div><div className="tool-grid">{toolsRow(toolsList)}</div><div className="tool-options"><label>Brush size <input type="range" min="1" max="8" value={brushSize} onChange={e=>setBrushSize(+e.target.value)}/><b>{brushSize}px</b></label><label>Canvas<select value={width===height?String(width):'original'} onChange={e=>{if(e.target.value!=='original')resizeCanvas(+e.target.value)}}>{width!==height&&<option value="original" disabled>{width} × {height} (original)</option>}{[8,16,32,64,128].map(n=><option key={n} value={n}>{n} × {n}</option>)}</select></label><button onClick={()=>transform('horizontal')} title="Flip the active texture horizontally"><FlipHorizontal/> Flip H</button><button onClick={()=>transform('vertical')} title="Flip the active texture vertically"><FlipVertical/> Flip V</button><button onClick={exportPng}><Download/> PNG</button></div></div></section>
 <aside className="right"><h3><Palette/> Colour palette</h3><div className="colour-pick"><input type="color" value={color.slice(0,7)} onChange={e=>setColor(e.target.value)} aria-label="Sidebar colour picker"/><span>{color.slice(0,7).toUpperCase()}</span></div><div className="swatches" aria-label="Colour palette swatches">{fallbackColors.map(c=><button type="button" key={c} style={{background:c}} onClick={()=>setColor(c)} title={c} aria-label={"Use colour "+c}/>)}</div><h3><Layers/> Texture info</h3><div className="info-card"><span>Asset ID</span><b>{active.id}</b><span>Category</span><b>{active.category}</b><span>Texture file</span><b>{active.path||'No single image — browse the full texture library'}</b><span>Minecraft type</span><b>{edition==='java'?'Java':'Bedrock'}</b><span>Minecraft version</span><b>{minecraftVersion}</b></div><h3>Pack settings</h3><label>Creator<input value={author} onChange={e=>setAuthor(e.target.value)}/></label><label>Description<textarea value={description} onChange={e=>setDescription(e.target.value)}/></label><label>Minecraft Type<select value={edition} onChange={e=>switchEdition(e.target.value)} disabled={!catalogReady||versionLoading||versionsLoading}><option value="bedrock">Bedrock</option><option value="java">Java</option></select></label><label>Search / exact version ID<div className="version-search-row"><input type="search" aria-label="Search or enter a Minecraft version ID" placeholder="e.g. 1.20.1 or 26.4-snapshot-2" value={versionSearch} onChange={e=>setVersionSearch(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();loadExactVersionFromSearch()}}} disabled={versionsLoading||!catalogReady}/><button type="button" onClick={loadExactVersionFromSearch} disabled={versionsLoading||versionLoading||!catalogReady||!versionSearch.trim()}>Load ID</button></div><small className="version-help">Search the full archive list, or type an exact ID and load it when its upstream archive exists.</small></label><label>Minecraft Version<select value={minecraftVersion} onChange={e=>switchMinecraftVersion(e.target.value)} disabled={versionLoading||versionsLoading||!catalogReady}>{!filteredVersionOptions.some(option=>option.id===minecraftVersion)&&<option value={minecraftVersion}>{minecraftVersion} · Current selection</option>}{filteredVersionOptions.map(option=><option key={option.id} value={option.id}>{option.label}</option>)}</select><small className="version-help">{versionsLoading?'Loading available Minecraft releases…':versionLoading?'Downloading matching vanilla textures…':edition==='java'?javaVersionOptions.length.toLocaleString()+' Java archive versions with individual PNG textures (from 1.6.1 onward).':bedrockVersionOptions.length.toLocaleString()+' Bedrock stable and preview sample-pack versions in the archive (1.16.x content line and newer).'}</small>{filteredVersionOptions.length===0&&!versionsLoading&&<small className="version-help">No listed versions match this search. Use Load ID to try an exact archive branch or tag.</small>}{versionError&&<small className="version-error">{versionError}</small>}{versionListError&&<small className="version-help">{versionListError}</small>}</label>
 {active.texturePaths?.length>1&&<label>Texture face / variant<select value={active.path||active.texturePaths[0]} onChange={e=>chooseTextureFace(e.target.value)}>{active.texturePaths.map(p=><option key={p} value={p}>{p.split('/').pop()}</option>)}</select></label>}<div className="preview"><div className="preview-check"><canvas width="128" height="128" ref={el=>{if(el){const x=el.getContext('2d');x.clearRect(0,0,128,128);x.imageSmoothingEnabled=false;const scale=Math.min(128/width,128/height),drawWidth=width*scale,drawHeight=height*scale,offsetX=(128-drawWidth)/2,offsetY=(128-drawHeight)/2;pixels.forEach((v,i)=>{x.fillStyle=v;x.fillRect(offsetX+(i%width)*scale,offsetY+Math.floor(i/width)*scale,scale,scale)})}}}/></div><span>Live texture preview</span></div></aside></main></>}
 {page==='projects'&&<section className="page"><h1>My projects</h1><p>Saved texture work stored in this browser.</p>{projects.length?projects.map(p=><article className="project" key={p.id}><b>{p.name}</b><span>{Object.keys(p.edits||{}).length} edited texture(s) · {p.edition==='java'?'Java':'Bedrock'} {p.minecraftVersion||(p.edition==='java'?DEFAULT_JAVA_VERSION:DEFAULT_BEDROCK_VERSION)}</span><button onClick={()=>loadProject(p)} disabled={versionsLoading||versionLoading}>Open</button><button onClick={()=>setProjects(a=>a.filter(x=>x.id!==p.id))}><Trash2/></button></article>):<p>No saved projects yet. Choose a block or item and press Save in the editor.</p>}</section>}
 {page==='pixel'&&<section className="page"><h1>Pixel art studio</h1><p>Use the texture editor's 15 tools to draw and export pixel art at 8×8 to 128×128.</p><button className="primary" onClick={()=>setPage('editor')}>Open canvas</button></section>}
 {notice&&<button className="toast" onClick={()=>setNotice('')}>{notice} ×</button>}<footer>VOXEL STUDIO · Version-specific Java and Bedrock texture archives · Independent project, not affiliated with Mojang or Microsoft</footer></div>
}
createRoot(document.getElementById('root')).render(<App/>);
