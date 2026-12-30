import {parseTrack} from './scanner.js'

const clean = value => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')
const themes = {
  liebe:/love|lieb|amor|amour|heart|herz|kiss|romance|romantic|valentine/,
  sommer:/summer|sunshine|sommer|beach|sunny|sonne|tropical|sunset|playa|ocean|hawaii|surf/,
  party:/party|dance|danc[ei]|disco|fiesta|club|tanz|edm|funk|reggaeton/,
  nacht:/nacht|night|moon|mond|stars|dream|nocturne/,
  weihnachten:/weihnacht|christmas|santa|jingle bells|feliz navidad|xmas/
}
export const genres = {
  'Ami-Rap & Trap':/ami-rap|\btrap\b/, 'Deutschrap':/deutschrap|german (hip.hop|rap)/, 'US-Rap':/us-rap|american hip.hop/,
  'Pop':/pop/, 'Rock':/rock|punk|grunge/, 'Hip-Hop & Rap':/hip[- ]?hop|rap\b|trap\b/,
  'Dance & Elektro':/dance|house|electro|edm|techno|trance|dubstep/,
  'R&B & Soul':/r&b|rhythm and blues|soul/, 'Disco & Funk':/disco|funk/,
  'Country':/country/,'Metal':/metal/,'Reggae':/reggae|ska\b/, 'Latin':/latin|reggaeton|salsa/,
  'Jazz & Blues':/jazz|blues/,'Folk':/folk/,'Indie':/indie/,'Schlager':/schlager/
}
export function matches(t,{from,to,theme,genre}) {
  if ((from && t.year<from)||(to && t.year>to)) return false
  if (genre && !genres[genre].test(clean(t.genre))) return false
  const key=clean(theme.trim())
  if(!key)return true
  const text=clean([t.title,t.artist,t.genre].join(' '))
  return text.includes(key) || (Object.hasOwn(themes,key) && themes[key].test(text))
}

export function shuffle(pool,last) {
  const deck=[...pool]
  for(let i=deck.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1))
    ;[deck[i],deck[j]]=[deck[j],deck[i]]
  }
  if(deck.length>1 && deck[0].id===last) [deck[0],deck[1]]=[deck[1],deck[0]]
  return deck
}

// Read quoted CSV fields including commas in artist names and doubled quotes.
export function parseList(text) {
  const first=text.split(/\r?\n/,1)[0]
  const sep=[';',',','\t'].sort((a,b)=>first.split(b).length-first.split(a).length)[0]
  const rows=[]
  let row=[],field='',quoted=false
  for(let i=0;i<text.length;i++) {
    const c=text[i]
    if(c==='"') {
      if(quoted && text[i+1]==='"') {field+='"';i++}
      else quoted=!quoted
    } else if(!quoted && (c===sep||c==='\n')) {
      row.push(field.trim());field=''
      if(c==='\n'){rows.push(row);row=[]}
    } else field+=c
  }
  if(quoted) throw Error('Bitte prüfe die Anführungszeichen in der CSV-Datei.')
  if(row.length||field.trim()) rows.push([...row,field.trim()])
  const headers=(rows.shift()||[]).map(h=>clean(h).replace(/[^a-z]/g,''))
  const find=keys=>headers.findIndex(h=>keys.includes(h))
  const indexes=[
    find(['link','url','trackuri','trackurl','spotifyuri','spotifyurl','spotifytrackuri','uri','trackid','spotifyid','id']),
    find(['trackname','titel','title','song','name','songname']),
    find(['artistnames','artistname','artist','artists','interpret','kunstler','interpreten']),
    find(['jahr','year','releasedate','releaseyear','erscheinungsjahr','veroffentlichungsdatum']),
    find(['genre','genres'])
  ]
  if(indexes.slice(0,4).includes(-1)) throw Error('Spalten fehlen. Bitte nutze Link, Titel, Interpret und Jahr wie im Beispiel.')
  const list=new Map()
  let skipped=0
  for(const r of rows) {
    if(!r.some(Boolean))continue
    const [url,title,artist,date,genre]=indexes.map(i=>r[i]||'')
    const id=parseTrack(url)||parseTrack('spotify:track:'+url)
    const year=Number(date.match(/\b\d{4}\b/)?.[0])
    if(!id||!title||!artist||!year||list.has(id)){skipped++;continue}
    list.set(id,{id,title,artist,year,genre})
  }
  return {tracks:[...list.values()],skipped}
}
