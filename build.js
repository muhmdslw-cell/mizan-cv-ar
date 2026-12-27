const fs=require('node:fs');
const path=require('node:path');
const base=__dirname;
const template=fs.readFileSync(path.join(base,'src/interface.html'),'utf8');
const core=fs.readFileSync(path.join(base,'src/analyzer.js'),'utf8');
const ui=fs.readFileSync(path.join(base,'src/interface.js'),'utf8');
fs.writeFileSync(path.join(base,'index.html'),template.replace('/*__CORE__*/',()=>core).replace('/*__UI__*/',()=>ui));
console.log('Built index.html (standalone)');
