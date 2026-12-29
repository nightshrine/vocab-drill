// 合成した音声の声の高さを測り、拼音の声調どおりの形になっているかを 1 音節ずつ見る
import fs from 'fs';
import { track, st } from './pitch.mjs';
import { readWav } from './wav.mjs';
const mean = a => a.reduce((p, q) => p + q, 0) / a.length;
/** 音節ごとの始め・中・終わりの高さ（半音）。声の出ていない音節は null。syl: [[始め, 韻母の始め, 終わり], ...] 秒 */
export function features(wav, syl) {
  const { x, sr } = readWav(wav), { hz, rms } = track(x, sr), pk = Math.max(...rms);
  return syl.map(([, r, e]) => {
    let v = [];
    for (let i = Math.max(0, Math.floor((r - .012) * 100)); i < Math.min(hz.length, Math.ceil((e - .015) * 100)); i++) if (hz[i] > 0 && rms[i] > pk * .04) v.push(st(hz[i]));
    if (v.length < 4) return null;
    const m = [...v].sort((a, b) => a - b)[v.length >> 1];
    v = v.map(q => (q - m > 9 ? q - 12 : q - m < -9 ? q + 12 : q));
    const k = Math.max(2, Math.floor(v.length / 3)), mid = v.slice(k, -k);
    return { a: mean(v.slice(0, k)), m: mean(mid.length ? mid : v), z: mean(v.slice(-k)) };
  });
}
/** ref: 話者の平均の高さ。声調 t の形になっているか */
export function shapeOk(f, t, ref) {
  if (!f) return t === 5;
  const a = f.a - ref, m = f.m - ref, z = f.z - ref, av = (a + m + z) / 3;
  if (t === 1) return Math.abs(z - a) < 4.2 && av > -.8;
  if (t === 2) return z - Math.min(a, m) > 1.2 && z > a - .5;
  if (t === 3) return av < .3 && Math.min(m, z) < -.8;
  if (t === 4) return Math.max(a, m) - z > 2.4;
  return true;
}
export { mean };
