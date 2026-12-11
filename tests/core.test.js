const {test}=require('node:test');
const assert=require('node:assert/strict');
const C=require('../core.js');
test('fixed positioning is opt-in and old records remain supported',()=>{
  const base={selector:'#a',fingerprint:{tag:'div'}};
  assert.equal(C.sanitizeRules([base])[0].fixed,false);
  const [r]=C.sanitizeRules([{...base,fixed:true,fixedX:125,fixedY:Infinity,fixedWidth:400,fixedHeight:250}]);
  assert.equal(r.fixed,true);assert.equal(r.fixedX,125);assert.equal(r.fixedY,10000);assert.equal(r.fixedWidth,400);
  assert.equal(C.sanitizeRules([{...base,fixed:'false'}])[0].fixed,false);
});
test('page scopes exclude secrets, distinguish routes and viewport buckets',()=>{
  assert.equal(C.pageKey('https://a.test/shop?token=secret',1400),'ple:v1:https://a.test/shop:large');
  assert.notEqual(C.pageKey('https://a.test/#/one',1400),C.pageKey('https://a.test/#/two',1400));
  assert.equal(C.pageKey('https://a.test/#/one?token=secret',1400),'ple:v1:https://a.test/#/one:large');
  assert.notEqual(C.pageKey('https://a.test/shop',600),C.pageKey('https://a.test/shop',1400));
});
test('snap edges and center, respect disabled snapping',()=>{
  assert.equal(C.snapOffset(100,200,-87,1000,true),-92);
  assert.equal(C.snapOffset(100,200,302,1000,true),300);
  assert.equal(C.snapOffset(100,200,33,1000,true),33);
  assert.equal(C.snapOffset(100,200,-87,1000,false),-87);
});
test('saved data is validated and bounded',()=>{
  assert.deepEqual(C.sanitizeRules(null),[]);
  const [r]=C.sanitizeRules([{selector:'#a',fingerprint:{tag:'div'},dx:1e9,dy:'bad',width:-3,order:2.5},{}]);
  assert.equal(r.dx,10000);assert.equal(r.dy,0);assert.equal(r.width,40);assert.equal(r.order,null);
});
test('identity mismatch is rejected instead of relocating a different node',()=>{
  const el={tagName:'SECTION',id:'card',getAttribute:k=>k==='role'?'region':null,classList:{contains:c=>c==='panel'}};
  const fp={tag:'section',id:'card',role:'region',label:'',classes:['panel']};
  assert.equal(C.matchesFingerprint(el,fp),true);
  assert.equal(C.matchesFingerprint(el,{...fp,id:'other'}),false);
  assert.equal(C.matchesFingerprint(el,{...fp,classes:['missing']}),false);
});
