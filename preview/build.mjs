import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
const read=p=>readFileSync(p,'utf8');
const logo='data:image/svg+xml;base64,'+readFileSync('public/assets/arkentech-solutions.svg').toString('base64');
const page=read('src/layout.html').replaceAll('assets/arkentech-solutions.svg',logo)
 .replace('<link rel="stylesheet" href="portal.css">',()=>'<style>'+read('public/portal.css')+'</style>')
 .replace('<script defer src="configuration.js"></script>','')
 .replace('<script defer src="campaigns.js"></script>','')
 .replace('<script defer src="portal.js"></script>','')
 .replace('</body>',()=>'<script>'+read('preview/sample.js')+'\n'+read('public/configuration.js')+'\n'+read('public/campaigns.js')+'\n'+read('public/portal.js')+'</script></body>');
mkdirSync('dist',{recursive:true});
writeFileSync('dist/index.html',page);
