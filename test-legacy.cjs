// Run historical simulation tests in a disposable folder. No runtime switch in the deployed service.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawnSync}=require('node:child_process');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'arena-old-tests-'));
try{
 for(const f of ['lib','public','server.js','package.json','games.json','restore.cjs','import-postgres.cjs',...fs.readdirSync('.').filter(n=>/^test.*\.cjs$/.test(n))])fs.cpSync(f,path.join(tmp,f),{recursive:true});
 const p=path.join(tmp,'lib/free.js');
 fs.writeFileSync(p,fs.readFileSync(p,'utf8').replace('const enabled=true;','const enabled=false;'));
 const m=path.join(tmp,'lib/release.json'),v=JSON.parse(fs.readFileSync(m));
 v.files['lib/free.js']=require('node:crypto').createHash('sha256').update(fs.readFileSync(p)).digest('hex');
 fs.writeFileSync(m,JSON.stringify(v));
 const env={...process.env,NODE_PATH:path.resolve('node_modules'),DATABASE_URL:'',AP55_TEST_PG_URL:'',RENDER:'',YOUTUBE_API_KEY:'',ADSENSE_REFRESH_TOKEN:''};
 const r=spawnSync(process.execPath,[process.env.npm_execpath,'run','legacy'],{cwd:tmp,stdio:'inherit',env});
 process.exitCode=r.status??1
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
