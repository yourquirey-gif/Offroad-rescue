const shell = document.querySelector("#game-shell");
const intro = document.querySelector(".intro-panel");
const lobby = document.querySelector("#lobby");
const title = document.querySelector("#panel-title");
const content = document.querySelector("#panel-content");
const navButtons = [...document.querySelectorAll("[data-screen]")];

const screens = {
  home: { title: "YOUR NEXT RESCUE STARTS HERE", html: `<p class="panel-lead">THE WILDERNESS IS CALLING.</p><p class="panel-copy">Take the wheel, answer distress calls and bring every stranded survivor home.</p><button class="primary-action" data-action="start">START OPERATION <span>↗</span></button><div class="home-meta"><span><i></i> PINEWOOD VALLEY</span><span>FIELD BASE · 06:40 AM</span></div>` },
  garage: { title: "VEHICLE GARAGE", html: `<p class="panel-lead">YOUR RESCUE FLEET</p><div class="vehicle-card selected"><span class="vehicle-icon">▰</span><div><strong>TRAIL SCOUT</strong><small>CLASS I · ALL-TERRAIN 4×4</small></div><b>SELECTED</b></div><div class="vehicle-card locked"><span class="vehicle-icon">▰</span><div><strong>MOUNTAIN DEFENDER</strong><small>CLASS II · HEAVY DUTY</small></div><b>LOCKED</b></div><div class="vehicle-card locked"><span class="vehicle-icon">▰</span><div><strong>RESCUE TITAN</strong><small>CLASS III · HEAVY RESCUE</small></div><b>LOCKED</b></div><p class="panel-note">Additional vehicles and upgrades unlock through career progression.</p>` },
  missions: { title: "MISSION SELECT", html: `<p class="panel-lead">PINEWOOD VALLEY · REGION 01</p><div class="mission-card"><span>01</span><div><strong>FIRST RESPONSE</strong><small>Locate a stranded hiker near the forest trail.</small></div><b>COMING SOON</b></div><div class="mission-card dim"><span>02</span><div><strong>THE MUDDY PASS</strong><small>Recover a vehicle trapped in deep mud.</small></div><b>LOCKED</b></div><div class="mission-card dim"><span>03</span><div><strong>AFTER THE STORM</strong><small>Reach a remote shelter after heavy rainfall.</small></div><b>LOCKED</b></div><p class="panel-note">Mission gameplay is scheduled for a later development phase.</p>` },
  settings: { title: "GAME SETTINGS", html: `<p class="panel-lead">CONFIGURE YOUR FIELD EXPERIENCE</p><div class="setting-row"><span>GRAPHICS QUALITY</span><select aria-label="Graphics quality"><option>High</option><option>Medium</option><option>Low</option></select></div><div class="setting-row"><span>GRAPHICS QUALITY</span><select aria-label="Graphics quality" data-setting="graphics"><option value="high">High</option><option value="medium">Medium</option><option value="low">Low · Mobile</option></select></div><div class="setting-row"><span>CAMERA ROTATION</span><select aria-label="Camera rotation sensitivity" data-setting="camera"><option value="standard">Standard</option><option value="slow">Slow</option></select></div><div class="setting-row"><span>AMBIENT AUDIO</span><b class="setting-soon">COMING SOON</b></div><p class="panel-note">Graphics and camera settings apply immediately. Audio options will activate when the sound system is added.</p>` }
};

function showScreen(name) {
  const screen = screens[name] || screens.home;
  title.textContent = screen.title;
  content.innerHTML = screen.html;
  navButtons.forEach(button => button.classList.toggle("active", button.dataset.screen === name));
  lobby.dataset.currentScreen = name;
  const focusByScreen = {
    home: {target:[0,1.2,4], radius:19},
    garage: {target:[0,1.25,8], radius:11},
    missions: {target:[0,1.5,-10], radius:23},
    settings: {target:[0,1.2,4], radius:19}
  };
  window.dispatchEvent(new CustomEvent('lobby-camera-focus', {detail:focusByScreen[name] || focusByScreen.home}));
}
function openLobby() {
  intro.classList.add("is-hidden");
  lobby.classList.add("visible");
  showScreen("home");
}
navButtons.forEach(button => button.addEventListener("click", () => showScreen(button.dataset.screen)));
content.addEventListener("change", event => {
  const setting = event.target.dataset.setting;
  if (setting === "graphics") window.dispatchEvent(new CustomEvent("offroad-graphics-quality", {detail:{quality:event.target.value}}));
  if (setting === "camera") window.dispatchEvent(new CustomEvent("offroad-camera-sensitivity", {detail:{value:event.target.value}}));
});
content.addEventListener('click', event => {
  if (event.target.closest('[data-action="start"]')) { showScreen('missions'); return; }
  const card = event.target.closest('.vehicle-card');
  if (card && !card.classList.contains('locked')) {
    content.querySelectorAll('.vehicle-card').forEach(item => item.classList.remove('selected'));
    card.classList.add('selected');
    window.dispatchEvent(new CustomEvent('lobby-camera-focus', {detail:{target:[0,1.25,8],radius:10}}));
  }
});
document.querySelector("#quit-game").addEventListener("click", () => {
  title.textContent = "OPERATION STANDBY";
  content.innerHTML = '<p class="panel-copy">You can close this browser tab to leave the game. Your rescue team will be waiting here.</p>';
});
window.addEventListener("offroad-scene-ready", () => window.setTimeout(openLobby, 700));
