// Fresh, isolated measurements. No production database or environment file is used.
import { spawnSync } from 'node:child_process';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
const phase = process.argv.find(a => a.startsWith('--phase='))?.split('=')[1] || 'after';
if (!['before', 'after'].includes(phase)) throw new Error('Use --phase=before|after');
const base = 'artifacts/intro-r1a';
await mkdir(base, {recursive:true});
for (const glass of ['fake', 'real']) {
  const result=spawnSync(process.execPath,['scripts/capture-intro.mjs', '--headless', '--skip-progress', `--glass=${glass}`, `--quality=${glass==='real'?'high':'medium'}`, `--out=${base}/${phase}-${glass}`],{stdio:'inherit'});
  if(result.status!==0)process.exit(result.status || 1);
}
const load=async path=>JSON.parse(await readFile(path,'utf8'));
const old=await load('artifacts/intro-phase1b/medium-fake-1x/summary.json');
let before; try {before=await load(`${base}/before-fake/summary.json`)} catch {before=await load(`${base}/before/summary.json`)}
const after=await load(`${base}/${phase}-fake/summary.json`);
const num=n=>Number.isFinite(n)?n.toFixed(1):'unavailable';
const metrics=r=>[r.longTasksAfterFirstPaint.length, num(r.paint.find(p=>p.name==='first-paint')?.start),num(r.posterPaintAtMs),num(r.liveCanvasClassAtMs),num(r.steadySceneRafWorkMs.p95),num(r.gpuMs.p95)];
let report=`# R1a fresh performance report\n\nGenerated ${new Date().toISOString()}. Headless Chromium, local production build, browser DPR 1 (canvas adapts), unthrottled CPU; browser-reported adapter is saved in each summary.json. Mobile is viewport emulation, not physical-phone evidence. CPU wraps scene work; GPU uses disjoint timer queries. Poster paint uses Element Timing when available; old runs did not measure it separately.\n\n| Viewport / run | Post-paint long tasks | First paint (ms) | Poster paint (ms) | Live ready (ms) | Scene CPU p95 (ms) | GPU p95 (ms) |\n|---|---:|---:|---:|---:|---:|---:|\n`;
for(const v of ['desktop','tablet','mobile'])for(const [label,data]of [['saved Phase 1b',old],['saved before',before],[`fresh ${phase}`,after]]){
 const r=data.runs.find(r=>r.viewport.name===v);if(r)report+=`| ${v} / ${label} | ${metrics(r).join(' | ')} |\n`;
}
report+='\nNo passing claim is inferred from this table. Compare long-task counts and distributions, actual adapter, startup time and rendering cost. Historical runs and fresh runs have different session conditions. DOM insertion is not paint. A physical Radeon 660M and phone still require device-specific runs.\n';
const real=await load(`${base}/${phase}-real/summary.json`);
report+='\n## Real-glass captures\n\n| Viewport | Post-paint long tasks | First paint (ms) | Poster paint (ms) | Live ready (ms) | Scene CPU p95 (ms) | GPU p95 (ms) |\n|---|---:|---:|---:|---:|---:|---:|\n';
for(const r of real.runs)report+=`| ${r.viewport.name} | ${metrics(r).join(' | ')} |\n`;
report+='\n## Console and graphics diagnostics\n\n';
for (const [label,data] of [['fake',after],['real',real]]) for(const r of data.runs) {
 report+=`- ${label}, ${r.viewport.name}: ${r.consoleErrorCount} console warnings/errors; ${r.webglErrors?.length ?? 'unmeasured'} WebGL errors. ${r.errors.length ? r.errors.join(' ').replaceAll('\n',' ') : 'No console diagnostics.'}\n`;
}
await writeFile(`${base}/${phase}-performance.md`,report);
console.log(report);
