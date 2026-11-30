import { createIcons, Volume2, VolumeX, Music2, Bell, X } from "lucide";
import { createSound, BACKGROUND_TRACK } from "./sound.mjs";

export function mountSoundControls(host, { en = false, toast = () => {} } = {}) {
  const t = (zh, english) => en ? english : zh;
  const key = "parley-sound-preferences-v1";
  let preferences;
  try { preferences = JSON.parse(localStorage.getItem(key)); } catch { /* Optional preferences only. */ }
  const wrap = document.createElement("div"); wrap.className = "sound-control";
  wrap.innerHTML = `<button type="button" class="tool-button sound-toggle" aria-expanded="false" aria-controls="sound-panel"></button>
    <section id="sound-panel" class="sound-panel" hidden aria-labelledby="sound-title">
      <div class="sound-heading"><div><small>PARLEY / SOUND</small><h2 id="sound-title">${t("让往来，有回响。", "A little resonance.")}</h2></div>
      <button type="button" class="tool-button sound-close" title="${t("关闭", "Close")}" aria-label="${t("关闭", "Close")}"><i data-sound-icon="x"></i></button></div>
      <label class="sound-row sound-master"><span>${t("开启声音", "Enable sound")}</span><input type="checkbox" role="switch" data-sound="enabled"></label>
      <label class="sound-row"><span><i data-sound-icon="music-2"></i>${t("背景音乐", "Background music")}</span><input type="checkbox" role="switch" data-sound="music"></label>
      <label class="sound-row"><span><i data-sound-icon="bell"></i>${t("红包与私信音效", "Gift & message sounds")}</span><input type="checkbox" role="switch" data-sound="effects"></label>
      <label class="sound-volume" for="sound-volume"><span>${t("音量", "Volume")}</span><output for="sound-volume"></output></label>
      <input id="sound-volume" type="range" min="0" max="100" step="1" aria-label="${t("音量", "Volume")}">
      <p class="sound-status" role="status"></p>
      <a class="sound-credit" href="/audio-credits.txt" target="_blank" rel="noopener">${BACKGROUND_TRACK.title}<br>${BACKGROUND_TRACK.artist} · CC0</a>
    </section>`;
  host.prepend(wrap);
  const toggle = wrap.querySelector(".sound-toggle"), panel = wrap.querySelector(".sound-panel");
  const master = wrap.querySelector('[data-sound="enabled"]'), volume = wrap.querySelector("#sound-volume");
  const paint = state => {
    const title = t("声音与音乐", "Sound & music");
    toggle.title = title; toggle.setAttribute("aria-label", title);
    toggle.dataset.playing = String(state.running && (state.music || state.effects) && state.volume > 0);
    toggle.innerHTML = `<i data-sound-icon="${state.enabled ? "volume-2" : "volume-x"}"></i>`;
    for (const input of wrap.querySelectorAll("[data-sound]")) input.checked = state[input.dataset.sound];
    volume.value = String(Math.round(state.volume * 100));
    wrap.querySelector("output").textContent = `${volume.value}%`;
    wrap.querySelector(".sound-status").textContent = !state.supported
      ? t("此浏览器暂不支持音频。", "Audio is unavailable in this browser.")
      : state.enabled && state.music && state.musicError
        ? t("音乐暂不可用，音效仍可使用", "Music unavailable. Effects remain available.")
        : state.enabled ? t("声音已开启", "Sound on") : t("声音已关闭", "Sound off");
    master.disabled = !state.supported;
    createIcons({ icons: { Volume2, VolumeX, Music2, Bell, X }, nameAttr: "data-sound-icon",
      attrs: { class: "icon", "aria-hidden": "true" } });
    wrap.querySelectorAll("svg").forEach(svg => { svg.removeAttribute("data-sound-icon"); svg.removeAttribute("data-lucide"); });
  };
  const sound = createSound({ preferences, changed: paint,
    save: value => localStorage.setItem(key, JSON.stringify(value)) });
  paint(sound.state());
  const close = () => { panel.hidden = true; toggle.setAttribute("aria-expanded", "false"); };
  toggle.onclick = () => {
    panel.hidden = !panel.hidden;
    toggle.setAttribute("aria-expanded", String(!panel.hidden));
  };
  wrap.querySelector(".sound-close").onclick = () => { close(); toggle.focus(); };
  master.onchange = async () => {
    if (master.checked) {
      master.disabled = true;
      if (!await sound.enable()) toast(t("无法开启声音，请再点击重试。", "Could not start audio. Please try again."));
      master.disabled = !sound.state().supported;
    } else sound.disable();
  };
  for (const field of ["music", "effects"])
    wrap.querySelector(`[data-sound="${field}"]`).onchange = event => sound.update({ [field]: event.target.checked });
  volume.oninput = () => sound.update({ volume: Number(volume.value) / 100 });
  const outside = event => { if (!wrap.contains(event.target)) close(); };
  const escape = event => { if (event.key === "Escape" && !panel.hidden) { close(); toggle.focus(); } };
  const visibility = () => sound.visibility();
  document.addEventListener("pointerdown", outside);
  document.addEventListener("keydown", escape);
  document.addEventListener("visibilitychange", visibility);
  // Returning from the back/forward cache starts silent, just like a fresh page.
  addEventListener("pagehide", () => { sound.disable(); close(); });
  return sound;
}
