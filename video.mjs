// Сборка Reels для easyCRM: озвучка (Gemini TTS) + слайды в фирменных дизайнах + субтитры → MP4 1080x1920.
// Запускается GitHub Actions по команде из Google Apps Script. Результат: site/videos/<file>.mp4 и <file>.json.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { DESIGNS, FIT, kk_ } = require('./designs.cjs');

const P = JSON.parse(Buffer.from(process.env.PAYLOAD_B64 || '', 'base64').toString('utf8'));
const OUT = path.resolve('site/videos');
const TMP = path.resolve('tmp');
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(TMP, { recursive: true });
const file = String(P.file).replace(/[^a-zA-Z0-9_-]/g, '');
const marker = (o) => fs.writeFileSync(path.join(OUT, file + '.json'), JSON.stringify({ file, ...o, at: new Date().toISOString() }));
const sh = (cmd, args) => execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 << 20 }).toString();
const plain = (t) => String(t == null ? '' : t).replace(/\*/g, '');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function cut(t, n) {
  t = String(t == null ? '' : t).replace(/#[\p{L}\p{N}_]+/gu, '').replace(/\s+/g, ' ').trim();
  if (t.length > n) {
    const c = t.slice(0, n);
    const p = Math.max(c.lastIndexOf('. '), c.lastIndexOf('! '), c.lastIndexOf('? '));
    t = p > n * 0.5 ? c.slice(0, p + 1) : c.replace(/\s+\S*$/, '') + '…';
  }
  if ((t.match(/\*/g) || []).length % 2) t = t.replace(/\*(?!.*\*)/, '');
  return t;
}
const clamp = (x) => ({ ...x, tag: cut(x.tag, 24), title: cut(x.title, 65), text: cut(x.text, 160), items: (x.items || []).slice(0, 4).map((i) => cut(i, 55)), stat: cut(x.stat, 8), button: cut(x.button, 28), say: cut(x.say, 220), broll: cut(x.broll, 60) });

async function tts(text, lang) {
  if (process.env.FAKE_TTS) {
    const dur = Math.max(5, text.length / 14);
    sh('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', `sine=frequency=220:duration=${dur}`, '-ar', '24000', '-ac', '1', path.join(TMP, 'voice.wav')]);
    return;
  }
  const kk = lang === 'kk';
  const own = P.tts_model && !/^gemini-2\.5-/.test(P.tts_model) ? P.tts_model : '';
  const errors = [];
  // Сначала новая озвучка; старая gemini-2.5-flash-preview-tts — запасная (Google отключит её 30.01.2027).
  for (const model of [...new Set([own || 'gemini-3.8-flash-tts', 'gemini-2.5-flash-preview-tts'])]) {
    try {
      const old = model.startsWith('gemini-2.5-');
      const audio = old ? await ttsOld(model, text, kk) : await ttsNew(model, text, kk);
      const wav = audio.buf.subarray(0, 4).toString('latin1') === 'RIFF';
      const src = path.join(TMP, wav ? 'raw.wav' : 'raw.pcm');
      fs.writeFileSync(src, audio.buf);
      const speed = Math.min(Math.max(parseFloat(P.speed) || 0.9, 0.7), 1.2);
      sh('ffmpeg', ['-y', '-loglevel', 'error', ...(wav ? [] : ['-f', 's16le', '-ar', String(audio.rate), '-ac', '1']), '-i', src, '-af', `atempo=${speed}`, '-ar', '24000', '-ac', '1', path.join(TMP, 'voice.wav')]);
      console.log('Озвучка:', model);
      return;
    } catch (e) {
      console.log('Озвучка не удалась:', model, e.message);
      errors.push(model + ': ' + String(e.message).slice(0, 250));
    }
  }
  throw new Error('Озвучка (Gemini TTS) не получилась. ' + errors.join(' | '));
}

async function geminiPost(url, body, headers = {}) {
  let last = '';
  for (let i = 0; i < 4; i++) {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/' + url, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY || '', ...headers }, body: JSON.stringify(body),
    });
    last = await r.text();
    if (r.ok) return JSON.parse(last);
    if (![429, 500, 502, 503, 504].includes(r.status)) break;
    if (i < 3) await sleep(25000);
  }
  throw new Error(last.slice(0, 300));
}

/** Gemini 3.8 TTS: текст читается дословно, поэтому манера речи передаётся отдельно (speech_metadata). */
async function ttsNew(model, text, kk) {
  const style = 'calm, warm and confident business presenter, slow unhurried pace, clear pauses between sentences, ' + (kk ? 'native Kazakh pronunciation' : 'native Russian pronunciation');
  const j = await geminiPost('interactions', {
    model,
    input: [{ type: 'user_input', content: [{ type: 'text', text, annotations: [{ type: 'speech_metadata', style }] }] }],
    response_format: { type: 'audio' },
    generation_config: { speech_config: [{ voice: P.voice || 'Kore' }] },
  }, { 'Api-Revision': '2026-05-20' });
  const part = (j.steps || []).flatMap((s) => s.content || []).find((c) => c.type === 'audio' && c.data) || j.output_audio;
  if (!part?.data) throw new Error('нет аудио в ответе: ' + JSON.stringify(j).slice(0, 200));
  return { buf: Buffer.from(part.data, 'base64'), rate: part.sample_rate || 24000 };
}

async function ttsOld(model, text, kk) {
  const style = kk
    ? 'Мына мәтінді қазақ тілінде баяу, сабырлы, жылы дауыспен оқы. Асықпа, сөйлемдердің арасында кідіріс жаса:'
    : 'Прочитай этот текст на русском языке медленно и спокойно, тёплым уверенным голосом. Не торопись, делай заметные паузы между фразами, как ведущий спокойного делового видео:';
  const j = await geminiPost(`models/${model}:generateContent`, {
    contents: [{ parts: [{ text: style + '\n\n' + text }] }],
    generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: P.voice || 'Kore' } } } },
  });
  const part = (j.candidates?.[0]?.content?.parts || []).find((p) => p.inlineData);
  if (!part) throw new Error('нет аудио в ответе: ' + JSON.stringify(j).slice(0, 200));
  return { buf: Buffer.from(part.inlineData.data, 'base64'), rate: (part.inlineData.mimeType.match(/rate=(\d+)/) || [, '24000'])[1] };
}

function duration(f) { return parseFloat(sh('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f])); }

const BG = ['#0D0D0D', '#E9ECF3', '#F5F1E8', '#151A38'];

function sceneImage(scene, i, n) {
  const d = DESIGNS[P.design % DESIGNS.length];
  const type = scene.type || (i === 0 ? 'cover' : i === n - 1 ? 'cta' : 'text');
  const inner = kk_(d.post({ ...scene, type }, i, n).replace(/листайте →/gi, ''), P.lang);
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${d.fonts}*{margin:0;padding:0;box-sizing:border-box}${d.css}
html,body{width:1080px;height:1920px;background:${BG[P.design % BG.length]};overflow:hidden}
.wrap{position:absolute;left:0;top:165px;width:1080px;height:1350px}</style></head>
<body><div class="wrap">${inner}</div>${FIT}</body></html>`;
  const h = path.join(TMP, `s${i}.html`), png = path.join(TMP, `s${i}.png`);
  fs.writeFileSync(h, html);
  const chrome = process.env.CHROME || 'google-chrome';
  sh(chrome, ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', '--virtual-time-budget=5000', `--screenshot=${png}`, '--window-size=1080,1920', 'file://' + h]);
  if (!fs.existsSync(png)) throw new Error('Не удалось отрисовать слайд ' + (i + 1));
  return png;
}

// ---------- Живое видео (стоковые ролики Pexels) ----------
const usedClips = new Set();
async function fetchBroll(query, i) {
  if (process.env.FAKE_BROLL) {
    const f = path.join(TMP, `clip${i}.mp4`);
    sh('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', `testsrc2=size=720x1280:rate=30:duration=8`, '-c:v', 'libx264', '-preset', 'ultrafast', f]);
    return f;
  }
  if (!query) return null;
  const pix = process.env.PIXABAY_API_KEY;
  if (pix) {
    try {
      const r = await fetch(`https://pixabay.com/api/videos/?key=${encodeURIComponent(pix)}&q=${encodeURIComponent(query)}&per_page=20&safesearch=true&video_type=film`);
      if (r.ok) {
        const hits = ((await r.json()).hits || []).filter((x) => !usedClips.has('p' + x.id) && x.duration >= 4)
          .sort((a, b) => ((b.videos?.large?.height || 0) > (b.videos?.large?.width || 0)) - ((a.videos?.large?.height || 0) > (a.videos?.large?.width || 0)));
        for (const h of hits) {
          const vv = h.videos || {};
          const pick = [vv.large, vv.medium].find((x) => x && x.url && Math.min(x.width, x.height) >= 720) || vv.medium;
          if (!pick || !pick.url) continue;
          const res = await fetch(pick.url);
          if (!res.ok) continue;
          const f = path.join(TMP, `clip${i}.mp4`);
          fs.writeFileSync(f, Buffer.from(await res.arrayBuffer()));
          usedClips.add('p' + h.id);
          return f;
        }
      } else console.log('Pixabay', r.status);
    } catch (e) { console.log('Pixabay error', e.message); }
  }
  const key = process.env.PEXELS_API_KEY;
  if (!key) return null;
  try {
    const r = await fetch(`https://api.pexels.com/videos/search?query=${encodeURIComponent(query)}&orientation=portrait&per_page=15`, { headers: { Authorization: key } });
    if (!r.ok) { console.log('Pexels', r.status); return null; }
    const vids = ((await r.json()).videos || []).filter((x) => !usedClips.has(x.id) && x.duration >= 4);
    for (const vd of vids) {
      const files = (vd.video_files || []).filter((f) => f.file_type === 'video/mp4' && f.width >= 720 && f.height >= f.width)
        .sort((a, b) => Math.abs(a.height - 1920) - Math.abs(b.height - 1920));
      if (!files.length) continue;
      const res = await fetch(files[0].link);
      if (!res.ok) continue;
      const f = path.join(TMP, `clip${i}.mp4`);
      fs.writeFileSync(f, Buffer.from(await res.arrayBuffer()));
      usedClips.add(vd.id);
      return f;
    }
  } catch (e) { console.log('Pexels error', e.message); }
  return null;
}

// Стиль сцен поверх видео под каждый дизайн: 0 «Плакат», 1 «Доска», 2 «Журнал», 3 «Ступени»
const overlayCss = (di, kz) => ['',
  `.lg i,.tag{background:#5B6CFF}.tag{color:#fff;transform:none;border-radius:12px}.t{text-transform:none;font-weight:800;line-height:1.05}.hl,.it b,.stat{color:#A9B5FF}.it{border-left:0;border-radius:18px}`,
  `@import url('https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,700;1,700&display=swap');.lg i{display:none}.lg,.t,.stat{font-family:Lora,serif;font-weight:700}.tag{background:none;padding:0;color:#E9DFCB;transform:none;font-weight:700;letter-spacing:.08em}.t{text-transform:none;line-height:1.08;letter-spacing:-.01em}.hl{font-style:italic}.hl,.it b,.stat{color:#E9DFCB}.it{border-left-color:#E9DFCB;font-weight:600}`,
  `@import url('https://fonts.googleapis.com/css2?family=Jost:wght@300;500;700&family=Manrope:wght@300;600;700;800&display=swap');body{font-family:${kz ? 'Inter' : 'Manrope'},sans-serif}.g{background:linear-gradient(180deg,rgba(16,24,62,.88) 0%,rgba(16,24,62,.5) 32%,rgba(16,24,62,.05) 48%,rgba(16,24,62,.05) 62%,rgba(16,24,62,.85) 100%)}.lg i{display:none}.lg{font-family:Jost;font-weight:300;font-size:42px;gap:0}.lg b{font-weight:700}.tag{background:rgba(16,24,62,.45);color:#fff;border:2px solid rgba(255,255,255,.45);border-radius:99px;transform:none;font-weight:600;font-size:26px;letter-spacing:.08em}.t{font-family:${kz ? 'Inter' : 'Jost'};font-weight:300;text-transform:none;line-height:1.08;letter-spacing:-.01em}.hl{font-weight:700;text-transform:uppercase;color:#fff}.it{background:rgba(16,24,62,.75);border-left:0;border-radius:16px;font-weight:600}.it b{color:#7EA2FF}.stat{font-family:Jost;font-weight:700;color:#7EA2FF;letter-spacing:-.03em}`,
][di] || '';

function overlayImage(scene, i, n) {
  const di = Math.abs(parseInt(P.design, 10) || 0) % 4;
  const css = overlayCss(di, /[әғқңөұүһі]/i.test(JSON.stringify(scene)));
  const imports = (css.match(/@import url\('[^']+'\);/g) || []).join('');
  const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const hl = (t) => esc(t).replace(/\*([^*]+)\*/g, '<span class="hl">$1</span>');
  const title = String(scene.title || '').replace(/\*/g, '');
  const fs1 = title.length > 45 ? 78 : title.length > 28 ? 92 : 108;
  let extra = '';
  if (scene.type === 'list' && scene.items?.length) extra = `<div class="items">${scene.items.map((t, k) => `<div class="it"><b>${k + 1}</b>${esc(t)}</div>`).join('')}</div>`;
  else if (scene.type === 'stat' && scene.stat) extra = `<div class="stat">${esc(scene.stat)}</div>`;
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
${imports}@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;600;700;800;900&display=swap');
*{margin:0;padding:0;box-sizing:border-box}html,body{width:1080px;height:1920px;background:transparent;overflow:hidden;font-family:Inter,'DejaVu Sans',sans-serif;color:#fff}
.g{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.78) 0%,rgba(0,0,0,.35) 30%,rgba(0,0,0,0) 45%,rgba(0,0,0,0) 62%,rgba(0,0,0,.8) 100%)}
.top{position:absolute;top:130px;left:80px;right:80px;display:flex;justify-content:space-between;align-items:center}
.lg b{font-weight:inherit}.lg i{margin-right:14px}.lg{display:flex;align-items:center;font-weight:900;font-size:36px;letter-spacing:-.02em}.lg i{width:40px;height:40px;border-radius:12px;background:#D8FF3C}
.n{font-size:26px;font-weight:600;opacity:.75}
.box{position:absolute;top:250px;left:80px;right:80px}
.tag{display:inline-block;background:#D8FF3C;color:#0D0D0D;font-weight:900;font-size:30px;padding:10px 20px;text-transform:uppercase;transform:rotate(-2deg)}
.t{margin-top:34px;font-weight:900;font-size:${fs1}px;line-height:.98;letter-spacing:-.035em;text-transform:uppercase;text-shadow:0 4px 30px rgba(0,0,0,.45)}
.hl{color:#D8FF3C}
.items{margin-top:40px;display:flex;flex-direction:column;gap:16px}.it{align-self:flex-start;display:flex;gap:18px;align-items:center;background:rgba(13,13,13,.72);border-left:6px solid #D8FF3C;padding:18px 26px;font-size:36px;font-weight:800}.it b{color:#D8FF3C}
.stat{margin-top:30px;font-weight:900;font-size:220px;line-height:.9;color:#D8FF3C;letter-spacing:-.06em;text-shadow:0 6px 40px rgba(0,0,0,.5)}
${css.replace(/@import url\('[^']+'\);/g, '')}
</style></head><body><div class="g"></div><div class="top"><div class="lg"><i></i><b>easy</b>CRM</div><div class="n">${String(i + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}</div></div>
<div class="box">${scene.tag ? `<div class="tag">${esc(scene.tag)}</div>` : ''}${scene.type === 'stat' ? extra : ''}<div class="t">${hl(scene.title)}</div>${scene.type === 'stat' ? '' : extra}</div>
<script>(document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve()).then(function(){var e=document.querySelector('.t'),f=parseFloat(getComputedStyle(e).fontSize),k=0;while(e.scrollWidth>e.clientWidth+2&&f>40&&k<60){f-=3;e.style.fontSize=f+'px';k++;}});</script></body></html>`;
  const h = path.join(TMP, `o${i}.html`), png = path.join(TMP, `o${i}.png`);
  fs.writeFileSync(h, html);
  sh(process.env.CHROME || 'google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', '--default-background-color=00000000', '--virtual-time-budget=5000', `--screenshot=${png}`, '--window-size=1080,1920', 'file://' + h]);
  return png;
}

function assTime(t) {
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = (t % 60).toFixed(2).padStart(5, '0');
  return `${h}:${String(m).padStart(2, '0')}:${s}`;
}

function subtitles(text, total) {
  const words = plain(text).replace(/\s+/g, ' ').trim().split(' ');
  const chunks = [];
  let cur = [];
  for (const w of words) {
    cur.push(w);
    const s = cur.join(' ');
    if (cur.length >= 6 || s.length >= 34 || /[.!?…:]$/.test(w)) { chunks.push(s); cur = []; }
  }
  if (cur.length) chunks.push(cur.join(' '));
  const totalChars = chunks.reduce((a, c) => a + c.length + 3, 0);
  let t = 0.1;
  const span = total - 0.2;
  const ev = chunks.map((c) => {
    const d = span * (c.length + 3) / totalChars;
    const e = `Dialogue: 0,${assTime(t)},${assTime(t + d)},Sub,,0,0,0,,${c.replace(/[{}\\]/g, '')}`;
    t += d;
    return e;
  });
  return `[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,Inter,62,&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,-1,0,0,0,100,100,0,0,3,14,0,2,80,80,250,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
${ev.join('\n')}
`;
}

async function main() {
  const scenes = (P.scenes || []).filter((s) => s && (s.title || s.say)).map(clamp);
  if (scenes.length < 2) throw new Error('В сценарии меньше двух сцен');
  const script = scenes.map((s) => plain(s.say || s.title).trim()).join(' ');
  await tts(scenes.map((s) => plain(s.say || s.title).trim()).join('\n\n'), P.lang);
  const voice = path.join(TMP, 'voice.wav');
  const vdur = duration(voice);
  const total = vdur + 0.8;
  const weights = scenes.map((s) => Math.max(plain(s.say || s.title).length, 25));
  const wsum = weights.reduce((a, b) => a + b, 0);
  const fps = 30;
  const list = [];
  let used = 0;
  const clips = [];
  for (let i = 0; i < scenes.length; i++) {
    const s = scenes[i];
    clips.push(s.type !== 'cta' && s.broll ? await fetchBroll(s.broll, i) : null);
  }
  scenes.forEach((s, i) => {
    const clip = clips[i];
    let frames = i === scenes.length - 1 ? Math.round(total * fps) - used : Math.max(Math.round(total * weights[i] / wsum * fps), 45);
    frames = Math.max(frames, 30);
    used += frames;
    const seg = path.join(TMP, `seg${i}.mp4`);
    if (clip) {
      const ov = overlayImage(s, i, scenes.length);
      sh('ffmpeg', ['-y', '-loglevel', 'error', '-stream_loop', '-1', '-i', clip, '-i', ov, '-filter_complex',
        `[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1,fps=${fps},eq=brightness=-0.05:saturation=0.95[b];[b][1:v]overlay=0:0,fade=t=in:st=0:d=0.2,format=yuv420p`,
        '-frames:v', String(frames), '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', seg]);
      list.push(`file '${seg}'`);
      return;
    }
    const png = sceneImage(s, i, scenes.length);
    sh('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-vf',
      `zoompan=z='min(zoom+0.0005,1.04)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=1080x1920:fps=${fps},fade=t=in:st=0:d=0.25,format=yuv420p`,
      '-frames:v', String(frames), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', seg]);
    list.push(`file '${seg}'`);
  });
  fs.writeFileSync(path.join(TMP, 'list.txt'), list.join('\n'));
  fs.writeFileSync(path.join(TMP, 'subs.ass'), subtitles(script, vdur));
  const out = path.join(OUT, file + '.mp4');
  sh('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(TMP, 'list.txt'), '-i', voice,
    '-vf', `ass=${path.join(TMP, 'subs.ass')}`, '-af', 'apad', '-t', total.toFixed(2),
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-pix_fmt', 'yuv420p', '-r', String(fps),
    '-c:a', 'aac', '-b:a', '128k', '-ar', '44100', '-movflags', '+faststart', out]);
  marker({ ok: true, mp4: file + '.mp4', duration: Math.round(duration(out) * 10) / 10 });
  console.log('OK', out, duration(out));
}

main().catch((e) => { console.error(e); marker({ ok: false, error: String(e.message || e).slice(0, 600) }); });
