// Pronunciation coach: turns "what the speech checker heard" into "which syllable to fix, and how".
// Input: the target Korean and the heard text, aligned syllable by syllable (see check() in index.html).
// It compares each syllable's three parts (first consonant, vowel, final consonant) and explains the
// difference in plain English, with a mouth/tongue tip. Differences that sound the same in Seoul
// speech (ㅐ/ㅔ, ㅚ/ㅙ/ㅞ, finals in the same sound group) are not flagged.
// Limit: browser speech recognition returns words, not sounds, so this infers the sound from the word
// it heard. A true acoustic scorer (e.g. a pronunciation-assessment API) can replace diagnose() later
// without changing the UI: it returns the same {i, ko, heard, word, tips, code} list.
(function () {
  const I = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'.split('');
  const V = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'.split('');
  const F = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  const isH = c => c >= '가' && c <= '힣';
  const dec = c => { const x = c.charCodeAt(0) - 0xAC00; return [Math.floor(x / 588), Math.floor((x % 588) / 28), x % 28] };

  // ---- consonants: series (g/d/b/j/s) and type (plain/aspirated/tense)
  const SER = { 'ㄱ': 'g', 'ㅋ': 'g', 'ㄲ': 'g', 'ㄷ': 'd', 'ㅌ': 'd', 'ㄸ': 'd', 'ㅂ': 'b', 'ㅍ': 'b', 'ㅃ': 'b', 'ㅈ': 'j', 'ㅊ': 'j', 'ㅉ': 'j', 'ㅅ': 's', 'ㅆ': 's' };
  const TYP = { 'ㄱ': 'plain', 'ㄷ': 'plain', 'ㅂ': 'plain', 'ㅈ': 'plain', 'ㅅ': 'plain', 'ㅋ': 'air', 'ㅌ': 'air', 'ㅍ': 'air', 'ㅊ': 'air', 'ㄲ': 'tense', 'ㄸ': 'tense', 'ㅃ': 'tense', 'ㅉ': 'tense', 'ㅆ': 'tense' };
  const CDESC = {
    'ㄴ': 'ㄴ is n: tongue tip up behind your top teeth.', 'ㅁ': 'ㅁ is m: lips closed.', 'ㄹ': 'ㄹ between vowels is one quick tap of the tongue tip, like the "tt" in American "butter". Not an English r or l.',
    'ㅎ': 'ㅎ is a soft breath "h". Let a little air out before the vowel.', 'ㅇ': 'ㅇ at the start of a syllable is silent. Start straight on the vowel.'
  };
  function consTip(t, h) {
    if (SER[t] && SER[t] === SER[h]) {
      const tt = TYP[t], ht = TYP[h];
      if (tt === 'plain' && ht === 'air') return `Less air. ${t} is relaxed and light, with only a small breath. You puffed it like ${h}.`;
      if (tt === 'plain' && ht === 'tense') return `Relax it. ${t} is loose and soft, but it came out tight like ${h}.`;
      if (tt === 'air' && ht !== 'air') return `More air. ${t} has a strong puff. Hold your hand in front of your mouth and feel the burst. It came out like ${h}.`;
      if (tt === 'tense') return `Make it tight. ${t} has no puff of air: tense your throat and start the vowel a little higher, like the "k" in "sky" or "p" in "spy". It came out like ${h}.`;
    }
    if (t === 'ㄹ' && (h === 'ㄴ' || h === 'ㄷ')) return CDESC['ㄹ'] + ` It came out like ${h}.`;
    if (t === 'ㅇ') return CDESC['ㅇ'];
    if (t === 'ㅎ' && h === 'ㅇ') return `You dropped the ㅎ. ${CDESC['ㅎ']}`;
    return `Aim for ${t}, not ${h}. ` + (CDESC[t] || '');
  }

  // ---- vowels: Seoul mergers are not errors
  const SAMEV = [['ㅐ', 'ㅔ'], ['ㅒ', 'ㅖ'], ['ㅚ', 'ㅙ', 'ㅞ']];
  const sameV = (a, b) => SAMEV.some(g => g.includes(a) && g.includes(b));
  const GLIDE = { 'ㅑ': 'ㅏ', 'ㅕ': 'ㅓ', 'ㅛ': 'ㅗ', 'ㅠ': 'ㅜ', 'ㅒ': 'ㅐ', 'ㅖ': 'ㅔ' };
  const WGLIDE = { 'ㅘ': 'ㅏ', 'ㅝ': 'ㅓ', 'ㅟ': 'ㅣ', 'ㅙ': 'ㅐ', 'ㅞ': 'ㅔ' };
  const base = v => GLIDE[v] || WGLIDE[v] || v;
  const VDESC = {
    'ㅏ': 'ㅏ is a wide-open "ah". Drop your jaw.',
    'ㅓ': 'ㅓ is like the "u" in "up" but deeper: jaw open, lips relaxed and NOT rounded.',
    'ㅗ': 'ㅗ is "oh" with small, tight, rounded lips. Don\'t let it slide into "ow".',
    'ㅜ': 'ㅜ is "oo" with lips pushed forward and rounded.',
    'ㅡ': 'ㅡ has flat lips, like a slight smile, teeth almost together. Say "oo" without rounding your lips.',
    'ㅣ': 'ㅣ is "ee", short and clean.',
    'ㅐ': 'ㅐ/ㅔ is "eh" as in "bed".', 'ㅔ': 'ㅐ/ㅔ is "eh" as in "bed".',
    'ㅢ': 'ㅢ glides from ㅡ (flat lips) to ㅣ. In the middle of a word, just ㅣ is fine.'
  };
  const PAIR = {
    'ㅓ>ㅗ': 'This is the classic one for English speakers: ㅓ and ㅗ. Keep your lips unrounded and jaw open for ㅓ; only ㅗ is rounded.',
    'ㅗ>ㅓ': 'Round your lips more. ㅗ is a small round "oh"; you opened it into ㅓ.',
    'ㅡ>ㅜ': 'Unround your lips. ㅡ is said with flat, smiling lips; you rounded it into ㅜ.',
    'ㅜ>ㅡ': 'Round your lips more and push them forward for ㅜ. Flat lips make ㅡ.',
    'ㅓ>ㅏ': 'Less open. ㅓ sits further back with a slightly less dropped jaw than ㅏ.',
    'ㅏ>ㅓ': 'Open wider. ㅏ is a full "ah" with your jaw dropped.'
  };
  function vowelTip(t, h) {
    const bt = base(t), bh = base(h);
    if (GLIDE[t] && !GLIDE[h] && bt === base(h)) return `Add the "y" glide. ${t} starts from a quick ㅣ ("ee") and slides into ${bt}. It came out as ${h}.`;
    if (WGLIDE[t] && !WGLIDE[h] && bt === bh) return `Add the "w" glide. ${t} starts with rounded lips (ㅗ/ㅜ) and slides into ${bt}. It came out as ${h}.`;
    const p = PAIR[bt + '>' + bh];
    if (p) return p + (bt !== t ? ` (Keep the glide in ${t}.)` : '');
    return `Aim for ${t}, not ${h}. ` + (VDESC[bt] || '');
  }

  // ---- final consonants (batchim): only 7 sounds are possible at the end of a syllable
  const FSND = {}; [['k', 'ㄱㄲㄳㄺㅋ'], ['n', 'ㄴㄵㄶ'], ['t', 'ㄷㅅㅆㅈㅊㅌㅎ'], ['l', 'ㄹㄼㄽㄾㅀ'], ['m', 'ㅁㄻ'], ['p', 'ㅂㅄㄿㅍ'], ['ng', 'ㅇ']].forEach(([s, cs]) => [...cs].forEach(c => FSND[c] = s));
  const FDESC = {
    k: 'stop it with the back of your tongue, like "k" without letting the air out', n: 'end on "n", tongue tip behind your top teeth',
    t: 'stop it with your tongue tip, like "t" without letting the air out', l: 'end on a light "l", tongue tip touching behind your teeth',
    m: 'end on "m" with your lips closed', p: 'close your lips to stop it, like "p" without letting the air out', ng: 'end on "ng" as in "sing", from the back of your tongue'
  };
  function finalTip(tf, hf) {
    const ts = tf ? FSND[tf] : '', hs = hf ? FSND[hf] : '';
    if (ts === hs) return null;
    if (ts && !hs) return `The ending ${tf} got lost: ${FDESC[ts]}.`;
    if (!ts && hs) return `No ending sound here. You added ${hf}; finish on the vowel.`;
    if ((ts === 'n' && hs === 'ng') || (ts === 'ng' && hs === 'n')) return ts === 'n' ? 'End on ㄴ "n" (tongue tip up front), not ㅇ "ng" (back of the tongue).' : 'End on ㅇ "ng" (back of the tongue, like "sing"), not ㄴ "n".';
    return `End with ${tf}, not ${hf}: ${FDESC[ts]}.`;
  }

  // ---- main: target (norm chars), res (heard char aligned to each target char or null), the original target string
  function diagnose(t, res, target) {
    // map each normalized target char to the word it belongs to
    const words = []; let k = 0;
    String(target || '').split(/\s+/).forEach(w => { [...w].forEach(c => { if (/[\p{L}\p{N}]/u.test(c)) words[k++] = w.replace(/[^\p{L}\p{N}]/gu, '') }) });
    const out = []; let gap = [];
    const flushGap = () => {
      if (!gap.length) return; const syl = gap.map(i => t[i]).join(''); const last = gap[gap.length - 1] === t.length - 1;
      out.push({ i: gap[0], ko: syl, heard: '', word: words[gap[0]], code: 'drop', tips: [last ? `The ending ${syl} wasn't heard. Say it all the way through; endings like ${syl} carry the politeness level.` : `${syl} wasn't heard. Give every syllable its own beat; Korean doesn't swallow syllables the way English does.`] });
      gap = [];
    };
    t.forEach((c, i) => {
      if (!isH(c)) return; const h = res[i];
      if (h == null) { gap.push(i); return } flushGap();
      if (h === c || !isH(h)) return;
      const [a, b, f] = dec(c), [ha, hb, hf] = dec(h); const tips = []; const codes = [];
      if (a !== ha) { tips.push(consTip(I[a], I[ha])); codes.push(I[a] + '>' + I[ha]) }
      if (b !== hb && !sameV(V[b], V[hb])) { tips.push(vowelTip(V[b], V[hb])); codes.push(V[b] + '>' + V[hb]) }
      if (f !== hf) { const ft = finalTip(F[f], F[hf]); if (ft) { tips.push(ft); codes.push('_' + (F[f] || '0') + '>' + (F[hf] || '0')) } }
      if (tips.length) out.push({ i, ko: c, heard: h, word: words[i], code: codes.join(','), tips });
    });
    flushGap();
    return out;
  }
  window.KD_PRON = { diagnose };
})();
