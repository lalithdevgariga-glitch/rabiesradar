import '@fontsource-variable/fraunces'
import '@fontsource-variable/inter'
import './style.css'
import { supabase } from './supabase.js'
import { findHotspots } from './hotspots.js'

// Grab the parts of the page we need
const form = document.querySelector('#report-form')
const photoInput = document.querySelector('#photo')
const preview = document.querySelector('#preview')
const gpsBtn = document.querySelector('#gps-btn')
const gpsStatus = document.querySelector('#gps-status')
const submitBtn = document.querySelector('#submit-btn')
const message = document.querySelector('#message')
const photoPrompt = document.querySelector('#photo-prompt')

// Show a message under the Send button. kind is 'success', 'error' or ''
function showMessage(text, kind = '') {
  message.textContent = text
  message.className = `message ${kind}`
}

const SIGNS = ['wound', 'limping', 'very_thin', 'drooling', 'aggressive', 'staggering']
let coords = null // the location, once we have it

// Show the photo on the page after it is chosen
photoInput.addEventListener('change', () => {
  const file = photoInput.files[0]
  if (!file) return
  preview.src = URL.createObjectURL(file)
  preview.hidden = false
  photoPrompt.hidden = true
})

// Ask the phone for its location
gpsBtn.addEventListener('click', () => {
  gpsStatus.textContent = 'Finding you...'
  gpsStatus.className = 'status'
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      coords = { lat: pos.coords.latitude, lng: pos.coords.longitude }
      gpsStatus.textContent = `✅ Location found (accurate to about ${Math.round(pos.coords.accuracy)} m)`
      gpsStatus.className = 'status ok'
    },
    (err) => {
      gpsStatus.textContent = 'Could not get location: ' + err.message
      gpsStatus.className = 'status bad'
    },
    { enableHighAccuracy: true, timeout: 15000 }
  )
})

// Make the photo smaller (max 1280 px wide) and turn it into a JPEG.
// This keeps uploads fast and also removes hidden location data from the file.
async function shrinkPhoto(file) {
  const img = await createImageBitmap(file)
  const scale = Math.min(1, 1280 / Math.max(img.width, img.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(img.width * scale)
  canvas.height = Math.round(img.height * scale)
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.8))
}

// When "Send report" is pressed
form.addEventListener('submit', async (event) => {
  event.preventDefault() // stop the page from reloading

  if (!photoInput.files[0]) {
    showMessage('Please add a photo of the dog first.', 'error')
    return
  }
  if (!coords) {
    showMessage('Please tap "Use my location" first.', 'error')
    return
  }

  submitBtn.disabled = true
  showMessage('Sending...')

  try {
    // 1. Upload the photo to the dog-photos folder
    const photo = await shrinkPhoto(photoInput.files[0])
    const photoPath = `${crypto.randomUUID()}.jpg`
    const upload = await supabase.storage
      .from('dog-photos')
      .upload(photoPath, photo, { contentType: 'image/jpeg' })
    if (upload.error) throw upload.error

    // 2. Save the report row (the database works out the urgency itself)
    const report = {
      lat: coords.lat,
      lng: coords.lng,
      photo_path: photoPath,
      notes: document.querySelector('#notes').value.trim() || null,
    }
    for (const sign of SIGNS) {
      report[sign] = form.elements[sign].checked
    }
    const insert = await supabase.from('reports').insert(report)
    if (insert.error) throw insert.error

    // 3. Clear the form for the next report
    showMessage('Thank you! Your report is saved 🐾', 'success')
    loadLiveStats()
    form.reset()
    preview.hidden = true
    photoPrompt.hidden = false
    coords = null
    gpsStatus.textContent = 'Location not set yet'
    gpsStatus.className = 'status'
  } catch (error) {
    showMessage('Something went wrong: ' + error.message, 'error')
  } finally {
    submitBtn.disabled = false
  }
})

// ===== Live numbers at the top of the page =====
async function loadLiveStats() {
  const { data: reports, error } = await supabase
    .from('reports')
    .select('lat, lng, urgency')
  if (error) return // the page still works without the numbers
  document.querySelector('#live-total').textContent = reports.length
  document.querySelector('#live-urgent').textContent = reports.filter((r) => r.urgency >= 6).length
  document.querySelector('#live-hotspots').textContent = findHotspots(reports).length
}

loadLiveStats()
