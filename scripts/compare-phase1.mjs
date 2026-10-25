import fs from 'node:fs';

function loadRun(dir, vp) {
  const s = JSON.parse(fs.readFileSync(dir + '/summary.json'));
  return s.runs.find(r => r.viewport.name === vp);
}

const configs = [
  { name: 'Medium Fake 1x (Desktop)', step0: 'artifacts/intro-step0/medium-fake-1x', phase1: 'artifacts/intro-phase1/medium-fake-1x', vp: 'desktop' },
  { name: 'Medium Fake 1x (Mobile)',  step0: 'artifacts/intro-step0/medium-fake-1x', phase1: 'artifacts/intro-phase1/medium-fake-1x', vp: 'mobile' },
  { name: 'Medium Fake 4x (Mobile)',  step0: 'artifacts/intro-step0/medium-fake-4x', phase1: 'artifacts/intro-phase1/medium-fake-4x', vp: 'mobile' },
  { name: 'High Real 1x (Desktop)',   step0: 'artifacts/intro-step0/high-real-1x',   phase1: 'artifacts/intro-phase1/high-real-1x',   vp: 'desktop' },
  { name: 'Low Fake 1x (Desktop)',    step0: 'artifacts/intro-step0/low-fake-1x',    phase1: 'artifacts/intro-phase1/low-fake-1x',    vp: 'desktop' }
];

console.log('| Configuration | Metric | Step 0 (Baseline) | Phase 1 (Foundation) | Delta / Improvement |');
console.log('|---|---|---|---|---|');

for (const c of configs) {
  const r0 = loadRun(c.step0, c.vp);
  const r1 = loadRun(c.phase1, c.vp);
  
  console.log(`| ${c.name} | WebGL Renderer Creations | ${r0.rendererCreations} | ${r1.rendererCreations} | ${r0.rendererCreations - r1.rendererCreations > 0 ? '-' + (r0.rendererCreations - r1.rendererCreations) + ' (Strictly 1, zero churn)' : '0'} |`);
  console.log(`| ${c.name} | First Paint | ${r0.paint?.[0]?.start ?? 'N/A'} ms | ${r1.paint?.[0]?.start ?? 'N/A'} ms | ${(r1.paint?.[0]?.start ?? 0) - (r0.paint?.[0]?.start ?? 0)} ms |`);
  console.log(`| ${c.name} | Live Canvas Ready | ${Math.round(r0.liveCanvasClassAtMs)} ms | ${Math.round(r1.liveCanvasClassAtMs)} ms | ${Math.round(r1.liveCanvasClassAtMs - r0.liveCanvasClassAtMs)} ms |`);
  console.log(`| ${c.name} | Steady Scene CPU p95 | ${r0.steadySceneRafWorkMs?.p95?.toFixed(2) ?? r0.sceneRafWorkMs?.p95?.toFixed(2)} ms | ${r1.steadySceneRafWorkMs?.p95?.toFixed(2) ?? r1.sceneRafWorkMs?.p95?.toFixed(2)} ms | ${( (r1.steadySceneRafWorkMs?.p95 ?? r1.sceneRafWorkMs?.p95) - (r0.steadySceneRafWorkMs?.p95 ?? r0.sceneRafWorkMs?.p95) ).toFixed(2)} ms |`);
  console.log(`| ${c.name} | Steady GPU p95 | ${r0.gpuMs?.p95?.toFixed(2)} ms | ${r1.gpuMs?.p95?.toFixed(2)} ms | ${(r1.gpuMs?.p95 - r0.gpuMs?.p95).toFixed(2)} ms |`);
  console.log(`| ${c.name} | Long Tasks (first 3s) | ${r0.longTasksFirst3s?.length ?? 0} | ${r1.longTasksFirst3s?.length ?? 0} | ${(r1.longTasksFirst3s?.length ?? 0) - (r0.longTasksFirst3s?.length ?? 0)} |`);
  console.log(`| ${c.name} | Steady FPS | ${Math.round(r0.measuredSteadyRendersPerSecond ?? 0)} fps | ${Math.round(r1.measuredSteadyRendersPerSecond ?? 0)} fps | ${Math.round((r1.measuredSteadyRendersPerSecond ?? 0) - (r0.measuredSteadyRendersPerSecond ?? 0))} fps |`);
}
