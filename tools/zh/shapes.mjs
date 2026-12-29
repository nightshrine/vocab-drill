// 録音の声調を見る（tools/zh/record.py が呼ぶ）
//   node shapes.mjs in.json out.json          音節ごとの高さを測る
//   node shapes.mjs judge judge.json <平均>    声調の形になっていない音節の番号を返す
import fs from 'fs';
import { features, shapeOk } from './tones.mjs';
const [a, b, c] = process.argv.slice(2), read = p => JSON.parse(fs.readFileSync(p, 'utf8'));
if (a === 'judge') console.log(JSON.stringify(read(b).map(({ f, tones }) => tones.map((t, i) => (shapeOk(f[i], t, +c) ? -1 : i)).filter(i => i >= 0))));
else fs.writeFileSync(b, JSON.stringify(read(a).map(r => ({ name: r.name, turn: r.turn, f: features(r.wav, r.syl) }))));
