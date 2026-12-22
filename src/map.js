import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import '@fontsource-variable/fraunces'
import '@fontsource-variable/inter'
import './style.css'
import { supabase } from './supabase.js'
import { findHotspots } from './hotspots.js'

const status = document.querySelector('#map-status')
const urgentList = document.querySelector('#urgent-list')
const hotspotList = document.querySelector('#hotspot-list')

// The three numbers at the top of the dashboard
function setStat(id, value) {
  document.querySelector(id).textContent = value
}

// Labels for the 6 checklist signs
const SIGN_LABELS = {
  wound: 'Wound or bleeding',
  limping: 'Limping',
  very_thin: 'Very thin',
  drooling: 'Drooling or foaming',
  aggressive: 'Aggressive',
  staggering: 'Staggering',
}

// 1. Make the map, centred on Hyderabad
const map = L.map('map').setView([17.385, 78.4867], 12)

// 2. Add the map pictures (tiles) from OpenStreetMap
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '&copy; OpenStreetMap contributors',
}).addTo(map)

// Pick a pin colour from the urgency score
function colourFor(urgency) {
  if (urgency >= 6) return '#d64532' // red
  if (urgency >= 3) return '#e8912d' // orange
  return '#2f8a57' // green
}

function signsFor(report) {
  return Object.keys(SIGN_LABELS)
    .filter((key) => report[key])
    .map((key) => SIGN_LABELS[key])
}

// "3 hours ago", "2 days ago"...
function timeAgo(dateText) {
  const minutes = Math.round((Date.now() - new Date(dateText)) / 60000)
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 48) return `${hours} h ago`
  return `${Math.round(hours / 24)} days ago`
}

// Build the popup that opens when you click a pin.
// We use textContent (not innerHTML) for anything a reporter typed,
// so nobody can sneak code into the page through the notes box.
function popupFor(report) {
  const box = document.createElement('div')
  box.className = 'popup'

  if (report.photo_path) {
    const img = document.createElement('img')
    img.src = supabase.storage.from('dog-photos').getPublicUrl(report.photo_path).data.publicUrl
    img.alt = 'Reported dog'
    box.append(img)
  }

  const title = document.createElement('span')
  title.className = 'pill'
  title.style.background = colourFor(report.urgency)
  title.textContent = `Urgency ${report.urgency}`
  box.append(title)

  const signs = signsFor(report)
  const signsLine = document.createElement('p')
  signsLine.textContent = signs.length ? signs.join(', ') : 'No signs ticked'
  box.append(signsLine)

  if (report.notes) {
    const notes = document.createElement('p')
    notes.textContent = `“${report.notes}”`
    box.append(notes)
  }

  const when = document.createElement('small')
  when.textContent = new Date(report.created_at).toLocaleString()
  box.append(when)

  return box
}

// A list item that zooms to a place on the map when tapped
function listItem(text, subtext, colour, onClick) {
  const li = document.createElement('li')
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'list-item'
  button.style.borderLeftColor = colour
  const main = document.createElement('strong')
  main.textContent = text
  const sub = document.createElement('span')
  sub.textContent = subtext
  button.append(main, sub)
  button.addEventListener('click', onClick)
  li.append(button)
  return li
}

// 3. The urgent list: every report scoring 3 or more, highest first
function showUrgentList(reports, pinsById) {
  const urgent = reports
    .filter((r) => r.urgency >= 3)
    .sort((a, b) => b.urgency - a.urgency || new Date(b.created_at) - new Date(a.created_at))
    .slice(0, 20)

  urgentList.replaceChildren()
  if (urgent.length === 0) {
    urgentList.textContent = 'No urgent reports right now.'
    return
  }
  for (const report of urgent) {
    const signs = signsFor(report).join(', ')
    urgentList.append(
      listItem(`Urgency ${report.urgency} · ${timeAgo(report.created_at)}`, signs, colourFor(report.urgency), () => {
        map.flyTo([report.lat, report.lng], 17)
        pinsById.get(report.id).openPopup()
      })
    )
  }
}

// 4. Hotspots: rings on the map and a ranked list
function showHotspots(reports) {
  const hotspots = findHotspots(reports)
  setStat('#stat-hotspots', hotspots.length)

  hotspotList.replaceChildren()
  if (hotspots.length === 0) {
    hotspotList.textContent = 'No hotspots yet. A hotspot appears when 3 or more reports are within 500 m.'
    return
  }

  hotspots.forEach((spot, index) => {
    const ring = L.circle([spot.lat, spot.lng], {
      radius: spot.radiusMetres,
      color: '#7c5cd6',
      weight: 2,
      dashArray: '6 6',
      fillOpacity: 0.08,
    })
      .bindTooltip(`Hotspot ${index + 1}`)
      .addTo(map)

    hotspotList.append(
      listItem(
        `#${index + 1}: ${spot.reports.length} reports, ${spot.urgentCount} urgent`,
        `Total urgency ${spot.totalUrgency}`,
        '#7c5cd6',
        () => map.flyToBounds(ring.getBounds(), { padding: [20, 20] })
      )
    )
  })
}

// 5. Load every report from Supabase and draw everything
async function loadReports() {
  const { data: reports, error } = await supabase
    .from('reports')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    status.textContent = 'Could not load reports: ' + error.message
    return
  }

  status.textContent = `${reports.length} report(s) on the map`
  setStat('#stat-total', reports.length)
  setStat('#stat-urgent', reports.filter((r) => r.urgency >= 6).length)
  if (reports.length === 0) {
    setStat('#stat-hotspots', 0)
    urgentList.textContent = 'No reports yet.'
    hotspotList.textContent = 'No hotspots yet.'
    return
  }

  const pinsById = new Map()
  const pins = reports.map((report) => {
    const pin = L.circleMarker([report.lat, report.lng], {
      radius: 10,
      color: 'white',
      weight: 2,
      fillColor: colourFor(report.urgency),
      fillOpacity: 0.9,
    })
      .bindPopup(popupFor(report))
      .addTo(map)
    pinsById.set(report.id, pin)
    return pin
  })

  // Zoom the map so every pin fits on screen
  map.fitBounds(L.featureGroup(pins).getBounds(), { padding: [30, 30], maxZoom: 15 })

  showUrgentList(reports, pinsById)
  showHotspots(reports)
}

loadReports()
