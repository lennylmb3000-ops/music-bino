export function parseTrack(raw) {
  const value = raw.trim()
  const match = /^(?:spotify:track:([a-zA-Z0-9]{22})|https:\/\/open\.spotify\.com\/(?:intl-[a-zA-Z]{2}\/)?track\/([a-zA-Z0-9]{22})\/?(?:[?#][^\s]*)?)$/.exec(value)
  return match ? match[1] || match[2] : null
}

export function scanner(video, found, error) {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d', {willReadFrequently:true})
  let session = 0, timer
  function stop() {
    session++
    clearTimeout(timer)
    video.srcObject?.getTracks().forEach(t => t.stop())
    video.srcObject = null
    video.hidden = true
  }
  async function start() {
    stop()
    const current = session
    const fail = name => {
      if (session !== current) return
      stop()
      error(name)
    }
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      fail('unsupported')
      return false
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video:{facingMode:{ideal:'environment'}, width:{ideal:1280},height:{ideal:960}},audio:false
      })
      if (current !== session) {
        stream.getTracks().forEach(t => t.stop())
        return false
      }
      video.srcObject = stream
      stream.getVideoTracks()[0].onended = () => fail('ended')
      video.hidden = false
      await video.play()
      if (current !== session) return false
      function read() {
        if (session !== current) return
        try {
          if (video.readyState >= 2 && video.videoWidth) {
            // Only decode a centered square within the visible preview.
            const side = Math.min(video.videoWidth,video.videoHeight,
              video.videoWidth * video.clientHeight / video.clientWidth,
              video.videoHeight * video.clientWidth / video.clientHeight)
            const size = Math.min(800,Math.round(side))
            if (canvas.width !== size) canvas.width = canvas.height = size
            ctx.drawImage(video,(video.videoWidth-side)/2,(video.videoHeight-side)/2,side,side,0,0,size,size)
            const code = window.jsQR(ctx.getImageData(0,0,size,size).data,size,size)
            if (code) {
              const id = parseTrack(code.data)
              if (id) {
                stop()
                found(id)
                return
              }
              error('invalid')
            }
          }
          timer = setTimeout(read,150)
        } catch { fail('decode') }
      }
      timer = setTimeout(read,100)
      return true
    } catch (e) {
      fail(e.name)
      return false
    }
  }
  return {start,stop}
}
