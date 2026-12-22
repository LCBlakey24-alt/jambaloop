// An explicit, loopback-only preview; never registered with the public server.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {createPractice} from './practice.mjs';

const here=new URL('./',import.meta.url);
const files=new Map([
  ['/',[new URL('practice.html',here),'text/html; charset=utf-8']],
  ['/practice-ui.mjs',[new URL('practice-ui.mjs',here),'text/javascript; charset=utf-8']],
  ['/public/strike-meters.js',[new URL('../../public/strike-meters.js',here),'text/javascript; charset=utf-8']],
  ['/public/strike-sim.js',[new URL('../../public/strike-sim.js',here),'text/javascript; charset=utf-8']],
]);
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
  'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"};
const json=(res,status,body)=>{res.writeHead(status,{...headers,'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(body));};
async function readBody(req) {
  let body='';
  for await(const chunk of req) {body+=chunk;if(Buffer.byteLength(body)>2048)throw new Error('Body too large');}
  return JSON.parse(body);
}
export function makePreview({practice=createPractice()}={}) {
  return createServer(async(req,res)=>{
    try {
      // Host validation and mandatory matching Origin protect the local session
      // from cross-origin web pages and DNS rebinding. No machine-wide listener.
      const port=res.socket.localPort, host=req.headers.host;
      if(host!==`127.0.0.1:${port}`)return json(res,403,{error:'Loopback access only'});
      const path=new URL(req.url,`http://${host}`).pathname;
      if(req.method==='GET'&&path==='/api/state')return json(res,200,practice.snapshot());
      if(req.method==='GET'&&files.has(path)){
        const [url,type]=files.get(path);
        res.writeHead(200,{...headers,'Content-Type':type});return res.end(await readFile(url));
      }
      if(req.method!=='POST'||!['/api/bowl','/api/reset'].includes(path))return json(res,404,{error:'Not found'});
      if(req.headers.origin!==`http://${host}`||req.headers['content-type']!=='application/json')
        return json(res,403,{error:'Same-origin JSON only'});
      let body;
      try {body=await readBody(req);} catch {return json(res,400,{error:'Invalid JSON'});}
      const reply=path==='/api/bowl'?await practice.bowl(body):practice.reset(body);
      return json(res,reply.status,reply.error?{error:reply.error}:reply.state);
    }catch {if(!res.headersSent)json(res,500,{error:'Preview server error'});else res.end();}
  });
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const port=Number(process.env.PORT||4179);
  if(!Number.isInteger(port)||port<1||port>65535)throw new Error('Invalid PORT');
  makePreview().listen(port,'127.0.0.1',()=>console.log(`Pinfall physics practice: http://127.0.0.1:${port}/ (local only)`));
}
