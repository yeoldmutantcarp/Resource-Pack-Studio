import React,{useEffect,useMemo,useRef,useState}from'react';
import{createRoot}from'react-dom/client';
import JSZip from'jszip';
import{Brush,Pencil,Eraser,PaintBucket,Pipette,Minus,Square,Circle, SprayCan,Sun,Moon,Replace,WandSparkles,FlipHorizontal,FlipVertical,Undo2,Redo2,Download,Upload,Save,Trash2,Grid3X3,Search,FolderOpen,Layers,Palette}from'lucide-react';
import './style.css';

const JAVA_RAW_BASE='https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/26.3/';
const BEDROCK_RAW_BASE='https://raw.githubusercontent.com/Mojang/bedrock-samples/main/';
const ASSET_CATEGORIES=['Blocks','Items','Block textures','Item textures','Entity textures','GUI','Particles','Environment','Other textures','All textures'];
const fallbackColors=['#20252b','#555e66','#8b949b','#c3cbd0','#f4eee0','#9b4033','#d36b49','#efa35e','#e6cf79','#99b56a','#50764a','#4d9c88','#579dc7','#3f5f9e','#7557a6','#b17db8','#e3a7a6','#55372b','#936a4b','#d5b18b'];
const keyFor=a=>(a.edition||'')+':'+a.category+':'+a.id+':'+(a.path||a.texturePaths?.[0]||'');
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const fallbackPixels=(name,n)=>Array.from({length:n*n},(_,i)=>{const h=(i*9301+name.length*49297)%233280;return fallbackColors[h%fallbackColors.length]});
const rgbaHex=(r,g,b,a=255)=>'#'+[r,g,b,a].map(v=>Math.max(0,Math.min(255,v)).toString(16).padStart(2,'0')).join('');
const toRGBA=value=>{if(value==='#ffffff00')return[255,255,255,0];const s=value.replace('#','');return s.length===8?[parseInt(s.slice(0,2),16),parseInt(s.slice(2,4),16),parseInt(s.slice(4,6),16),parseInt(s.slice(6,8),16)]:[parseInt(s.slice(0,2),16),parseInt(s.slice(2,4),16),parseInt(s.slice(4,6),16),255]};
function getAssetPath(a){return a?.path||a?.texturePaths?.[0]||''}
function textureImageUrl(a,edition){const path=getAssetPath(a);if(!path)return '';return (edition||a?.edition)==='java'?JAVA_RAW_BASE+path:BEDROCK_RAW_BASE+path}
function findEditForAsset(edits,a){const path=getAssetPath(a);const ed=a?.edition||'';if(!path)return null;return Object.values(edits||{}).find(entry=>entry?.asset&&(entry.asset.edition||'')===ed&&getAssetPath(entry.asset)===path)||null}
function pixelsToDataUrl(pixels,n){const c=document.createElement('canvas');c.width=n;c.height=n;const x=c.getContext('2d');pixels.forEach((v,i)=>{x.fillStyle=v;x.fillRect(i%n,Math.floor(i/n),1,1)});return c.toDataURL('image/png')}
function resourcePath(a,edition){const path=getAssetPath(a);if(!path)return '';if(edition==='java')return path.startsWith('assets/')?path:(path.startsWith('textures/')?'assets/minecraft/'+path:path);return path.startsWith('resource_pack/')?path.slice('resource_pack/'.length):path}
function textureCategory(path){const parts=path.split('/'),i=parts.indexOf('textures'),folder=(parts[i+1]||'').toLowerCase();if(folder==='block'||folder==='blocks')return 'Block textures';if(folder==='item'||folder==='items')return 'Item textures';if(folder==='entity')return 'Entity textures';if(folder==='gui'||folder==='ui')return 'GUI';if(folder==='particle'||folder==='particles')return 'Particles';if(folder==='environment')return 'Environment';return 'Other textures'}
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
async function loadTexturePixels(url,n){let source;if(/\.tga(?:[?#].*)?$/i.test(url)){const response=await fetch(url,{mode:'cors'});if(!response.ok)throw new Error('Texture download failed');source=decodeTgaToCanvas(await response.arrayBuffer())}else{source=await new Promise((resolve,reject)=>{const img=new Image();img.crossOrigin='anonymous';img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('Texture image failed to load'));img.src=url})}const c=document.createElement('canvas');c.width=n;c.height=n;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=false;ctx.drawImage(source,0,0,n,n);const d=ctx.getImageData(0,0,n,n).data;return Array.from({length:n*n},(_,i)=>rgbaHex(d[i*4],d[i*4+1],d[i*4+2],d[i*4+3]))}
function encodeTgaBlob(pixels,n){const header=new Uint8Array(18),data=new Uint8Array(n*n*4);header[2]=2;header[12]=n&255;header[13]=(n>>8)&255;header[14]=n&255;header[15]=(n>>8)&255;header[16]=32;header[17]=40;pixels.forEach((v,i)=>{const[r,g,b,a]=toRGBA(v);const j=i*4;data[j]=b;data[j+1]=g;data[j+2]=r;data[j+3]=a});return new Blob([header,data],{type:'image/x-tga'})}
function buildEditionCatalog(data,edition){
 const textureEntries=data.textures.map(t=>{const file=t.path.split('/').pop();return{id:file.replace(/\.(png|tga|jpe?g)$/i,''),category:textureCategory(t.path),path:t.path,texturePaths:[t.path],texture:t.path,edition}});
 const grouped={};for(const c of ASSET_CATEGORIES)grouped[c]=[];
 grouped.Blocks=data.blocks.map(x=>({id:x.id,category:'Blocks',texturePaths:x.textures||[],path:(x.textures||[])[0]||'',texture:(x.textures||[]).join(', '),edition}));
 grouped.Items=data.items.map(x=>({id:x.id,category:'Items',texturePaths:x.textures||[],path:(x.textures||[])[0]||'',texture:(x.textures||[]).join(', '),edition}));
 for(const a of textureEntries)grouped[a.category].push(a);
 grouped['All textures']=textureEntries;
 return {...grouped,version:data.version,packFormat:data.packFormat||null,sampleVersion:data.sampleVersion||null,minEngineVersion:data.minEngineVersion||null,textureCount:textureEntries.length}
}
function paintAt(data,n,x,y,color,radius=0){const out=[...data];for(let yy=-radius;yy<=radius;yy++)for(let xx=-radius;xx<=radius;xx++){const px=x+xx,py=y+yy;if(px>=0&&py>=0&&px<n&&py<n&&xx*xx+yy*yy<=radius*radius+0.5)out[py*n+px]=color}return out}
function shade(hex,amount){const [r,g,b,a]=toRGBA(hex);return rgbaHex(r+amount,g+amount,b+amount,a)}
function linePoints(x0,y0,x1,y1){const pts=[];let dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1,err=dx+dy;while(true){pts.push([x0,y0]);if(x0===x1&&y0===y1)break;const e2=2*err;if(e2>=dy){err+=dy;x0+=sx}if(e2<=dx){err+=dx;y0+=sy}}return pts}
function drawShape(base,n,tool,from,to,color){let out=[...base];const{x:x0,y:y0}=from,{x:x1,y:y1}=to;const left=Math.min(x0,x1),right=Math.max(x0,x1),top=Math.min(y0,y1),bottom=Math.max(y0,y1);if(tool==='line'){for(const[x,y]of linePoints(x0,y0,x1,y1))out[y*n+x]=color;return out}if(tool==='rectangle'||tool==='filledRectangle'){for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++)if(tool==='filledRectangle'||x===left||x===right||y===top||y===bottom)out[y*n+x]=color;return out}if(tool==='ellipse'||tool==='filledEllipse'){const cx=(x0+x1)/2,cy=(y0+y1)/2,rx=Math.max(.5,(right-left+1)/2),ry=Math.max(.5,(bottom-top+1)/2);for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){const d=((x-cx)/rx)**2+((y-cy)/ry)**2;if(d<=1&&(tool==='filledEllipse'||d>=.58))out[y*n+x]=color}return out}return out}
function flood(data,n,start,color){const out=[...data],idx=start.y*n+start.x,target=out[idx];if(target===color)return out;const stack=[idx],seen=new Uint8Array(n*n);while(stack.length){const i=stack.pop();if(seen[i]||out[i]!==target)continue;seen[i]=1;out[i]=color;const x=i%n,y=Math.floor(i/n);if(x>0)stack.push(i-1);if(x<n-1)stack.push(i+1);if(y>0)stack.push(i-n);if(y<n-1)stack.push(i+n)}return out}
const toolsList=[
 ['pencil','Pencil',Pencil],['brush','Brush',Brush],['eraser','Eraser',Eraser],['fill','Fill bucket',PaintBucket],['picker','Eyedropper',Pipette],
 ['line','Line',Minus],['rectangle','Rectangle',Square],['filledRectangle','Filled rectangle',Square],['ellipse','Ellipse',Circle],['filledEllipse','Filled ellipse',Circle],
 ['spray','Spray',SprayCan],['brighten','Brighten',Sun],['darken','Darken',Moon],['replace','Replace colour',Replace],['noise','Pixel noise',WandSparkles]
];
function App(){
 const [catalog,setCatalog]=useState({java:null,bedrock:null});
 const [catalogReady,setCatalogReady]=useState(false),[catalogError,setCatalogError]=useState('');
 const [category,setCategory]=useState('Blocks'),[active,setActive]=useState({id:'grass_block',category:'Blocks',texture:'textures/blocks/grass_top',path:'resource_pack/textures/blocks/grass_top.png',texturePaths:['resource_pack/textures/blocks/grass_top.png'],edition:'bedrock'}),[query,setQuery]=useState('');
 const [size,setSize]=useState(16),[pixels,setPixels]=useState(fallbackPixels('grass_block',16)),[color,setColor]=useState('#6f9b43'),[tool,setTool]=useState('pencil'),[brushSize,setBrushSize]=useState(1),[grid,setGrid]=useState(true),[zoom,setZoom]=useState(24);
 const [history,setHistory]=useState([]),[future,setFuture]=useState([]),[projects,setProjects]=useState([]),[page,setPage]=useState('editor');
 const [packName,setPackName]=useState('My Resource Pack'),[description,setDescription]=useState('A custom Minecraft resource pack.'),[author,setAuthor]=useState('Creator'),[edition,setEdition]=useState('bedrock'),[notice,setNotice]=useState('');
 const [edits,setEdits]=useState({}),[activeLoaded,setActiveLoaded]=useState(false);
 const canvas=useRef(null),file=useRef(null),drawing=useRef(false),strokeStart=useRef(null),strokeBase=useRef(null),pixelsRef=useRef(pixels),editsRef=useRef({}),assetRef=useRef(active),sizeRef=useRef(size),loadToken=useRef(0),historyRef=useRef([]),futureRef=useRef([]),historyByAsset=useRef({}),futureByAsset=useRef({});
 const library=catalog[edition]||null;
 const currentCategoryAssets=library?.[category]||[];
 const filtered=useMemo(()=>currentCategoryAssets.filter(a=>a.id.toLowerCase().includes(query.toLowerCase())).sort((a,b)=>a.id.localeCompare(b.id)),[currentCategoryAssets,query]);
 const currentAssetCount=library?((library.Blocks.length||0).toLocaleString()+' blocks · '+(library.Items.length||0).toLocaleString()+' items · '+(library.textureCount||0).toLocaleString()+' textures'):'Loading edition catalog…';
 function setPixelsSafe(next){const value=typeof next==='function'?next(pixelsRef.current):next;pixelsRef.current=value;setPixels(value)}
 function commitHistory(next){historyRef.current=next;historyByAsset.current[keyFor(assetRef.current)]=next;setHistory(next)}
 function commitFuture(next){futureRef.current=next;futureByAsset.current[keyFor(assetRef.current)]=next;setFuture(next)}
 function switchActiveAsset(next){const oldKey=keyFor(assetRef.current);historyByAsset.current[oldKey]=historyRef.current;futureByAsset.current[oldKey]=futureRef.current;assetRef.current=next;const nextKey=keyFor(next);const nextHistory=historyByAsset.current[nextKey]||[];const nextFuture=futureByAsset.current[nextKey]||[];historyRef.current=nextHistory;futureRef.current=nextFuture;setHistory(nextHistory);setFuture(nextFuture);setActive(next)}
 function clearAllHistory(){historyByAsset.current={};futureByAsset.current={};historyRef.current=[];futureRef.current=[];setHistory([]);setFuture([])}
 function pushHistory(){commitHistory([...historyRef.current,{pixels:[...pixelsRef.current],size:sizeRef.current}]);commitFuture([])}
 function updateEdits(a,px=pixelsRef.current,n=sizeRef.current){const next={...editsRef.current,[keyFor(a)]:{pixels:[...px],size:n,asset:a}};editsRef.current=next;setEdits(next)}
 useEffect(()=>{try{setProjects(JSON.parse(localStorage.getItem('voxel-projects')||'[]'))}catch{setProjects([])}},[]);
 useEffect(()=>{try{localStorage.setItem('voxel-projects',JSON.stringify(projects))}catch{setNotice('Storage is full. Export your project ZIP to keep a backup.') }},[projects]);
 useEffect(()=>{let cancelled=false;Promise.all([
  fetch(import.meta.env.BASE_URL+'data/minecraft-java-26.3.json').then(r=>{if(!r.ok)throw new Error('Java catalog download failed');return r.json()}),
  fetch(import.meta.env.BASE_URL+'data/minecraft-bedrock-26.63.json').then(r=>{if(!r.ok)throw new Error('Bedrock catalog download failed');return r.json()})
 ]).then(([javaData,bedrockData])=>{if(cancelled)return;setCatalog({java:buildEditionCatalog(javaData,'java'),bedrock:buildEditionCatalog(bedrockData,'bedrock')});setCatalogReady(true);const initial=bedrockData.blocks.find(x=>x.id==='grass_block')||bedrockData.blocks[0];if(initial)setActive({...initial,category:'Blocks',edition:'bedrock',path:initial.textures?.[0]||''})}).catch(()=>{if(!cancelled){setCatalogError('The latest Minecraft catalog could not be loaded. Refresh the page and try again.');setCatalogReady(false)}});return()=>{cancelled=true}},[]);
 useEffect(()=>{sizeRef.current=size},[size]);
 useEffect(()=>{assetRef.current=active;setActiveLoaded(false);const token=++loadToken.current;const saved=findEditForAsset(editsRef.current,active);if(saved){setSize(saved.size);sizeRef.current=saved.size;setPixelsSafe(saved.pixels);setActiveLoaded(true);return}
 const primary=textureImageUrl(active,active.edition||edition);
 const useFallback=()=>{if(token!==loadToken.current)return;setPixelsSafe(fallbackPixels(active.id,sizeRef.current));setActiveLoaded(true)};
 if(!primary){useFallback();return()=>{loadToken.current++}}
 loadTexturePixels(primary,sizeRef.current).then(next=>{if(token!==loadToken.current)return;setPixelsSafe(next);setActiveLoaded(true)}).catch(useFallback);
 return()=>{loadToken.current++}
 },[active,edition]);
 useEffect(()=>{const c=canvas.current;if(!c)return;const ctx=c.getContext('2d');c.width=size*zoom;c.height=size*zoom;ctx.clearRect(0,0,c.width,c.height);ctx.imageSmoothingEnabled=false;pixels.forEach((v,i)=>{ctx.fillStyle=v;ctx.fillRect((i%size)*zoom,Math.floor(i/size)*zoom,zoom,zoom)});if(grid){ctx.strokeStyle='#10182077';ctx.lineWidth=1;for(let i=0;i<=size;i++){ctx.beginPath();ctx.moveTo(i*zoom+.5,0);ctx.lineTo(i*zoom+.5,c.height);ctx.stroke();ctx.beginPath();ctx.moveTo(0,i*zoom+.5);ctx.lineTo(c.width,i*zoom+.5);ctx.stroke()}}},[pixels,size,zoom,grid,page]);
 useEffect(()=>{const onKeyDown=e=>{if(!(e.ctrlKey||e.metaKey)||e.altKey)return;const target=e.target;if(target?.closest?.('input,textarea,select,[contenteditable="true"],[role="textbox"]'))return;const key=e.key.toLowerCase();if(key==='z'&&!e.shiftKey){e.preventDefault();undo()}else if(key==='y'||(key==='z'&&e.shiftKey)){e.preventDefault();redo()}};window.addEventListener('keydown',onKeyDown);return()=>window.removeEventListener('keydown',onKeyDown)},[history,future,active,size]);
 function point(e){const r=canvas.current.getBoundingClientRect();return{x:Math.max(0,Math.min(size-1,Math.floor((e.clientX-r.left)*size/r.width))),y:Math.max(0,Math.min(size-1,Math.floor((e.clientY-r.top)*size/r.height)))}}
 function chooseAsset(a){if(!a)return;const next={...a,edition,path:a.path||a.texturePaths?.[0]||''};if(keyFor(next)===keyFor(active))return;switchActiveAsset(next)}
 function chooseTextureFace(path){if(!path||path===active.path)return;switchActiveAsset({...active,path})}
 function switchEdition(nextEdition){if(nextEdition===edition)return;setEdition(nextEdition);setCategory('Blocks');const next=catalog[nextEdition]?.Blocks?.find(x=>x.id==='grass_block')||catalog[nextEdition]?.Blocks?.[0];if(next)switchActiveAsset({...next,edition:nextEdition,path:next.path||next.texturePaths?.[0]||''})}
 function undo(){const stack=historyRef.current;if(!stack.length)return;const previous=stack[stack.length-1];commitFuture([{pixels:[...pixelsRef.current],size:sizeRef.current},...futureRef.current]);commitHistory(stack.slice(0,-1));sizeRef.current=previous.size;setSize(previous.size);setPixelsSafe(previous.pixels);updateEdits(active,previous.pixels,previous.size)}
 function redo(){const stack=futureRef.current;if(!stack.length)return;const next=stack[0];commitHistory([...historyRef.current,{pixels:[...pixelsRef.current],size:sizeRef.current}]);commitFuture(stack.slice(1));sizeRef.current=next.size;setSize(next.size);setPixelsSafe(next.pixels);updateEdits(active,next.pixels,next.size)}
 function operateClick(x,y){const base=[...pixelsRef.current];if(tool==='fill'){const out=flood(base,size,{x,y},color);setPixelsSafe(out);updateEdits(active,out);return}
 if(tool==='replace'){const target=base[y*size+x];const out=base.map(v=>v===target?color:v);setPixelsSafe(out);updateEdits(active,out);return}
 }
 function drawAt(base,x,y,mode){if(mode==='pencil')return paintAt(base,size,x,y,color,0);if(mode==='brush')return paintAt(base,size,x,y,color,Math.max(1,brushSize)-1);if(mode==='eraser')return paintAt(base,size,x,y,'#ffffff00',Math.max(1,brushSize)-1);if(mode==='brighten'||mode==='darken'){const amount=mode==='brighten'?22:-22;const out=[...base],idx=y*size+x;out[idx]=shade(out[idx],amount);return out}if(mode==='spray'||mode==='noise'){const out=[...base],radius=mode==='spray'?Math.max(2,brushSize*2):Math.max(1,brushSize);const dots=mode==='spray'?Math.max(3,brushSize*4):Math.max(6,brushSize*8);for(let k=0;k<dots;k++){const dx=Math.floor((Math.random()*2-1)*radius),dy=Math.floor((Math.random()*2-1)*radius);const xx=x+dx,yy=y+dy;if(xx>=0&&yy>=0&&xx<size&&yy<size&&dx*dx+dy*dy<=radius*radius)out[yy*size+xx]=mode==='noise'?(Math.random()>.5?shade(color,Math.floor(Math.random()*50)):shade(color,-Math.floor(Math.random()*50))):color}return out}return base}
 function startDraw(e){if(!activeLoaded)return;const p=point(e);if(tool==='picker'){setColor(pixelsRef.current[p.y*size+p.x]);setTool('pencil');return}
 pushHistory();drawing.current=true;strokeStart.current=p;strokeBase.current=[...pixelsRef.current];canvas.current.setPointerCapture?.(e.pointerId);
 if(['fill','replace'].includes(tool)){operateClick(p.x,p.y);drawing.current=false;return}
 if(['line','rectangle','filledRectangle','ellipse','filledEllipse'].includes(tool)){setPixelsSafe(drawShape(strokeBase.current,size,tool,p,p,color));return}
 setPixelsSafe(drawAt(strokeBase.current,p.x,p.y,tool))
 }
 function moveDraw(e){if(!drawing.current)return;const p=point(e);if(['line','rectangle','filledRectangle','ellipse','filledEllipse'].includes(tool)){setPixelsSafe(drawShape(strokeBase.current,size,tool,strokeStart.current,p,color));return}setPixelsSafe(prev=>drawAt(prev,p.x,p.y,tool))}
 function endDraw(){if(!drawing.current)return;drawing.current=false;strokeStart.current=null;strokeBase.current=null;updateEdits(active)}
 function transform(mode){pushHistory();const out=Array(size*size).fill('#ffffff00');for(let y=0;y<size;y++)for(let x=0;x<size;x++){const sx=mode==='horizontal'?size-1-x:x,sy=mode==='vertical'?size-1-y:y;out[y*size+x]=pixelsRef.current[sy*size+sx]}setPixelsSafe(out);updateEdits(active,out)}
 function resizeCanvas(newSize){const old=size,src=pixelsRef.current,canvasEl=document.createElement('canvas');canvasEl.width=old;canvasEl.height=old;const ctx=canvasEl.getContext('2d');const img=ctx.createImageData(old,old);src.forEach((p,i)=>{const[r,g,b,a]=toRGBA(p);img.data.set([r,g,b,a],i*4)});ctx.putImageData(img,0,0);const tmp=document.createElement('canvas');tmp.width=newSize;tmp.height=newSize;const tx=tmp.getContext('2d');tx.imageSmoothingEnabled=false;tx.drawImage(canvasEl,0,0,newSize,newSize);const data=tx.getImageData(0,0,newSize,newSize).data;const next=Array.from({length:newSize*newSize},(_,i)=>rgbaHex(data[i*4],data[i*4+1],data[i*4+2],data[i*4+3]));pushHistory();sizeRef.current=newSize;setSize(newSize);setPixelsSafe(next);updateEdits(active,next,newSize)}
 function exportPng(){const c=document.createElement('canvas');c.width=size;c.height=size;const x=c.getContext('2d');pixelsRef.current.forEach((v,i)=>{x.fillStyle=v;x.fillRect(i%size,Math.floor(i/size),1,1)});c.toBlob(b=>{if(!b)return;const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=active.id+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(u),1200)})}
 async function exportPack(){const all={...editsRef.current};const zip=new JSZip(),paths={};let count=0;
 for(const entry of Object.values(all)){const a=entry.asset;if(!a||!entry.pixels)continue;const pth=resourcePath(a,edition);if(!pth||paths[pth])continue;let blob;const ext=pth.split('.').pop().toLowerCase();if(ext==='tga'){blob=encodeTgaBlob(entry.pixels,entry.size)}else{const c=document.createElement('canvas');c.width=entry.size;c.height=entry.size;const ctx=c.getContext('2d');entry.pixels.forEach((v,i)=>{ctx.fillStyle=v;ctx.fillRect(i%entry.size,Math.floor(i/entry.size),1,1)});blob=await new Promise(r=>c.toBlob(r,ext==='jpg'||ext==='jpeg'?'image/jpeg':'image/png'))}if(blob){zip.file(pth,blob);paths[pth]=a.id;count++}}
 if(edition==='bedrock'){const uuid=()=>crypto.randomUUID();zip.file('manifest.json',JSON.stringify({format_version:2,header:{name:packName,description,uuid:uuid(),version:[1,0,0],min_engine_version:[1,26,60]},modules:[{type:'resources',uuid:uuid(),version:[1,0,0]}],metadata:{authors:[author]}},null,2));zip.file('pack_icon.png',await new Promise(r=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle='#79a85a';x.fillRect(0,0,64,64);x.fillStyle='#142016';x.font='bold 38px sans-serif';x.fillText('V',15,48);c.toBlob(r)}))}
 else{zip.file('pack.mcmeta',JSON.stringify({pack:{pack_format:ResourcePackFormat(edition),description}},null,2))}
 const blob=await zip.generateAsync({type:'blob'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=slug(packName)+(edition==='bedrock'?'.mcpack':'.zip');a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);setNotice('Exported '+count+' edited texture file'+(count===1?'':'s')+'. Add more textures as you work to build out your pack.')}
 function ResourcePackFormat(){return 97}
 function save(){updateEdits(active);const project={id:Date.now(),name:packName,edition,description,author,edits:{...editsRef.current,[keyFor(active)]:{asset:active,pixels:[...pixelsRef.current],size}}};setProjects(p=>[project,...p.filter(x=>x.name!==packName)]);setNotice('Project saved in this browser')}
 function loadProject(p){clearAllHistory();editsRef.current=p.edits||{};setEdits(editsRef.current);setPackName(p.name);setEdition(p.edition);setDescription(p.description||'');setAuthor(p.author||'');const entry=Object.values(editsRef.current)[0];if(entry){sizeRef.current=entry.size;setSize(entry.size);assetRef.current=entry.asset;setActive(entry.asset);setPixelsSafe(entry.pixels)}setPage('editor')}
 function importFile(f){if(!f)return;const img=new Image();img.onload=()=>{const c=document.createElement('canvas');c.width=size;c.height=size;const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingEnabled=false;x.drawImage(img,0,0,size,size);const d=x.getImageData(0,0,size,size).data;const next=Array.from({length:size*size},(_,i)=>rgbaHex(d[i*4],d[i*4+1],d[i*4+2],d[i*4+3]));pushHistory();setPixelsSafe(next);updateEdits(active,next);URL.revokeObjectURL(img.src)};img.onerror=()=>setNotice('Could not import that image. Try PNG or WebP.');img.src=URL.createObjectURL(f)}
 function thumbnailUrl(a){const changed=findEditForAsset(edits,a);return changed?pixelsToDataUrl(changed.pixels,changed.size):textureImageUrl(a,edition)}
 const toolsRow=(list)=>list.map(([id,label,Icon])=><button key={id} title={label} aria-label={label} className={'tool-button '+(tool===id?'selected':'')} onClick={()=>setTool(id)}><Icon/><span>{label}</span></button>);
 return <div className="app"><header><div className="brand">▦ VOXEL<span>STUDIO</span><small>MINECRAFT TEXTURE WORKSHOP</small></div><nav>{[['editor','Texture editor'],['projects','My projects'],['pixel','Pixel art']].map(([id,t])=><button key={id} className={page===id?'active':''} onClick={()=>setPage(id)}>{t}</button>)}</nav><button className="primary" onClick={exportPack}><Download size={15}/> Export pack</button></header>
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
 {page==='editor'&&<><div className="projectbar"><b>WORKSPACE /</b><input value={packName} onChange={e=>setPackName(e.target.value)}/><button onClick={undo} disabled={!history.length} title={"Undo "+history.length+" previous actions (Ctrl+Z)"}><Undo2/> Undo {history.length>0&&<small className="history-count">{history.length}</small>} <kbd>Ctrl Z</kbd></button><button onClick={redo} disabled={!future.length} title={"Redo "+future.length+" actions (Ctrl+Y or Ctrl+Shift+Z)"}><Redo2/> Redo {future.length>0&&<small className="history-count">{future.length}</small>} <kbd>Ctrl Y</kbd></button><button onClick={()=>file.current.click()}><Upload/> Import PNG</button><input ref={file} hidden type="file" accept="image/png,image/webp" onChange={e=>{importFile(e.target.files[0]);e.target.value=''}}/><button onClick={save}><Save/> Save</button></div>
 <main><aside className="assets"><div className="aside-title"><h3>Vanilla assets</h3><span>{edition==='java'?'JAVA 26.3':'BEDROCK 26.63'}</span></div><div className="searchbox"><Search/><input placeholder="Search blocks, items, and textures..." value={query} onChange={e=>setQuery(e.target.value)}/></div><div className="tabs">{ASSET_CATEGORIES.map(c=><button key={c} className={category===c?'active':''} onClick={()=>setCategory(c)}>{c}{library&&c==='Blocks'?' · '+library.Blocks.length:c==='Items'&&library?' · '+library.Items.length:c==='All textures'&&library?' · '+library.textureCount:''}</button>)}</div>{catalogError&&<p className="warning">{catalogError}</p>}{!catalogReady&&<p className="muted">Loading Java 26.3 and Bedrock 26.63 vanilla libraries…</p>}<div className="assetlist">{filtered.map(a=><button key={keyFor(a)} className={'asset-card '+(active.id===a.id&&active.category===category&&active.path===a.path?'chosen':'')} onClick={()=>chooseAsset(a)}><img loading="lazy" src={thumbnailUrl(a)||undefined} onError={async e=>{const img=e.currentTarget;if(/\.tga$/i.test(a.path||'')&&!img.dataset.tgaTried){img.dataset.tgaTried='1';try{img.src=await tgaToDataUrl(thumbnailUrl(a))}catch{img.style.opacity='.12'}}else img.style.opacity='.12'}}/><span>{a.id.replaceAll('_',' ')}</span></button>)}</div><div className="asset-foot">Showing {filtered.length.toLocaleString()} of {currentCategoryAssets.length.toLocaleString()} {category.toLowerCase()}</div></aside>
 <section className="workspace"><div className="workhead"><div><small>TEXTURE WORKSPACE · {active.category.toUpperCase()}</small><h1>{active.id.replaceAll('_',' ')} <em>{size} × {size} PNG</em></h1></div><div className="work-actions"><button onClick={()=>setGrid(!grid)} className={grid?'active':''}><Grid3X3/> Grid</button><button onClick={()=>setZoom(z=>Math.max(8,z-2))}>−</button><button onClick={()=>setZoom(z=>Math.min(48,z+2))}>＋</button></div></div><div className="canvasstage"><div className="canvas-wrap"><canvas ref={canvas} onPointerDown={startDraw} onPointerMove={moveDraw} onPointerUp={endDraw} onPointerCancel={endDraw}/></div></div><div className="tool-dock"><div className="tool-grid">{toolsRow(toolsList)}</div><div className="tool-options"><label>Brush size <input type="range" min="1" max="8" value={brushSize} onChange={e=>setBrushSize(+e.target.value)}/><b>{brushSize}px</b></label><label>Canvas<select value={size} onChange={e=>resizeCanvas(+e.target.value)}>{[8,16,32,64,128].map(n=><option key={n} value={n}>{n} × {n}</option>)}</select></label><button onClick={()=>transform('horizontal')} title="Flip the active texture horizontally"><FlipHorizontal/> Flip H</button><button onClick={()=>transform('vertical')} title="Flip the active texture vertically"><FlipVertical/> Flip V</button><button onClick={exportPng}><Download/> PNG</button></div></div></section>
 <aside className="right"><h3><Palette/> Colour palette</h3><div className="colour-pick"><input type="color" value={color.slice(0,7)} onChange={e=>setColor(e.target.value)}/><span>{color.slice(0,7).toUpperCase()}</span></div><div className="swatches">{fallbackColors.map(c=><button key={c} style={{background:c}} onClick={()=>setColor(c)} title={c}/>)}</div><h3><Layers/> Texture info</h3><div className="info-card"><span>Asset ID</span><b>{active.id}</b><span>Category</span><b>{active.category}</b><span>Texture file</span><b>{active.path||'No single image — browse the full texture library'}</b><span>Catalog version</span><b>{edition==='java'?'Java 26.3':'Bedrock 26.63'}</b></div><h3>Pack settings</h3><label>Creator<input value={author} onChange={e=>setAuthor(e.target.value)}/></label><label>Description<textarea value={description} onChange={e=>setDescription(e.target.value)}/></label><label>Edition & latest stable version<select value={edition} onChange={e=>switchEdition(e.target.value)}><option value="bedrock">Bedrock 26.63 (.mcpack)</option><option value="java">Java 26.3 (.zip)</option></select></label>
 {active.texturePaths?.length>1&&<label>Texture face / variant<select value={active.path||active.texturePaths[0]} onChange={e=>chooseTextureFace(e.target.value)}>{active.texturePaths.map(p=><option key={p} value={p}>{p.split('/').pop()}</option>)}</select></label>}<div className="preview"><div className="preview-check"><canvas width="128" height="128" ref={el=>{if(el){const x=el.getContext('2d');x.clearRect(0,0,128,128);x.imageSmoothingEnabled=false;pixels.forEach((v,i)=>{x.fillStyle=v;x.fillRect(i%size*128/size,Math.floor(i/size)*128/size,128/size,128/size)})}}}/></div><span>Live texture preview</span></div></aside></main></>}
 {page==='projects'&&<section className="page"><h1>My projects</h1><p>Saved texture work stored in this browser.</p>{projects.length?projects.map(p=><article className="project" key={p.id}><b>{p.name}</b><span>{Object.keys(p.edits||{}).length} edited texture(s) · {p.edition}</span><button onClick={()=>loadProject(p)}>Open</button><button onClick={()=>setProjects(a=>a.filter(x=>x.id!==p.id))}><Trash2/></button></article>):<p>No saved projects yet. Choose a block or item and press Save in the editor.</p>}</section>}
 {page==='pixel'&&<section className="page"><h1>Pixel art studio</h1><p>Use the texture editor's 15 tools to draw and export pixel art at 8×8 to 128×128.</p><button className="primary" onClick={()=>setPage('editor')}>Open canvas</button></section>}
 {notice&&<button className="toast" onClick={()=>setNotice('')}>{notice} ×</button>}<footer>VOXEL STUDIO · Java 26.3 assets · Bedrock 26.63 / 1.26.60.5 sample assets · Independent project, not affiliated with Mojang or Microsoft</footer></div>
}
createRoot(document.getElementById('root')).render(<App/>);
