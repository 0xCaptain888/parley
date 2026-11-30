import test from "node:test";
import assert from "node:assert/strict";
import { createSound, soundPreferences, incomingTracker } from "../src/sound.mjs";

function fixture(preferences) {
  const nodes = [], tracks = [], saved = [];
  let hidden = false, creates = 0;
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {}, setTargetAtTime(value) { this.value = value; } });
  const node = () => {
    const result = { gain: param(), frequency: param(), threshold: param(), knee: param(), ratio: param(),
      connect() {}, disconnect() { this.disconnected = true; }, start(at) { this.started = at; },
      stop(at) { this.stopped = at ?? true; } };
    nodes.push(result); return result;
  };
  const context = { currentTime: 0, state: "suspended", destination: {},
    createGain: node, createDynamicsCompressor: node, createOscillator: node,
    createMediaElementSource: node,
    async resume() { this.state = "running"; }, async suspend() { this.state = "suspended"; },
    async close() { this.state = "closed"; } };
  const sound = createSound({ preferences, contextFactory: () => { creates++; return context; },
    musicFactory: () => {
      const track = { paused: true, plays: 0, currentTime: 0,
        async play() { this.paused = false; this.plays++; },
        pause() { this.paused = true; },
        removeAttribute() { this.released = true; }, load() {} };
      tracks.push(track); return track;
    },
    hidden: () => hidden, save: value => saved.push(value) });
  return { sound, context, nodes, tracks, saved, get creates() { return creates; },
    hide(value) { hidden = value; sound.visibility(); }, oscillators: () => nodes.filter(n => n.started !== undefined) };
}

test("sound preferences accept only bounded primitive preferences", () => {
  assert.deepEqual(soundPreferences({ music: "yes", volume: "100", enabled: true, identity: "secret" }),
    { music: true, effects: true, volume: 0.35 });
  assert.equal(soundPreferences({ volume: Infinity }).volume, 0.35);
  assert.equal(soundPreferences({ volume: 5 }).volume, 1);
  assert.equal(soundPreferences({ volume: -1 }).volume, 0);
});
test("audio is silent and no context exists until explicit enable", async () => {
  const f = fixture();
  assert.equal(f.sound.effect("gift"), false); assert.equal(f.creates, 0);
  assert.equal(f.tracks.length, 0);
  await Promise.all([f.sound.enable(), f.sound.enable()]);
  assert.equal(f.creates, 1); assert.equal(f.tracks.length, 1);
  assert.equal(f.tracks[0].plays, 1); assert.equal(f.oscillators().length, 0, "No old synthesized background");
  f.sound.disable();
  assert.equal(f.tracks[0].paused, true); assert.equal(f.sound.effect("message"), false);
  assert.ok(f.oscillators().every(n => n.disconnected));
  f.sound.dispose(); assert.equal(f.context.state, "closed");
  assert.equal(f.tracks[0].released, true);
});
test("music, effects, mute and throttling are independent", async () => {
  const f = fixture({ music: false });
  await f.sound.enable(); assert.equal(f.oscillators().length, 0);
  assert.equal(f.sound.effect("gift"), true); assert.equal(f.oscillators().length, 6);
  assert.equal(f.sound.effect("gift"), false);
  assert.equal(f.sound.effect("message"), true); assert.equal(f.oscillators().length, 8);
  assert.equal(f.sound.effect("message"), false);
  f.context.currentTime = 3; assert.equal(f.sound.effect("message"), true);
  f.sound.update({ effects: false }); assert.equal(f.sound.effect("gift"), false);
  f.sound.update({ music: true, volume: 0.2, identity: "not persisted" });
  assert.equal(f.tracks[0].paused, false);
  assert.deepEqual(f.saved.at(-1), { music: true, effects: false, volume: 0.2 });
  f.sound.dispose();
});
test("hidden pages stop music and effects and resume without replaying notifications", async () => {
  const f = fixture(); await f.sound.enable();
  f.tracks[0].currentTime = 12;
  f.hide(true); assert.equal(f.tracks[0].paused, true); assert.equal(f.sound.effect("message"), false);
  f.hide(false); await new Promise(resolve => setImmediate(resolve));
  assert.equal(f.tracks[0].paused, false); assert.equal(f.tracks[0].currentTime, 12);
  f.sound.dispose(); assert.equal(f.tracks[0].paused, true);
  assert.equal(await f.sound.enable(), false);
});
test("unavailable audio gracefully refuses enable", async () => {
  const sound = createSound({ contextFactory: () => { throw new Error("Unavailable"); } });
  assert.equal(await sound.enable(), false); assert.equal(sound.state().enabled, false);
  sound.dispose();
});
test("music decode failure preserves effects and does not retry on volume changes", async () => {
  const f = fixture(); await f.sound.enable();
  f.tracks[0].onerror();
  assert.equal(f.sound.state().musicError, true); assert.equal(f.tracks[0].paused, true);
  f.sound.update({ volume: 0.4 }); assert.equal(f.tracks[0].plays, 1);
  assert.equal(f.sound.effect("message"), true);
  f.sound.update({ music: false }); f.sound.update({ music: true });
  assert.equal(f.sound.state().musicError, false); assert.equal(f.tracks[0].plays, 2);
  f.sound.dispose();
});
const identity = { chainId: 56, address: "0x" + "a".repeat(40) };
const row = index => ({ index, kind: 1 });
test("incoming cues exclude initial history, duplicates, pagination, examples and other business objects", () => {
  const track = incomingTracker();
  const observe = data => track.observe({ identity, total: 3, items: [row(0), row(1), row(2)], ...data });
  assert.equal(observe({}), 0);
  assert.equal(observe({ total: 4, items: [row(2), row(3), row(3)] }), 1);
  assert.equal(observe({ total: 4, items: [row(3)] }), 0);
  assert.equal(observe({ total: 5, items: [row(4)], older: true }), 0);
  assert.equal(observe({ total: 6, items: [row(4), { index: 5, kind: 20 }] }), 1);
  assert.equal(observe({ total: 7, items: [{ ...row(6), example: true }] }), 0);
  assert.equal(observe({ total: 8, items: [row(7)], acked: 8 }), 0);
  assert.equal(observe({ total: 9, items: [row(8)], testOnly: true }), 0);
  track.reset(); assert.equal(observe({ total: 9, items: [row(8)] }), 0);
  assert.equal(observe({ total: 10, items: [row(9)], identity: { ...identity, address: "0x" + "b".repeat(40) } }), 0);
  assert.equal(observe({ total: 11, items: [row(10)], live: false }), 0);
});
test("out-of-order mailbox reads never lower the arrival watermark", () => {
  const track = incomingTracker();
  const observe = (total, items) => track.observe({ identity, total, items });
  assert.equal(observe(5, [row(4)]), 0);
  assert.equal(observe(3, [row(2)]), 0);
  assert.equal(observe(6, [row(3), row(4), row(5)]), 1);
});
