/* 以 Firebase 實作 app 需要的 claude.use('db') 與 claude.use('assets') */
(function(){
const B='https://www.gstatic.com/firebasejs/10.14.1/',KEEP_DAYS=45;let P=null;
async function compress(file){
  const bmp=await createImageBitmap(file);let s=Math.min(1,1024/Math.max(bmp.width,bmp.height));
  const c=document.createElement('canvas');let d;
  for(let tries=0;tries<6;tries++){
    c.width=Math.max(1,Math.round(bmp.width*s));c.height=Math.max(1,Math.round(bmp.height*s));
    c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);
    for(let q=.6;q>=.3;q-=.1){d=c.toDataURL('image/jpeg',q);if(d.length<700000)return d}
    s*=.8;
  }
  throw new Error('照片太大');
}
const boot=()=>P||(P=(async()=>{
  const cfg=window.FIREBASE_CONFIG;if(!cfg||!cfg.apiKey||cfg.apiKey.startsWith('貼上'))return null;
  const [a,f,au]=await Promise.all([import(B+'firebase-app.js'),import(B+'firebase-firestore.js'),import(B+'firebase-auth.js')]);
  const app=a.initializeApp(cfg);
  const db=f.initializeFirestore(app,{localCache:f.persistentLocalCache({tabManager:f.persistentMultipleTabManager()})});
  const auth=au.getAuth(app);if(!auth.currentUser)await au.signInAnonymously(auth);
  setTimeout(async()=>{try{const cut=Date.now()-KEEP_DAYS*864e5;const s=await f.getDocs(f.query(f.collection(db,'photos'),f.where('at','<',cut),f.limit(50)));s.forEach(d=>f.deleteDoc(d.ref))}catch(e){}},15000);
  return{f,db};
})().catch(e=>{console.error('Firebase 初始化失敗',e);return null}));
window.claude={async use(n){
  const b=await boot();if(!b)return null;const{f,db}=b;
  if(n==='db')return{collection:c=>({
    doc:id=>({set:o=>f.setDoc(f.doc(db,c,id),o),delete:()=>f.deleteDoc(f.doc(db,c,id))}),
    onSnapshot:(ok,er)=>f.onSnapshot(f.collection(db,c),ok,er)})};
  if(n==='assets')return{
    async upload(file){const data=await compress(file),id='ph'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
      await f.setDoc(f.doc(db,'photos',id),{id,data,name:file.name,at:Date.now()});return{id}},
    async get(id){const d=await f.getDoc(f.doc(db,'photos',id));return d.exists()?d.data().data:null}};
  return null}};
})();
