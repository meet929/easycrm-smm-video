// Сборка Reels для easyCRM: озвучка (Gemini TTS) + слайды в фирменных дизайнах + субтитры → MP4 1080x1920.
// Запускается GitHub Actions по команде из Google Apps Script. Результат: site/videos/<file>.mp4 и <file>.json.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { DESIGNS, FIT } = require('./designs.cjs');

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

async function tts(text, lang) {
  if (process.env.FAKE_TTS) {
    const dur = Math.max(5, text.length / 14);
    sh('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', `sine=frequency=220:duration=${dur}`, '-ar', '24000', '-ac', '1', path.join(TMP, 'voice.wav')]);
    return;
  }
  const model = P.tts_model || 'gemini-2.5-flash-preview-tts';
  const style = lang === 'kk'
    ? 'Мына мәтінді қазақ тілінде сенімді, жылы дауыспен, іскерлік қарқынмен оқы (қысқа бизнес-видеоның жүргізушісі сияқты):'
    : 'Озвучь этот текст на русском языке живым уверенным голосом, в спокойном деловом темпе, как ведущий короткого видео для бизнеса:';
  const body = {
    contents: [{ parts: [{ text: style + '\n\n' + text }] }],
    generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: P.voice || 'Kore' } } } },
  };
  let last = '';
  for (let i = 0; i < 5; i++) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY || '' }, body: JSON.stringify(body),
    });
    last = await r.text();
    if (r.ok) {
      const part = (JSON.parse(last).candidates?.[0]?.content?.parts || []).find((p) => p.inlineData);
      if (!part) throw new Error('Gemini TTS не вернул аудио: ' + last.slice(0, 300));
      const rate = (part.inlineData.mimeType.match(/rate=(\d+)/) || [, '24000'])[1];
      fs.writeFileSync(path.join(TMP, 'voice.pcm'), Buffer.from(part.inlineData.data, 'base64'));
      sh('ffmpeg', ['-y', '-loglevel', 'error', '-f', 's16le', '-ar', rate, '-ac', '1', '-i', path.join(TMP, 'voice.pcm'), path.join(TMP, 'voice.wav')]);
      return;
    }
    if ([429, 500, 502, 503, 504].includes(r.status)) { await sleep(25000); continue; }
    break;
  }
  throw new Error('Озвучка (Gemini TTS) не получилась: ' + last.slice(0, 400));
}

function duration(f) { return parseFloat(sh('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f])); }

const BG = ['#0D0D0D', '#E9ECF3', '#F5F1E8'];

function sceneImage(scene, i, n) {
  const d = DESIGNS[P.design % DESIGNS.length];
  const type = scene.type || (i === 0 ? 'cover' : i === n - 1 ? 'cta' : 'text');
  const inner = d.post({ ...scene, type }, i, n).replace(/листайте →/gi, '');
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
  const scenes = (P.scenes || []).filter((s) => s && (s.title || s.say));
  if (scenes.length < 2) throw new Error('В сценарии меньше двух сцен');
  const script = scenes.map((s) => plain(s.say || s.title).trim()).join(' ');
  await tts(script, P.lang);
  const voice = path.join(TMP, 'voice.wav');
  const vdur = duration(voice);
  const total = vdur + 0.8;
  const weights = scenes.map((s) => Math.max(plain(s.say || s.title).length, 25));
  const wsum = weights.reduce((a, b) => a + b, 0);
  const fps = 30;
  const list = [];
  let used = 0;
  scenes.forEach((s, i) => {
    const png = sceneImage(s, i, scenes.length);
    let frames = i === scenes.length - 1 ? Math.round(total * fps) - used : Math.max(Math.round(total * weights[i] / wsum * fps), 45);
    frames = Math.max(frames, 30);
    used += frames;
    const seg = path.join(TMP, `seg${i}.mp4`);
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
