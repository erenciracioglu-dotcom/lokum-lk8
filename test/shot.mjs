import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const args = process.argv.slice(2); const out = args[0] || 'shot.png'; const w = +(args[1] || 1440), h = +(args[2] || 800);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: w, height: h } });
const errs = []; p.on('pageerror', e => errs.push('PAGEERROR ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n'))); p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
await p.goto('file:///home/claude/lokum/LOKUM.html'); await p.waitForTimeout(700);
const script = args[3]; if (script) { const fn = (await import(script)).default; await fn(p); }
await p.screenshot({ path: out }); console.log(errs.length ? errs.join('\n') : 'hata yok'); await b.close();
