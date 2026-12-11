// Шаблоны слайдов easyCRM: B «Плакат», A «Доска сделок», C «Журнал». Те же, что в Google Apps Script.
const esc = t => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const hl = (t, cls = 'hl') => esc(t).replace(/\*([^*]+)\*/g, `<span class="${cls}">$1</span>`);
const plain = t => String(t == null ? '' : t).replace(/\*/g, '');
const N = i => String(i + 1).padStart(2, '0');
const C = {};

/* ===== A. «Доска сделок» — интерфейс CRM ===== */
C.A = {
fonts: "@import url('https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700;800;900&family=JetBrains+Mono:wght@500;700&display=swap');",
css: `body{font-family:Inter,sans-serif}
.s{background:#E9ECF3;color:#11142B;position:relative;overflow:hidden;display:flex;flex-direction:column}
.dots{position:absolute;inset:0;background-image:radial-gradient(#C7CCDA 2px,transparent 2px);background-size:36px 36px;opacity:.7}
.in{position:relative;flex:1;display:flex;flex-direction:column}
.bar{display:flex;align-items:center;gap:16px;font-family:'JetBrains Mono','DejaVu Sans Mono',monospace;font-size:24px;color:#5B6178}
.bar .lg{display:flex;align-items:center;gap:12px;font-family:Inter;font-weight:800;font-size:30px;color:#11142B}
.bar .lg i{width:34px;height:34px;border-radius:10px;background:#3440E6;display:flex;align-items:center;justify-content:center;color:#fff;font-style:normal;font-size:20px}
.bar .sp{flex:1}
.card{background:#fff;border-radius:34px;box-shadow:0 2px 0 #D5DAE6,0 24px 60px rgba(17,20,43,.10);padding:52px}
.chip{display:inline-flex;align-items:center;gap:12px;font-family:'JetBrains Mono','DejaVu Sans Mono',monospace;font-size:24px;font-weight:700;padding:10px 20px;border-radius:12px;background:#EEF0FF;color:#3440E6}
.chip.g{background:#E3F8EC;color:#12895A}.chip.o{background:#FFF1E0;color:#C46A00}
.chip i{width:12px;height:12px;border-radius:50%;background:currentColor}
.t{font-weight:800;letter-spacing:-.03em;line-height:1.06}
.hl{background:#3440E6;color:#fff;padding:0 .14em;border-radius:.14em;box-decoration-break:clone;-webkit-box-decoration-break:clone}
.x{font-size:34px;line-height:1.45;color:#4A5068;font-weight:500}
.stages{display:flex;gap:10px;margin-top:40px}
.stages div{flex:1}
.stages b{display:block;height:12px;border-radius:6px;background:#E1E4EE}
.stages .on b{background:#3440E6}
.stages span{display:block;margin-top:14px;font-family:'JetBrains Mono','DejaVu Sans Mono',monospace;font-size:20px;color:#8A90A6}
.stages .on span{color:#3440E6;font-weight:700}
.task{display:flex;align-items:center;gap:26px;padding:30px 0;border-bottom:2px dashed #E4E7F0;font-size:34px;font-weight:600}
.task:last-child{border:none}
.task .cb{flex:none;width:52px;height:52px;border-radius:14px;border:3px solid #3440E6;display:flex;align-items:center;justify-content:center;color:#fff;font-size:30px;font-weight:900}
.task .cb.on{background:#3440E6}
.task .tm{margin-left:auto;font-family:'JetBrains Mono','DejaVu Sans Mono',monospace;font-size:22px;color:#8A90A6;flex:none}
.big{font-weight:900;letter-spacing:-.05em;line-height:.9;color:#3440E6}
.bars{display:flex;align-items:flex-end;gap:16px;height:170px}
.bars i{flex:1;background:#DDE0FF;border-radius:10px 10px 4px 4px}.bars i:last-child{background:#3440E6}
.toast{display:flex;gap:26px;align-items:flex-start}
.av{flex:none;width:88px;height:88px;border-radius:26px;background:#3440E6;color:#fff;font-weight:900;font-size:38px;display:flex;align-items:center;justify-content:center}
.btn{display:inline-block;color:#3440E6;font-weight:800;font-size:40px;letter-spacing:-.01em}
.foot{display:flex;justify-content:space-between;font-family:'JetBrains Mono','DejaVu Sans Mono',monospace;font-size:24px;color:#5B6178}
.bub{background:#fff;border-radius:40px 40px 40px 10px;padding:46px 52px;box-shadow:0 20px 50px rgba(17,20,43,.10);font-size:40px;line-height:1.4;font-weight:500}
.bub.me{background:#3440E6;color:#fff;border-radius:40px 40px 10px 40px;align-self:flex-end}
.inp{display:block;font-size:40px;font-weight:800;color:#3440E6}
.inp b{display:none}
`,
post(s, i, total) {
  const type = s.type; const tl = plain(s.title).length;
  const st = ['Заявка', 'Контакт', 'Решение', 'Сделка', 'Готово'];
  const stage = Math.min(Math.round(i / Math.max(total - 1, 1) * (st.length - 1)), st.length - 1);
  const stages = `<div class="stages">${st.map((x, k) => `<div class="${k <= stage ? 'on' : ''}"><b></b><span>${x}</span></div>`).join('')}</div>`;
  let body;
  if (type === 'cover') body = `<div style="flex:1"></div><div class="card"><div style="display:flex;gap:14px"><span class="chip"><i></i>${esc(s.tag || 'Новое')}</span><span class="chip o">#${N(i)}</span></div>
<div class="t" style="font-size:${tl > 50 ? 80 : 96}px;margin-top:38px">${hl(s.title)}</div>${s.text ? `<div class="x" style="margin-top:30px">${esc(s.text)}</div>` : ''}${stages}</div><div style="flex:1"></div>`;
  else if (type === 'list') body = `<div style="flex:.6"></div><div class="card"><div style="display:flex;justify-content:space-between;align-items:center"><span class="chip"><i></i>${esc(s.tag || 'Задачи')}</span><span class="chip g">${(s.items || []).length} задачи</span></div>
<div class="t" style="font-size:${tl > 45 ? 56 : 66}px;margin:34px 0 14px">${hl(s.title)}</div>${(s.items || []).slice(0, 4).map((t, k) => `<div class="task"><div class="cb ${k === 0 ? 'on' : ''}">${k === 0 ? '✓' : ''}</div><div>${esc(t)}</div></div>`).join('')}</div><div style="flex:1"></div>`;
  else if (type === 'stat') body = `<div style="flex:1"></div><div class="card"><span class="chip g"><i></i>${esc(s.tag || 'Отчёт')}</span><div style="display:flex;align-items:flex-end;gap:40px;margin-top:40px"><div class="big" style="font-size:${String(s.stat).length > 5 ? 170 : 230}px">${esc(s.stat)}</div><div class="bars" style="flex:1"><i style="height:30%"></i><i style="height:48%"></i><i style="height:40%"></i><i style="height:70%"></i><i style="height:100%"></i></div></div>
<div class="t" style="font-size:54px;margin-top:40px">${hl(s.title)}</div>${s.text ? `<div class="x" style="margin-top:24px">${esc(s.text)}</div>` : ''}</div><div style="flex:1"></div>`;
  else if (type === 'cta') body = `<div style="flex:1"></div><div class="card"><div class="toast"><div class="av">e</div><div><div style="font-weight:800;font-size:32px">easyCRM <span style="color:#8A90A6;font-weight:500">· сейчас</span></div><div class="t" style="font-size:${tl > 45 ? 64 : 76}px;margin-top:18px">${hl(s.title)}</div></div></div>
${s.text ? `<div class="x" style="margin-top:34px">${esc(s.text)}</div>` : ''}<div style="margin-top:46px"><span class="btn">${esc(s.button || 'Бесплатный аудит')} →</span></div></div><div style="flex:1"></div>`;
  else body = `<div style="flex:1"></div><div class="card"><span class="chip"><i></i>${esc(s.tag || 'Заметка')}</span><div class="t" style="font-size:${tl > 50 ? 64 : 76}px;margin-top:36px">${hl(s.title)}</div>${s.text ? `<div class="x" style="margin-top:30px">${esc(s.text)}</div>` : ''}${stages}</div><div style="flex:1"></div>`;
  return `<div class="s" style="width:1080px;height:1350px;padding:64px 72px"><div class="dots"></div><div class="in"><div class="bar"><div class="lg"><i>e</i>easyCRM</div><div class="sp"></div>сделка ${N(i)}/${N(total - 1)}</div>${body}<div class="foot"><span>@easycrm.kz</span><span>${i === 0 ? 'листайте →' : ''}</span></div></div></div>`;
},
story(s) {
  const tl = plain(s.title).length; const type = s.type || 'tip'; let mid;
  if (type === 'question') mid = `<div class="bub" style="font-size:${tl > 45 ? 60 : 70}px;font-weight:800;letter-spacing:-.02em;line-height:1.15">${hl(s.title)}</div>${s.text ? `<div class="bub me" style="margin-top:30px">${esc(s.text)}</div>` : ''}<div class="inp" style="margin-top:70px">${esc(s.button || 'Ответьте в директ')}<b>↑</b></div>`;
  else if (type === 'announce') mid = `<div class="card"><div class="toast"><div class="av">e</div><div><div style="font-weight:800;font-size:32px">easyCRM <span style="color:#8A90A6;font-weight:500">· новая публикация</span></div><div class="t" style="font-size:${tl > 45 ? 68 : 80}px;margin-top:18px">${hl(s.title)}</div></div></div>${s.text ? `<div class="x" style="margin-top:34px;font-size:40px">${esc(s.text)}</div>` : ''}<div style="margin-top:46px"><span class="btn">${esc(s.button || 'Смотрите пост')} →</span></div></div>`;
  else mid = `<div class="card"><span class="chip ${type === 'cta' ? 'g' : ''}"><i></i>${esc(s.tag || (type === 'cta' ? 'Бесплатно' : 'Совет'))}</span><div class="t" style="font-size:${tl > 45 ? 76 : 90}px;margin-top:36px">${hl(s.title)}</div>${s.text ? `<div class="x" style="margin-top:34px;font-size:40px">${esc(s.text)}</div>` : ''}${type === 'cta' ? `<div style="margin-top:46px"><span class="btn">${esc(s.button || 'Написать в WhatsApp')} →</span></div>` : ''}</div>`;
  return `<div class="s" style="width:1080px;height:1920px;padding:250px 80px 300px"><div class="dots"></div><div class="in"><div class="bar"><div class="lg"><i>e</i>easyCRM</div></div><div style="flex:1"></div>${mid}<div style="flex:1.2"></div><div class="foot"><span>@easycrm.kz</span></div></div></div>`;
}};

/* ===== B. «Плакат» — швейцарская типографика ===== */
C.B = {
fonts: "@import url('https://fonts.googleapis.com/css2?family=Inter:wght@500;700;900&family=JetBrains+Mono:wght@500;700&display=swap');",
css: `body{font-family:Inter,sans-serif}
.s{position:relative;overflow:hidden;display:flex;flex-direction:column}
.blue{background:#2433FF;color:#fff}.paper{background:#F1EFE8;color:#0D0D0D}.ink{background:#0D0D0D;color:#F1EFE8}
.m{font-family:'JetBrains Mono','DejaVu Sans Mono',monospace;font-size:24px;letter-spacing:.04em;text-transform:uppercase}
.rule{height:3px;background:currentColor}
.hd{display:flex;justify-content:space-between;padding:20px 0}
.t{font-weight:900;letter-spacing:-.045em;line-height:.92;text-transform:uppercase}
.hl{color:#D8FF3C}.paper .hl{color:#2433FF}
.x{font-size:34px;line-height:1.4;font-weight:500}
.huge{position:absolute;font-weight:900;letter-spacing:-.07em;line-height:.8}
.row{display:grid;grid-template-columns:110px 1fr;border-top:3px solid currentColor;padding:28px 0;font-size:36px;font-weight:700;line-height:1.25}
.row:last-child{border-bottom:3px solid currentColor}
.row span{font-family:'JetBrains Mono','DejaVu Sans Mono',monospace;font-size:28px;padding-top:6px}
.btn{display:inline-block;color:#D8FF3C;font-weight:900;text-transform:uppercase;font-size:42px;letter-spacing:-.01em}
.paper .btn{color:#2433FF}
.stk{display:inline-block;background:#D8FF3C;color:#0D0D0D;font-weight:900;font-size:28px;padding:10px 18px;transform:rotate(-3deg)}
`,
post(s, i, total) {
  const tl = plain(s.title).length; const type = s.type;
  const th = { cover: 'blue', text: 'paper', list: 'paper', stat: 'ink', cta: 'blue' }[type] || 'paper';
  const head = `<div class="hd m"><span>easyCRM</span><span>№ ${N(i)} — ${esc(s.tag || '')}</span><span>${N(i)}/${N(total - 1)}</span></div><div class="rule"></div>`;
  let body;
  if (type === 'cover') body = `<div class="huge" style="font-size:760px;right:-60px;bottom:40px;opacity:.12">${N(i)}</div><div style="flex:1"></div><div class="t" style="font-size:${tl > 50 ? 104 : 124}px;position:relative">${hl(s.title)}</div>${s.text ? `<div class="x" style="margin-top:40px;max-width:760px;position:relative">${esc(s.text)}</div>` : ''}<div style="height:70px"></div>`;
  else if (type === 'list') body = `<div class="t" style="font-size:${tl > 45 ? 70 : 84}px;margin:70px 0 60px">${hl(s.title)}</div>${(s.items || []).slice(0, 4).map((t, k) => `<div class="row"><span>0${k + 1}</span><div>${esc(t)}</div></div>`).join('')}<div style="flex:1"></div>`;
  else if (type === 'stat') body = `<div style="flex:1"></div><div class="t" style="font-size:${String(s.stat).length > 5 ? 250 : 330}px;color:#D8FF3C;letter-spacing:-.07em">${esc(s.stat)}</div><div class="rule" style="margin:40px 0"></div><div class="t" style="font-size:60px">${hl(s.title)}</div>${s.text ? `<div class="x" style="margin-top:28px;opacity:.75">${esc(s.text)}</div>` : ''}<div style="height:60px"></div>`;
  else if (type === 'cta') body = `<div style="flex:1"></div><div class="stk">${esc(s.tag || 'Бесплатно')}</div><div class="t" style="font-size:${tl > 45 ? 100 : 118}px;margin-top:40px">${hl(s.title)}</div>${s.text ? `<div class="x" style="margin-top:36px;max-width:820px">${esc(s.text)}</div>` : ''}<div style="margin:56px 0 70px"><span class="btn">${esc(s.button || 'Бесплатный аудит')} ↗</span></div>`;
  else body = `<div class="huge" style="font-size:520px;left:-30px;bottom:80px;opacity:.07">${N(i)}</div><div class="t" style="font-size:${tl > 50 ? 78 : 94}px;margin-top:80px;position:relative">${hl(s.title)}</div><div style="flex:1"></div>${s.text ? `<div class="x" style="font-size:38px;margin-left:300px;position:relative;border-top:3px solid currentColor;padding-top:30px">${esc(s.text)}</div>` : ''}<div style="height:70px"></div>`;
  return `<div class="s ${th}" style="width:1080px;height:1350px;padding:40px 70px 50px">${head}${body}<div class="rule"></div><div class="hd m" style="padding-bottom:0"><span>@easycrm.kz</span><span>${i === 0 ? 'листайте →' : 'crm · автоматизация'}</span></div></div>`;
},
story(s) {
  const tl = plain(s.title).length; const type = s.type || 'tip';
  const th = { question: 'blue', tip: 'paper', announce: 'ink', cta: 'blue' }[type] || 'paper';
  const fs = tl > 45 ? 100 : 120;
  let top = '', bottom = '';
  if (type === 'question') { top = '<div class="t" style="font-size:420px;line-height:.75;color:#D8FF3C">?</div>'; bottom = `<div style="margin-top:60px"><span class="btn">${esc(s.button || 'Ответьте в директ')} ↗</span></div>`; }
  else if (type === 'announce') { top = '<div class="stk">Сегодня в ленте</div>'; bottom = `<div style="margin-top:60px"><span class="btn">${esc(s.button || 'Смотрите пост')} →</span></div>`; }
  else if (type === 'cta') { top = `<div class="stk">${esc(s.tag || 'Бесплатно')}</div>`; bottom = `<div style="margin-top:60px"><span class="btn">${esc(s.button || 'Написать в WhatsApp')} ↗</span></div>`; }
  return `<div class="s ${th}" style="width:1080px;height:1920px;padding:240px 70px 300px"><div class="hd m"><span>easyCRM</span><span>${esc(s.tag || '')}</span></div><div class="rule"></div>
<div style="flex:1"></div>${top}<div class="t" style="font-size:${fs}px;margin-top:40px">${hl(s.title)}</div>${s.text ? `<div class="x" style="font-size:42px;margin-top:44px">${esc(s.text)}</div>` : ''}${bottom}<div style="flex:1"></div><div class="rule"></div><div class="hd m"><span>@easycrm.kz</span></div></div>`;
}};

/* ===== C. «Журнал» — редакционная вёрстка ===== */
C.C = {
fonts: "@import url('https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,600;0,700;1,600;1,700&family=Inter:wght@500;600;700&display=swap');",
css: `body{font-family:Inter,sans-serif}
.s{background:#F5F1E8;color:#16181F;position:relative;overflow:hidden;display:flex;flex-direction:column}
.s.dk{background:#1A2370;color:#F5F1E8}
.mast{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid currentColor;padding-bottom:22px}
.mast b{font-family:Lora,serif;font-size:46px;font-weight:700;letter-spacing:-.01em}
.mast span{font-size:22px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;opacity:.7}
.kick{font-size:24px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#2B3BD6}
.dk .kick{color:#AEB6FF}
.t{font-family:Lora,serif;font-weight:700;letter-spacing:-.02em;line-height:1.05}
.hl{font-style:italic;color:#2B3BD6}.dk .hl{color:#AEB6FF}
.x{font-size:34px;line-height:1.5;font-weight:500;opacity:.85}
.drop::first-letter{float:left;font-family:Lora,serif;font-size:150px;line-height:.82;padding:8px 18px 0 0;color:#2B3BD6;font-weight:700}
.li{display:flex;gap:30px;padding:28px 0;border-top:1px solid rgba(22,24,31,.25);font-size:36px;line-height:1.3;font-weight:600}
.li em{font-family:Lora,serif;font-style:italic;font-size:54px;color:#2B3BD6;line-height:.9;flex:none;width:60px}
.quote{font-family:Lora,serif;font-size:280px;line-height:.6;color:#2B3BD6;height:120px}
.btn{display:inline-block;font-family:Lora,serif;font-style:italic;font-size:46px;font-weight:700;color:#2B3BD6}
.dk .btn{color:#AEB6FF}
.ft{display:flex;justify-content:space-between;border-top:2px solid currentColor;padding-top:20px;font-size:22px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;opacity:.7}
`,
post(s, i, total) {
  const tl = plain(s.title).length; const type = s.type; const dk = type === 'cover' || type === 'stat';
  const mast = `<div class="mast"><b>easyCRM</b><span>Журнал о продажах · ${N(i)}/${N(total - 1)}</span></div>`;
  let body;
  if (type === 'cover') body = `<div style="flex:1"></div><div class="kick">${esc(s.tag || 'Тема номера')}</div><div class="t" style="font-size:${tl > 50 ? 100 : 120}px;margin-top:34px">${hl(s.title)}</div>${s.text ? `<div class="x" style="margin-top:44px;max-width:800px;font-size:38px">${esc(s.text)}</div>` : ''}<div style="flex:.5"></div>`;
  else if (type === 'list') body = `<div class="kick" style="margin-top:70px">${esc(s.tag || '')}</div><div class="t" style="font-size:${tl > 45 ? 70 : 84}px;margin:26px 0 50px">${hl(s.title)}</div>${(s.items || []).slice(0, 4).map((t, k) => `<div class="li"><em>${k + 1}</em><div>${esc(t)}</div></div>`).join('')}<div style="flex:1"></div>`;
  else if (type === 'stat') body = `<div style="flex:1"></div><div class="kick">${esc(s.tag || '')}</div><div class="t" style="font-size:${String(s.stat).length > 5 ? 220 : 300}px;font-style:italic;line-height:.9;margin-top:20px">${esc(s.stat)}</div><div class="t" style="font-size:62px;margin-top:40px">${hl(s.title)}</div>${s.text ? `<div class="x" style="margin-top:26px">${esc(s.text)}</div>` : ''}<div style="flex:1"></div>`;
  else if (type === 'cta') body = `<div style="flex:1"></div><div class="quote">“</div><div class="t" style="font-size:${tl > 45 ? 84 : 100}px">${hl(s.title)}</div>${s.text ? `<div class="x" style="margin-top:36px">${esc(s.text)}</div>` : ''}<div style="margin-top:56px"><span class="btn">${esc(s.button || 'Бесплатный аудит')} →</span></div><div style="flex:1"></div>`;
  else body = `<div class="kick" style="margin-top:70px">${esc(s.tag || '')}</div><div class="t" style="font-size:${tl > 50 ? 76 : 92}px;margin:26px 0 50px">${hl(s.title)}</div>${s.text ? `<div class="x drop" style="font-size:38px">${esc(s.text)}</div>` : ''}<div style="flex:1"></div>`;
  return `<div class="s ${dk ? 'dk' : ''}" style="width:1080px;height:1350px;padding:64px 80px 56px">${mast}${body}<div class="ft"><span>@easycrm.kz</span><span>${i === 0 ? 'листайте →' : 'стр. ' + (i + 1)}</span></div></div>`;
},
story(s) {
  const tl = plain(s.title).length; const type = s.type || 'tip'; const dk = type === 'question' || type === 'announce';
  const btn = type === 'question' ? (s.button || 'Ответьте в директ') : type === 'announce' ? (s.button || 'Смотрите пост') : type === 'cta' ? (s.button || 'Написать в WhatsApp') : '';
  return `<div class="s ${dk ? 'dk' : ''}" style="width:1080px;height:1920px;padding:240px 80px 300px"><div class="mast"><b>easyCRM</b><span>${esc(s.tag || '')}</span></div><div style="flex:1"></div>${type === 'question' ? '<div class="quote">“</div>' : `<div class="kick">${esc(s.tag || '')}</div>`}
<div class="t" style="font-size:${tl > 45 ? 104 : 124}px;margin-top:30px">${hl(s.title)}</div>${s.text ? `<div class="x" style="font-size:42px;margin-top:44px">${esc(s.text)}</div>` : ''}${btn ? `<div style="margin-top:60px"><span class="btn">${esc(btn)} →</span></div>` : ''}<div style="flex:1"></div><div class="ft"><span>@easycrm.kz</span></div></div>`;
}};
const FIT = `<script>
function fit(){
  document.querySelectorAll('.t').forEach(function(e){var f=parseFloat(getComputedStyle(e).fontSize),n=0;while(e.scrollWidth>e.clientWidth+2&&f>28&&n<80){f-=3;e.style.fontSize=f+'px';n++;}});
  var s=document.querySelector('.s'),n=0,hid=document.querySelectorAll('.huge');
  hid.forEach(function(h){h.style.display='none';});
  while(s&&s.scrollHeight>s.clientHeight+2&&n<30){document.querySelectorAll('.t,.x,.it,.task,.row,.li').forEach(function(e){e.style.fontSize=(parseFloat(getComputedStyle(e).fontSize)*0.94)+'px';});n++;}
  hid.forEach(function(h){h.style.display='';});
}
(document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve()).then(fit);
</script>`;
module.exports = { DESIGNS: [C.B, C.A, C.C], FIT };
