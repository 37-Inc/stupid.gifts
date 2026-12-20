import assert from 'node:assert/strict';
import test from 'node:test';
import {buildRelatedCandidates} from '../scripts/catalog/related-candidates.ts';
import {nativeVectorDigest} from '../scripts/catalog/immutable-native-vector.ts';
import {semanticVectorIdentity,semanticVectorMetadata} from '../lib/catalog/semantic-profile.ts';
import {createRelatedReader,readRelatedCandidates,relatedKey} from '../workers/site/related-candidates.ts';
import {createRelatedGiftSelector} from '../static-site/lib/related-gifts.ts';

const gift=(i,title)=>({id:'gift'+i,publicId:'00000000-0000-4000-8000-'+String(i).padStart(12,'0'),title});
const makeVector=async (p,j=0)=>{
  const values=Array(1024).fill(0);
  values[j]=1;
  const binding={productId:p.id,publicId:p.publicId,publicFieldsSha256:'a'.repeat(64),
    inputSha256:'b'.repeat(64),originalNativeSha256:'c'.repeat(64),derivedNativeSha256:nativeVectorDigest(values)};
  return {id:await semanticVectorIdentity(binding),metadata:semanticVectorMetadata(binding),values};
};
test('precompute six stable neighbors without serializing vectors or copy, reject wrong identities and bytes',async()=>{
  const products=Array.from({length:9},(_,i)=>gift(i,'Private fixture'));
  const ids=new Map(products.map(p=>[p.publicId,p.id]));
  const vectors=await Promise.all(products.map((p,i)=>makeVector(p,Number(i===8))));
  const plan=await buildRelatedCandidates(vectors,ids);
  assert.deepEqual(plan,await buildRelatedCandidates([...vectors].reverse(),ids));
  assert.deepEqual(plan.neighbors[0].map(([i])=>i),[1,2,3,4,5,6]);
  assert.deepEqual(plan.neighbors[8],[]);
  assert.deepEqual(Object.keys(plan),['ids','neighbors']);
  await assert.rejects(buildRelatedCandidates(vectors,new Map()),/vector_invalid/);
  await assert.rejects(buildRelatedCandidates([...vectors,vectors[0]],ids),/duplicate/);
  vectors[0].values[0]=-1;
  await assert.rejects(buildRelatedCandidates(vectors,ids),/vector_invalid/);
});

test('unavailable neighbors roll over in order; self, duplicate titles and variant siblings never fill two slots',()=>{
  const [main,...peers]=['Bark','Growl','Woof','Howl','Yap','Whine','Whimper'].map((name,i)=>gift(i,name));
  const hints=new Map([[main.publicId,[main,...peers].map((p,i)=>[p.publicId,1-i/20])]]);
  const pick=(live,signals)=>createRelatedGiftSelector([main,...live],signals)(main,3,hints);
  for(let removed=0;removed<=3;removed++)assert.deepEqual(pick(peers.slice(removed)),peers.slice(removed,removed+3));
  const family={variantGroup:'puppies'};
  assert.deepEqual(pick(peers,{gift0:family,gift1:family}),peers.slice(1,4));
  assert.deepEqual(pick([peers[0],{...peers[1],title:'GROWL'},...peers.slice(2)]),[peers[0],peers[2],peers[3]]);
  assert.deepEqual(pick([peers[5],gift(10,'Loose bark')]),[gift(10,'Loose bark'),peers[5]]);
  assert.deepEqual(pick([]),[]);
});

test('missing, corrupt or unavailable similarity data still allows local related gifts',async()=>{
  const main=gift(1,'Quacking duck'),peer=gift(2,'Duck clock');
  for(const read of [async()=>undefined,async()=>new TextEncoder().encode('{"ids":[]}'),async()=>{throw Error('offline');}]){
    const candidates=await readRelatedCandidates(read);
    assert.equal(candidates,undefined);
    assert.deepEqual(createRelatedGiftSelector([main,peer])(main,3,candidates),[peer]);
  }
});

test('deduplicate the names on cards including the detail gift, then refill from current matches',()=>{
  const [main,copy,blue,red,socks,lamp]=[
    'Screaming Goat Button','Screaming Goat Button – Red','Screaming Goat Mug, Blue',
    'SCREAMING GOAT MUG™, Red','Screaming Goat Socks','Screaming Goat Lamp',
  ].map((title,i)=>gift(i,title));
  const select=createRelatedGiftSelector([main,copy,blue,red,socks,lamp]);
  assert.deepEqual(select(main),[blue,socks,lamp]);
  assert.deepEqual(select(main,3,new Map([[main.publicId,[[copy.publicId,1],[red.publicId,.95]]]])),[red,socks,lamp]);
  assert.deepEqual(select(main,0),[]);
});

test('staff changes veto saved neighbors in both directions, current copy still matches',()=>{
  const [main,changed,fresh,weak]=['Cat puzzle','Desk bell','Cat cup','Paperback'].map((title,i)=>gift(i,title));
  const hints=new Map([[main.publicId,[[changed.publicId,.9],[weak.publicId,.42]]]]);
  const select=edited=>createRelatedGiftSelector([main,changed,fresh,weak],{},new Set([edited.publicId]));
  assert.deepEqual(select(changed)(main,3,hints),[fresh]);
  assert.deepEqual(select(main)(main,3,hints),[fresh]);
  assert.deepEqual(select(fresh)(main,3,hints),[fresh,changed]);
});

test('one bounded read on concurrent detail misses, then back off and retry without loading a wrong-size body',async()=>{
  let now=0,calls=0,bodies=0;
  const read=createRelatedReader(()=>now);
  const bucket={async get(key){
    assert.equal(key,'catalog-v1/'+relatedKey);
    if(++calls===1)return new Promise(()=>{});
    return {size:32*1024*1024,async arrayBuffer(){bodies++;}};
  }};
  const kept=[],ctx={waitUntil:task=>kept.push(task)};
  const first=read(bucket,ctx);
  assert.equal(read(bucket,ctx),first);
  assert.deepEqual(kept,[first]);
  assert.equal(await first,undefined);
  assert.equal(await read(bucket),undefined);
  assert.equal(calls,1);
  now=60000;
  assert.equal(await read(bucket),undefined);
  assert.equal(calls,2);
  assert.equal(bodies,0);
});
