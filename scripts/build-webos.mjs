import {cpSync, readFileSync, writeFileSync, rmSync, accessSync} from 'node:fs';
import {execFileSync} from 'node:child_process';

const target = 'output/webos/app';
rmSync(target, {recursive:true, force:true});
cpSync('webos',target,{recursive:true});
cpSync('docs/tv',target,{recursive:true});
const catalog = JSON.parse(readFileSync('docs/catalog.json','utf8'));
for (const ep of catalog.episodes.filter(e => e.playable)) {
  if (!Number.isSafeInteger(ep.episode)) throw Error('Invalid episode number');
  const dir = 'episodes/tap-' + String(ep.episode).padStart(2,'0');
  for (const name of ['thumbnail.jpg','intro.mp4','branch_a.mp4','branch_b.mp4']) {
    cpSync('docs/' + dir + '/' + name, target + '/' + dir + '/' + name);
  }
}
writeFileSync(target + '/tv.js', 'window.bundled = ' + JSON.stringify(catalog) + ';\n' +
  readFileSync('docs/tv/tv.js','utf8'));
const args = ['--no-minify', '-o', 'output/webos', target];
if (process.env.ARES_PACKAGE) execFileSync(process.env.ARES_PACKAGE,args,{stdio:'inherit'});
else execFileSync('npx',['--yes','--package=@webos-tools/cli@3.2.6','ares-package',...args],{stdio:'inherit'});
const {id,version} = JSON.parse(readFileSync(target+'/appinfo.json','utf8'));
accessSync('output/webos/' + id + '_' + version + '_all.ipk');
