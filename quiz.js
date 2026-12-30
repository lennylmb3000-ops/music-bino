import songs from './catalog.js'
import {genres,matches,parseList,shuffle} from './deck.js'
const $=id=>document.getElementById(id)
const form=document.querySelector('form')
let imported=[],pool=[],deck=[],index=0,loadId=0
const source=()=> $('source').value==='csv'?imported:$('source').value==='hits'?songs.filter(t=>t.hit):songs
function initSource(){
  $('importer').hidden=$('source').value!=='csv'
  const tracks=source()
  const years=tracks.map(t=>t.year)
  $('from').placeholder=years.length?Math.min(...years):'Jahr'
  $('to').placeholder=years.length?Math.max(...years):'Jahr'
  $('genre').replaceChildren(new Option('Alle Genres',''))
  for(const name of Object.keys(genres)) {
    if(tracks.some(t=>matches(t,{genre:name,theme:''}))) $('genre').add(new Option(name,name))
  }
  update()
}
function update(){
  const filters={from:Number($('from').value),to:Number($('to').value),theme:$('theme').value,genre:$('genre').value}
  pool=source().filter(t=>matches(t,filters))
  $('count').textContent=filters.to && filters.from>filters.to?'Zeitraum prüfen':pool.length===1?'1 Karte':pool.length?pool.length+' Karten':'Keine Treffer'
  $('play').disabled=!pool.length
  for(const b of $('tags').children) b.setAttribute('aria-pressed',String(b.textContent===filters.theme))
}
$('source').onchange=initSource
form.oninput=update
form.onreset=()=>{
  loadId++;imported=[];$('feedback').textContent=''
  setTimeout(initSource,0)
}
$('file').onchange=async()=>{
  const current=++loadId
  imported=[]
  initSource()
  const file=$('file').files[0]
  $('feedback').textContent=''
  if(!file)return
  try {
    if(file.size>5000000)throw Error('Bitte wähle eine CSV-Datei bis 5 MB.')
    const result=parseList(await file.text())
    if(current!==loadId)return
    imported=result.tracks
    $('feedback').textContent=imported.length+' geladen · '+result.skipped+' doppelt oder unvollständig'
  }catch(error){if(current===loadId)$('feedback').textContent=error.message}
  initSource()
}
$('tags').onclick=e=>{
  if(e.target.tagName!=='BUTTON')return
  $('theme').value=$('theme').value===e.target.textContent?'':e.target.textContent
  update()
}

function draw(url){
  const qr=window.qrcode(0,'M')
  qr.addData(url)
  qr.make()
  const canvas=document.querySelector('canvas'),n=qr.getModuleCount()
  canvas.width=canvas.height=(n+8)*12
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#fff'
  ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.fillStyle='#10091f'
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))ctx.fillRect((x+4)*12,(y+4)*12,12,12)
}
function show(answer){
  const song=deck[index]
  $('front').hidden=answer
  $('solution').hidden=!answer
  for(const field of ['title','artist','year']) $(field).textContent=answer?song[field]:''
  $('flip').textContent=answer?'QR-Code zeigen':'Karte umdrehen'
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
    $('card').animate([{transform:'perspective(900px) rotateY(-70deg)',opacity:.25},{transform:'none',opacity:1}],{duration:240,easing:'ease-out'})
}
function deal(){
  const url='https://open.spotify.com/track/'+deck[index].id
  draw(url)
  $('track').href=url
  $('progress').max=deck.length
  $('progress').value=index+1
  $('position').textContent='Karte '+(index+1)+' von '+deck.length
  $('next').textContent=index===deck.length-1?'Neue Runde mischen ↻':'Nächste Karte →'
  show(false)
}
form.onsubmit=e=>{
  e.preventDefault()
  update()
  if(!pool.length)return
  deck=shuffle(pool)
  index=0
  deal()
  $('setup').hidden=true
  $('game').hidden=false
  window.scrollTo(0,0)
}
$('next').onclick=()=>{
  if(index===deck.length-1) {
    deck=shuffle(pool,deck[index].id)
    index=0
  }else index++
  deal()
}
$('flip').onclick=()=>show($('solution').hidden)
$('back').onclick=()=>{
  $('game').hidden=true
  $('setup').hidden=false
  window.scrollTo(0,0)
}
initSource()
if('serviceWorker' in navigator)navigator.serviceWorker.register('./service-worker.js').catch(()=>{})
