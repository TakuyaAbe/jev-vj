// Shared by the player and local dev server. No DOM or runtime imports.
export interface MixClip {source:string; beats:number}
export interface MixEntry {id:string; name:string; clips:MixClip[]}
export interface MixFile {version:1; mixes:MixEntry[]}

function exact(value:unknown,keys:string[]){
  return !!value&&typeof value==='object'&&Object.keys(value).length===keys.length&&
    keys.every(key=>Object.hasOwn(value,key));
}
export function parseMixFile(text:string):MixFile{
  if(new TextEncoder().encode(text).length>1024*1024)throw Error('mixes.json exceeds 1 MB.');
  let file:MixFile;
  try{file=JSON.parse(text)}catch{throw Error('Invalid JSON in mixes.json.')}
  if(!exact(file,['version','mixes'])||file.version!==1||!Array.isArray(file.mixes)||file.mixes.length>64)
    throw Error('Expected a version 1 file with up to 64 saved mixes.');
  const ids=new Set<string>();
  for(const entry of file.mixes){
    if(!exact(entry,['id','name','clips'])||typeof entry.id!=='string'||ids.has(entry.id)||
      !/^(?:preset-(?:[0-4]|1[0-2]|24)|user-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/.test(entry.id))
      throw Error('Invalid or duplicate mix ID.');
    ids.add(entry.id);
    if(typeof entry.name!=='string'||!entry.name.trim()||entry.name.length>80||/[\x00-\x1f]/.test(entry.name))
      throw Error('Enter a mix name of up to 80 characters.');
    if(!Array.isArray(entry.clips)||!entry.clips.length||entry.clips.length>256)
      throw Error('A mix needs 1 to 256 clips.');
    for(const clip of entry.clips){
      if(!exact(clip,['source','beats'])||typeof clip.source!=='string'||!/^(app|stage|reel):\d{1,2}:\d{1,3}$/.test(clip.source)||
        !Number.isInteger(clip.beats)||clip.beats<1||clip.beats>1024)
        throw Error('Each clip needs a source and 1 to 1024 whole beats.');
    }
  }
  return file;
}
