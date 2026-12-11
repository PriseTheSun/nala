import { afterEach, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
const dirs=[];
const script=fs.readFileSync(new URL('./release.mjs',import.meta.url),'utf8');
function fixture(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nala-release-'));dirs.push(dir);
 fs.mkdirSync(path.join(dir,'scripts'));fs.mkdirSync(path.join(dir,'src/data'),{recursive:true});
 fs.writeFileSync(path.join(dir,'scripts/release.mjs'),script);
 fs.writeFileSync(path.join(dir,'package.json'),JSON.stringify({version:'1.2.3'}));
 fs.writeFileSync(path.join(dir,'package-lock.json'),JSON.stringify({version:'1.2.3',packages:{'':{version:'1.2.3'}}}));
 fs.writeFileSync(path.join(dir,'src/data/releases.json'),JSON.stringify([{version:'1.2.3',date:'2026-12-10',changes:['Inicial']}]))
 const git=(...args)=>execFileSync('git',args,{cwd:dir,stdio:'pipe'});
 git('init');git('config','user.email','fixture@nala.invalid');git('config','user.name','Fixture');git('add','.');git('commit','-m','Fixture');
 return {dir,git,run:(...args)=>spawnSync(process.execPath,['scripts/release.mjs',...args],{cwd:dir,encoding:'utf8'})};
}
afterEach(()=>{for(const dir of dirs.splice(0))fs.rmSync(dir,{recursive:true,force:true});});
describe('Versão e changelog por commit',()=>{
 it('prepara uma versão minor e valida exatamente os arquivos staged',()=>{
  const {dir,git,run}=fixture();expect(run('prepare','minor','Nova área compartilhada').status).toBe(0);
  expect(JSON.parse(fs.readFileSync(path.join(dir,'package.json'))).version).toBe('1.3.0');
  git('add','.');expect(run('check','--staged').status).toBe(0);
  fs.writeFileSync(path.join(dir,'CHANGELOG.md'),'mudança não staged');expect(run('check','--staged').status).toBe(0);
 });
 it('bloqueia commit sem incremento e arquivos incoerentes',()=>{
  const {dir,git,run}=fixture();expect(run('check','--staged').status).toBe(1);
  run('prepare','patch','Ajuste');fs.writeFileSync(path.join(dir,'CHANGELOG.md'),'divergente');git('add','.');
  expect(run('check','--staged').status).toBe(1);
 });
 it('exige descrição de mudança e não altera a versão em erro',()=>{
  const {dir,run}=fixture();expect(run('prepare','patch').status).toBe(1);
  expect(JSON.parse(fs.readFileSync(path.join(dir,'package.json'))).version).toBe('1.2.3');
 });
});
