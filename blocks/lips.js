/* Lips that follow the words. The browser's voice gives no sound to measure, so the mouth is worked out from the text being said:
   vowels open it, o and u round it, m, b and p close it, and pauses rest. When the voice reports each word, the timing follows it. */
const OPEN = { a: 1, o: .8, e: .62, i: .46, y: .4, u: .42 }, ROUND = { o: .8, u: 1, w: .9, q: .7 }, SHUT = /[mbp]/, EDGE = /[fv]/;

export function makeLips() {
  let marks = [], at = 0, line = [], began = 0, pace = 14, seen = 0; const now = { open: 0, round: 0 }, soft = { open: 0, round: 0 };
  return {
    /* one sentence starts being heard */
    say(text, quick) { const t = text.toLowerCase(); line = []; marks = []; at = 0; pace = quick ? 17 : 12.5;
      for (let i = 0; i < t.length; i++) { const c = t[i], end = !/[a-z]/.test(t[i + 1] || ' '), mute = c === 'e' && end && /[a-z]{2}/.test(t.slice(Math.max(0, i - 2), i)); marks.push(at);
        const open = mute ? .1 : OPEN[c] ?? (SHUT.test(c) ? 0 : EDGE.test(c) ? .08 : /[a-z]/.test(c) ? .2 : /\d/.test(c) ? .55 : 0), long = /[,;:]/.test(c) ? 4 : /\d/.test(c) ? 4 : c === ' ' ? .7 : 1; at += long; line.push({ till: at, open, round: ROUND[c] || 0 }); }
      began = performance.now(); },
    word(i) { if (marks[i] !== undefined) began = performance.now() - marks[i] / pace * 1000; },
    stop() { line = []; },
    /* the mouth right now: open 0 to 1, round 0 to 1 */
    read(time) { const dt = Math.min(.1, (time - seen) / 1000) || 0; seen = time; const spot = (time - began) / 1000 * pace + .6, c = line.find(l => l.till > spot), k = 1 - Math.exp(-dt * 24);
      for (const n of ['open', 'round']) { soft[n] += ((c ? Math.min(1, c[n] * 1.3) : 0) - soft[n]) * k; now[n] += (soft[n] - now[n]) * k; } return now; },
  };
}
