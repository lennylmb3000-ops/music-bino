import {scanner,parseTrack} from './scanner.js'
const $ = id => document.getElementById(id)
const video = document.querySelector('video')
const invalid = 'Kein Spotify-Track. Bitte prüfe die Karte oder den Link.'
const errors = {
  NotAllowedError:'Kamerazugriff gesperrt. Erlaube die Kamera in den Website-Einstellungen und versuche es erneut.',
  NotFoundError:'Keine Kamera gefunden. Du kannst einen Link eingeben.',
  unsupported:'Die Kamera benötigt HTTPS oder localhost und einen aktuellen Browser.',
  ended:'Kamera unterbrochen. Bitte erneut starten.',
  decode:'QR-Erkennung nicht verfügbar. Bitte lade die Seite neu.'
}
let mode, resume = false, warning
const camera = scanner(video,ready,name => {
  if (name === 'invalid') {
    message(invalid)
    clearTimeout(warning)
    warning = setTimeout(() => { if (mode === 'live') message('') },2500)
  } else {
    render('idle')
    message(errors[name] || 'Kamera nicht verfügbar. Schließe andere Kamera-Apps und versuche es erneut.')
  }
})
function message(value) {
  $('message').textContent = value
  $('message').hidden = !value
}
function render(state) {
  mode = state
  const done = state === 'done'
  const live = state === 'live'
  $('heading').textContent = done ? 'Karte erkannt' : 'Karte scannen'
  $('hint').textContent = done ? 'Spotify kann den Songtitel anzeigen.' : 'Halte den QR-Code in den Rahmen.'
  $('status').textContent = {idle:'Bereit zum Scannen',wait:'Kamera wird gestartet',live:'Scanner aktiv',done:'Tracklink erkannt'}[mode]
  $('start').hidden = done
  $('start').innerHTML = live || state === 'wait' ? 'Kamera stoppen' : '<svg><use href="#scan"/></svg>Kamera starten'
  $('manual').hidden = done
  $('open').hidden = $('nextCard').hidden = !done
  $('art').hidden = live
  $('beam').hidden = !live
  if (!done) $('open').removeAttribute('href')
  network()
}
function network() {
  $('offline').textContent = navigator.onLine ? 'Die Kamera verarbeitet Bilder nur auf diesem Gerät.' : 'Offline. Die lokale Erkennung funktioniert weiterhin.'
  message(!navigator.onLine && mode === 'done' ? 'Offline. Verbinde dich vor dem Öffnen mit dem Internet.' : '')
}
function ready(id) {
  resume = false
  $('open').href = 'https://open.spotify.com/track/' + id
  render('done')
}
async function scan() {
  resume = false
  render('wait')
  if (await camera.start() && mode === 'wait') render('live')
}
function suspend() {
  if (mode !== 'live' && mode !== 'wait') return
  camera.stop()
  resume = true
  render('idle')
}
function restore() {
  if (resume && !document.hidden && !document.querySelector('dialog[open]')) scan()
}
$('start').onclick = () => {
  if (mode === 'idle') return scan()
  suspend()
  resume = false
}
$('open').onclick = () => { $('hint').textContent = 'Vor der nächsten Karte in Spotify pausieren.' }
$('nextCard').onclick = scan
for (const [button,dialog] of [['settings','prefs'],['manual','entry']]) {
  $(button).onclick = () => { suspend(); $(dialog).showModal() }
  $(dialog).onclose = restore
}
$('prefs').querySelector('button').onclick = () => $('prefs').close()
function closeForm() {
  $('invalid').textContent = $('link').value = ''
  $('entry').close()
}
$('cancel').onclick = $('entry').oncancel = closeForm
document.querySelector('form').onsubmit = e => {
  e.preventDefault()
  const id = parseTrack($('link').value)
  if (!id) { $('invalid').textContent = invalid; return }
  ready(id)
  closeForm()
}
window.addEventListener('offline',network)
window.addEventListener('online',network)
document.addEventListener('visibilitychange',() => document.hidden ? suspend() : restore())
window.addEventListener('pagehide',suspend)
window.addEventListener('pageshow',restore)
let auto = matchMedia('(pointer:coarse)').matches
try { auto = JSON.parse(localStorage.getItem('auto')) ?? auto } catch {}
$('auto').checked = auto
$('auto').onchange = () => {
  try { localStorage.setItem('auto',JSON.stringify($('auto').checked)) }
  catch { message('Einstellung konnte nicht gespeichert werden.') }
}
render('idle')
if (auto) { resume = true; restore() }
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./service-worker.js').catch(() => message('Offline-Installation fehlgeschlagen. Bitte online neu laden.'))
