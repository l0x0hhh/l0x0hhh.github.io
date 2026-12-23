// 晚鲸夜曲。三段原创旋律在本机合成，只在听众按下播放后启用音频。
(() => {
  'use strict';

  const chords = {
    F: [41, 53, 57, 60, 64], G: [43, 55, 59, 62, 67], E: [40, 52, 55, 59, 62],
    A: [45, 52, 55, 60, 64], D: [38, 53, 57, 60, 65], V: [43, 53, 55, 59, 62],
    C: [36, 52, 55, 60, 64], L: [40, 55, 60, 64, 67], S: [43, 55, 60, 62, 67],
    B: [35, 50, 55, 59, 62], M: [33, 52, 57, 60, 64]
  };
  // 每组为一小节，按八分音符记谱。0 表示延续余音。
  const songs = [
    {
      title: '星海来信', bpm: 68, beats: 4, transpose: 0, harmony: 'FGEADVCLEAFGDVCL',
      melody: [
        [69,0,72,0,0,74,72], [71,0,0,67,0,0,64], [67,0,71,0,0,74,71], [69,0,0,0,0,64,67],
        [65,0,69,0,0,72,74], [71,0,67,0,0,62,64], [67,0,0,64,0,0,62], [60,0,0,0,0,64,67],
        [71,0,74,0,0,76,74], [72,0,0,69,0,0,67], [69,0,72,0,0,76,77], [74,0,0,71,0,0,67],
        [65,0,0,69,0,72,74], [71,0,67,0,0,69,71], [72,0,0,67,0,0,64], [67,0,0,0,0,0,64]
      ]
    },
    {
      title: '月光渡口', bpm: 61, beats: 3, transpose: 2, harmony: 'CBAMFDVSCBAEFVCL',
      melody: [
        [76,0,0,74,72], [74,0,71,0,67], [72,0,0,71,69], [64,0,0,0,67],
        [69,0,72,0,76], [77,0,0,76,74], [71,0,0,69,67], [62,0,0,0,67,71],
        [76,0,0,74,72], [79,0,0,74,71], [72,0,69,0,67], [64,0,0,0,62],
        [60,0,65,0,69], [71,0,0,74,67], [72,0,0,0,64,67], [72]
      ]
    },
    {
      title: '深蓝航线', bpm: 56, beats: 4, transpose: -2, harmony: 'MFCSMFDEFCGEDFSE',
      melody: [
        [64,0,0,0,0,60,62], [60,0,0,57], [55,0,0,0,0,60,64], [62,0,0,60],
        [57,0,0,0,0,60,64], [65,0,0,64,0,0,60], [62,0,0,57,0,0,60], [59],
        [60,0,0,0,0,65,69], [67,0,0,64], [62,0,0,0,0,67,71], [67,0,0,64],
        [65,0,0,62,0,0,57], [60,0,0,57], [55,0,0,0,0,60,62], [59,0,0,55]
      ]
    }
  ];

  // 离线渲染一整段，再将回声尾部叠回开头。后台标签页的计时器限速不会打断音乐。
  async function render(song, ctx, cancelled) {
    const beat = 60 / song.bpm;
    const bar = song.beats * beat;
    const rate = 22050;
    const samples = Math.round(song.melody.length * bar * rate);
    const result = ctx.createBuffer(2, samples, rate);
    const left = result.getChannelData(0), right = result.getChannelData(1);

    // 用正弦递推生成包络音，避免为每个音创建一组常驻节点。
    function tone(pitch, at, attack, length, volume, pan, ratio = 1) {
      const hz = 440 * 2 ** ((pitch + song.transpose - 69) / 12) * ratio;
      const step = 2 * Math.PI * hz / rate, coefficient = 2 * Math.cos(step);
      const l = Math.cos((pan + 1) * Math.PI / 4), r = Math.sin((pan + 1) * Math.PI / 4);
      const rise = Math.ceil(attack * rate), count = Math.ceil(length * rate);
      const decay = .001 ** (1 / (count - rise));
      let p = Math.round(at * rate), wave = 0, previous = -Math.sin(step), amp = 0;
      for (let n = 0; n < count; n++) {
        if (p === samples) p = 0;
        amp = n < rise ? amp + volume / rise : amp * decay;
        const value = wave * amp;
        left[p] += value * l;
        right[p++] += value * r;
        const next = coefficient * wave - previous;
        previous = wave;
        wave = next;
      }
    }

    let tick = performance.now();
    for (const [i, notes] of song.melody.entries()) {
      if (performance.now() - tick > 18) {
        await new Promise(resolve => setTimeout(resolve, 0));
        if (cancelled()) return;
        tick = performance.now();
      }
      const t = i * bar;
      const [bass, ...pad] = chords[song.harmony[i]];
      const deep = song === songs[2], waltz = song.beats === 3;
      tone(bass, t, .08, bar * 1.4, .14, 0);
      tone(bass + 12, t, .09, bar, .045, 0);
      pad.forEach((pitch, k) => {
        const pan = k % 2 ? -.48 : .48;
        tone(pitch, t + .018 * k, .38, bar * 1.5, .047, pan);
        tone(pitch, t + .022 * k, .55, bar * 1.42, .026, -pan, 1.002);
      });
      const picking = waltz ? [1,3,2,3] : deep ? [0,2,3] : [0,2,1,3,2,1];
      picking.forEach((k, j) => {
        const at = t + beat * ((deep ? 1 : .5) * j + (waltz ? 1 : .5));
        tone(pad[k], at, .018, 2.1, j % 2 ? .044 : .06, -.34);
        tone(pad[k] + 12, at, .009, .86, .012, -.28, 1.001);
      });
      notes.forEach((pitch, step) => {
        if (!pitch) return;
        const at = t + step * beat / 2 + (step % 2 ? .036 : .006);
        const v = (step === 0 ? .125 : .098) * (1 + .045 * Math.sin(i * 3));
        tone(pitch, at, deep ? .09 : .022, deep ? 4.6 : 3.35, v, .1);
        tone(pitch, at, .055, 2.9, v * .26, -.12, .998);
        tone(pitch, at, .014, 1.2, v * .18, .18, 2.001);
        tone(pitch, at, .01, waltz ? 1.45 : .55, v * (waltz ? .1 : .055), .2, 3.008);
      });
    }

    const mono = new Float32Array(samples);
    for (let n = 0; n < samples; n++) mono[n] = (left[n] + right[n]) * .5;
    for (const [offset, vol, pan] of [[.13,.09,.45], [.75,.17,-.6], [1.5,.09,.7], [2.25,.045,-.4]]) {
      let p = Math.round(rate * beat * offset);
      for (let n = 0; n < samples; n++) {
        if (p === samples) p = 0;
        left[p] += mono[n] * vol * (1 - pan);
        right[p++] += mono[n] * vol * (1 + pan);
      }
    }
    return result;
  }

  window.AuroraRadio = function (onChange) {
    let ctx, voice, buffer, clock, sleep, request = 0;
    let index = 0, position = 0, playing = false, disposed = false, error = '';
    const duration = () => songs[index].beats * songs[index].melody.length * 60 / songs[index].bpm;
    const elapsed = () => voice ? (ctx.currentTime - voice.start) % duration() : position;
    const emit = () => onChange({ title: songs[index].title, playing, position: elapsed(), duration: duration(), index, error });

    function stopVoice() {
      if (!voice) return;
      const { source, gain } = voice;
      const now = ctx.currentTime;
      if (gain.cancelAndHoldAtTime) gain.cancelAndHoldAtTime(now);
      else {
        const current = gain.value;
        gain.cancelScheduledValues(now);
        gain.setValueAtTime(current, now);
      }
      gain.setTargetAtTime(0, now, .012);
      source.stop(now + .08);
      voice = null;
    }

    function playFromPosition() {
      const source = ctx.createBufferSource(), gain = ctx.createGain();
      source.buffer = buffer;
      source.loop = true;
      source.connect(gain).connect(ctx.destination);
      const now = ctx.currentTime;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(.82, now + .09);
      source.start(now, position >= duration() ? 0 : position);
      voice = { source, gain: gain.gain, start: now - position };
    }

    async function update() {
      const id = ++request;
      clearInterval(clock);
      clearTimeout(sleep);
      stopVoice();
      error = '';
      if (!playing) {
        if (ctx) sleep = setTimeout(() => ctx.suspend().catch(() => {}), 120);
        emit();
        return;
      }
      try {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!ctx) ctx = new Audio();
        const ready = ctx.resume();
        clock = setInterval(emit, 120);
        emit();
        await ready;
        if (request !== id) return;
        const audio = buffer || await render(songs[index], ctx, () => request !== id);
        if (request !== id) return;
        buffer = audio;
        playFromPosition();
      } catch {
        if (request !== id) return;
        clearInterval(clock);
        if (ctx) ctx.suspend().catch(() => {});
        playing = false;
        error = '音频未能启动，请重试或更换浏览器。';
        emit();
      }
    }

    function change(delta) {
      if (disposed) return;
      index = (index + delta + songs.length) % songs.length;
      position = 0;
      buffer = null;
      update();
    }

    emit();
    return {
      toggle() {
        if (disposed) return;
        position = elapsed();
        playing = !playing;
        update();
      },
      next: () => change(1),
      previous: () => change(-1),
      seek(fraction) {
        if (disposed || !Number.isFinite(fraction)) return;
        position = Math.max(0, Math.min(1, fraction)) * duration();
        if (voice) {
          stopVoice();
          playFromPosition();
        }
        emit();
      },
      dispose() {
        if (disposed) return;
        disposed = true;
        ++request;
        clearInterval(clock);
        clearTimeout(sleep);
        stopVoice();
        buffer = null;
        if (ctx) setTimeout(() => ctx.close().catch(() => {}), 100);
      }
    };
  };
})();
