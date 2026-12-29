import http from 'node:http';
import {networkInterfaces} from 'node:os';
import sirv from 'sirv';

const port = Number(process.env.PORT || 8080);
const serve = sirv('docs', {dev:true});
http.createServer((req,res) => {
  if (req.url === '/' || req.url === '/tv/') return res.writeHead(302, {Location:'/tv/index.html'}).end();
  if (!/^\/(tv\/(index\.html|tv\.(js|css))|catalog\.json|episodes\/tap-\d+\/(thumbnail\.jpg|intro\.mp4|branch_[ab]\.mp4))$/.test(req.url)) {
    res.writeHead(404).end();
    return;
  }
  serve(req,res);
}).listen(port,'0.0.0.0', () => {
  for (const net of Object.values(networkInterfaces()).flat()) {
    if (net.family === 'IPv4') console.log('http://' + net.address + ':' + port + '/');
  }
});
