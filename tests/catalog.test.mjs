import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {validateCatalog,filterTools,safeUrl} from '../assets/catalog.js';
const data=JSON.parse(await readFile(new URL('../tools.json',import.meta.url),'utf8'));
test('production catalog is valid and sorted', () => {
  const tools = validateCatalog(data);
  assert.deepEqual(tools.map(tool => tool.id), [
    'mfc710-rs-monitor',
    'mfc2000-hmi-graphs-viewer',
    'mfc1000-rs-monitor',
    'electric-drive-lab',
    'mfc710-plc-editor',
  ]);
  assert.equal(tools[0].status, 'ready');
});
test('search covers name and Ukrainian description, ignores case and edge whitespace',()=>{assert.equal(filterTools(data.tools,'  mFc710 ').length,2);assert.equal(filterTools(data.tools,'CSV-АРХІВІВ').length,1);assert.equal(filterTools(data.tools,'xyz').length,0);});
test('filters combine category, status and search',()=>{assert.equal(filterTools(data.tools,'','HMI та діагностика','available').length,1);assert.equal(filterTools(data.tools,'MFC710','HMI та діагностика').length,0);assert.equal(filterTools([{...data.tools[0],status:'beta'}],'','','available').length,1);});
test('rejects duplicate ids, missing descriptions, invalid status and icon',()=>{for(const patch of [{description:''},{status:'toString'},{icon:'constructor'},{order:'10'},{launchLabel:22},{launchLabel:''},{id:'bad id'},{id:undefined}])assert.throws(()=>validateCatalog({schemaVersion:1,tools:[{...data.tools[0],...patch}]}));assert.throws(()=>validateCatalog({schemaVersion:1,tools:[data.tools[0],data.tools[0]]}));});
test('rejects unsafe or misleading launch URLs',()=>{for(const url of ['javascript:alert(1)','data:text/html,x','http://x.test','/local','//x.test','httpsx://x.test',''])assert.equal(safeUrl(url),false);assert.equal(safeUrl('https://example.org/app/'),true);assert.throws(()=>validateCatalog({schemaVersion:1,tools:[{...data.tools[0],status:'ready',url:null}]}));});
test('rejects corrupt schema, permits empty catalog',()=>{for(const value of [null,[],{}, {schemaVersion:2,tools:[]}])assert.throws(()=>validateCatalog(value));assert.deepEqual(validateCatalog({schemaVersion:1,tools:[]}),[]);});
