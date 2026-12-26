import L from 'leaflet'
import { useEffect, useRef } from 'react'
import type { Place } from './types'

/** We show towns, not houses, so the map stops zooming here. */
const MAX_ZOOM = 13

export default function MapView(props: { places: Place[]; selected: string | null; onSelect: (id: string) => void }) {
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const markers = useRef(new Map<string, L.Marker>())
  const onSelect = useRef(props.onSelect)
  useEffect(() => {
    onSelect.current = props.onSelect
  })

  useEffect(() => {
    const m = L.map(box.current!, { maxZoom: MAX_ZOOM, minZoom: 4, scrollWheelZoom: false }).setView([21.5, 77], 6)
    m.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>')
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: MAX_ZOOM,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
    }).addTo(m)
    map.current = m
    const known = markers.current
    // The map must be told when its box changes size, such as when a phone is turned.
    const watch = new ResizeObserver(() => m.invalidateSize())
    watch.observe(box.current!)
    return () => {
      watch.disconnect()
      m.remove()
      known.clear()
    }
  }, [])

  // Keep one marker per place, so they stay put while the ranks change.
  useEffect(() => {
    const m = map.current!
    const now = new Set(props.places.map((p) => p.place_id))
    for (const [id, marker] of markers.current) {
      if (!now.has(id)) {
        marker.remove()
        markers.current.delete(id)
      }
    }
    props.places.forEach((p, i) => {
      const chosen = p.place_id === props.selected
      const icon = L.divIcon({
        className: `pin ${i === 0 ? 'first' : ''} ${chosen ? 'chosen' : ''}`,
        html: `<span>${i + 1}</span>`,
        iconSize: [30, 34],
        iconAnchor: [15, 34],
      })
      let marker = markers.current.get(p.place_id)
      if (!marker) {
        marker = L.marker([p.lat, p.lon], { icon, keyboard: true })
        marker.on('click', () => onSelect.current(p.place_id))
        marker.addTo(m)
        markers.current.set(p.place_id, marker)
      }
      const label = `Possible match ${i + 1}: ${p.name}`
      marker.options.title = marker.options.alt = label
      marker.setIcon(icon)
      marker.setZIndexOffset(chosen ? 1000 : 100 - i)
    })
  }, [props.places, props.selected])

  // Show all ten when the set of places changes.
  const set = props.places.map((p) => p.place_id).sort().join()
  const places = useRef(props.places)
  useEffect(() => {
    places.current = props.places
  })
  useEffect(() => {
    if (places.current.length)
      map.current!.fitBounds(L.latLngBounds(places.current.map((p) => [p.lat, p.lon])), { padding: [40, 40], maxZoom: 10 })
  }, [set])

  useEffect(() => {
    const p = places.current.find((x) => x.place_id === props.selected)
    if (!p) return
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    map.current!.flyTo([p.lat, p.lon], 11, { animate: !still, duration: 0.8 })
  }, [props.selected])

  return <div ref={box} className="map" role="region" aria-label="Map of possible matches" />
}
