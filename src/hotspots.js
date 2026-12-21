import clustersDbscan from '@turf/clusters-dbscan'
import distance from '@turf/distance'
import { point, featureCollection } from '@turf/helpers'

// Settings for what counts as a hotspot
export const HOTSPOT_RADIUS_KM = 0.5 // reports within 500 m of each other...
export const HOTSPOT_MIN_REPORTS = 3 // ...and at least 3 of them

// Groups reports that are close together into hotspots, using the DBSCAN
// clustering method from Turf.js. Returns the hotspots ranked by total urgency.
export function findHotspots(reports) {
  if (reports.length < HOTSPOT_MIN_REPORTS) return []

  // Turf works with GeoJSON points, which are written [longitude, latitude]
  const points = featureCollection(
    reports.map((report) => point([report.lng, report.lat], { report }))
  )
  const clustered = clustersDbscan(points, HOTSPOT_RADIUS_KM, {
    units: 'kilometers',
    minPoints: HOTSPOT_MIN_REPORTS,
  })

  // Put the reports of each cluster together
  const groups = new Map()
  for (const feature of clustered.features) {
    const id = feature.properties.cluster
    if (id === undefined) continue // "noise": a report with no close neighbours
    if (!groups.has(id)) groups.set(id, [])
    groups.get(id).push(feature.properties.report)
  }

  // Work out the centre, size and score of each hotspot
  const hotspots = [...groups.values()].map((group) => {
    const lat = group.reduce((sum, r) => sum + r.lat, 0) / group.length
    const lng = group.reduce((sum, r) => sum + r.lng, 0) / group.length
    const radiusKm = Math.max(
      ...group.map((r) => distance([lng, lat], [r.lng, r.lat], { units: 'kilometers' }))
    )
    return {
      lat,
      lng,
      radiusMetres: Math.max(150, radiusKm * 1000 + 100), // a little padding so the ring covers every pin
      reports: group,
      totalUrgency: group.reduce((sum, r) => sum + r.urgency, 0),
      urgentCount: group.filter((r) => r.urgency >= 6).length,
    }
  })

  // Rank: highest total urgency first, then most reports
  return hotspots.sort(
    (a, b) => b.totalUrgency - a.totalUrgency || b.reports.length - a.reports.length
  )
}
