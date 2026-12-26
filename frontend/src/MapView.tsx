import { LngLatBounds, Map as GlMap, Marker, setWorkerUrl, type StyleSpecification } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useEffect, useRef, useState } from 'react'
import Icon from './Icon'
import type { Place } from './types'

setWorkerUrl(workerUrl)

/** We show towns, not houses. The satellite picture is about 10 metres per pixel, so it cannot show them either. */
const MAX_ZOOM = 13

const NAME = ['coalesce', ['get', 'name:en'], ['get', 'name:latin'], ['get', 'name']]

const STYLE = {
  version: 8,
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: {
    satellite: {
      type: 'raster',
      tiles: ['https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg'],
      tileSize: 256,
      maxzoom: 13,
    },
    relief: {
      type: 'raster-dem',
      tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
      encoding: 'terrarium',
      tileSize: 256,
      maxzoom: 12,
    },
    labels: {
      type: 'vector',
      url: 'https://tiles.openfreemap.org/planet',
    },
  },
  terrain: { source: 'relief', exaggeration: 1.8 },
  sky: {
    'sky-color': '#a9c4c8',
    'horizon-color': '#dbe5e2',
    'fog-color': '#c3d3d0',
    'sky-horizon-blend': 0.6,
    'horizon-fog-blend': 0.7,
    'fog-ground-blend': 0.75,
  },
  layers: [
    { id: 'ground', type: 'background', paint: { 'background-color': '#10241e' } },
    {
      id: 'satellite',
      type: 'raster',
      source: 'satellite',
      paint: { 'raster-saturation': -0.35, 'raster-contrast': 0.1, 'raster-brightness-max': 0.72 },
    },
    // A wash of green, so dry-season brown reads as land and not as desert.
    { id: 'wash', type: 'background', paint: { 'background-color': '#4d7a1c', 'background-opacity': 0.42 } },
    {
      id: 'hills',
      type: 'hillshade',
      source: 'relief',
      paint: {
        'hillshade-exaggeration': 0.55,
        'hillshade-shadow-color': '#04110c',
        'hillshade-highlight-color': '#d9ec9c',
        'hillshade-accent-color': '#0d1f1a',
      },
    },
    { id: 'lakes', type: 'fill', source: 'labels', 'source-layer': 'water', paint: { 'fill-color': '#0c3a50', 'fill-opacity': 0.88 } },
    {
      id: 'water',
      type: 'line',
      source: 'labels',
      'source-layer': 'waterway',
      filter: ['==', ['get', 'class'], 'river'],
      paint: { 'line-color': '#4d9ab5', 'line-opacity': 0.55, 'line-width': ['interpolate', ['linear'], ['zoom'], 7, 0.7, 12, 2.5] },
    },
    {
      id: 'rail',
      type: 'line',
      source: 'labels',
      'source-layer': 'transportation',
      filter: ['==', ['get', 'class'], 'rail'],
      paint: {
        'line-color': '#fff4c2',
        'line-opacity': 0.8,
        'line-dasharray': [2, 1.6],
        'line-width': ['interpolate', ['linear'], ['zoom'], 7, 0.8, 12, 2.2],
      },
    },
    // The street map. Hidden until someone asks for it.
    { id: 'street-paper', type: 'background', layout: { visibility: 'none' }, paint: { 'background-color': '#f1efe8' } },
    {
      id: 'street-green',
      type: 'fill',
      source: 'labels',
      'source-layer': 'landcover',
      filter: ['in', ['get', 'class'], ['literal', ['wood', 'grass']]],
      layout: { visibility: 'none' },
      paint: { 'fill-color': '#cfdfba', 'fill-opacity': 0.75 },
    },
    {
      id: 'street-built',
      type: 'fill',
      source: 'labels',
      'source-layer': 'landuse',
      filter: ['==', ['get', 'class'], 'residential'],
      layout: { visibility: 'none' },
      paint: { 'fill-color': '#e2ddd3' },
    },
    { id: 'street-lakes', type: 'fill', source: 'labels', 'source-layer': 'water', layout: { visibility: 'none' }, paint: { 'fill-color': '#a9cbdc' } },
    {
      id: 'street-rivers',
      type: 'line',
      source: 'labels',
      'source-layer': 'waterway',
      layout: { visibility: 'none' },
      paint: { 'line-color': '#8fbcd2', 'line-width': ['interpolate', ['linear'], ['zoom'], 7, 0.7, 13, 2.5] },
    },
    ...['edge', 'road'].map((part) => ({
      id: `street-${part}`,
      type: 'line',
      source: 'labels',
      'source-layer': 'transportation',
      filter: ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor', 'service', 'track']]],
      layout: { visibility: 'none', 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': part === 'edge' ? '#b9b1a1' : ['match', ['get', 'class'], ['motorway', 'trunk'], '#f0b95c', 'primary', '#f8da8d', '#ffffff'],
        'line-width': ['interpolate', ['linear'], ['zoom'],
          5, ['match', ['get', 'class'], ['motorway', 'trunk'], 1, 0.4],
          9, ['match', ['get', 'class'], ['motorway', 'trunk'], 2.2, 'primary', 1.6, 1],
          13, ['match', ['get', 'class'], ['motorway', 'trunk'], 7, 'primary', 6, ['secondary', 'tertiary'], 4.5, 2.5]],
        ...(part === 'edge' && { 'line-gap-width': 0.5, 'line-opacity': 0.8 }),
      },
    })),
    {
      id: 'street-rail',
      type: 'line',
      source: 'labels',
      'source-layer': 'transportation',
      filter: ['==', ['get', 'class'], 'rail'],
      layout: { visibility: 'none' },
      paint: { 'line-color': '#6d6a75', 'line-dasharray': [3, 1.5], 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.8, 13, 2.2] },
    },
    {
      id: 'street-names',
      type: 'symbol',
      source: 'labels',
      'source-layer': 'transportation_name',
      minzoom: 10,
      layout: { visibility: 'none', 'symbol-placement': 'line', 'text-field': NAME, 'text-font': ['Noto Sans Regular'], 'text-size': 11 },
      paint: { 'text-color': '#5b574f', 'text-halo-color': '#ffffff', 'text-halo-width': 1.2 },
    },
    {
      id: 'towns',
      type: 'symbol',
      source: 'labels',
      'source-layer': 'place',
      filter: ['in', ['get', 'class'], ['literal', ['state', 'city', 'town', 'village']]],
      layout: {
        'text-field': NAME,
        'text-font': ['Noto Sans Regular'],
        'text-size': ['match', ['get', 'class'], 'state', 15, 'city', 14, 12],
        'symbol-sort-key': ['get', 'rank'],
      },
      paint: { 'text-color': '#f3efe2', 'text-halo-color': 'rgba(8,20,16,.85)', 'text-halo-width': 1.4 },
    },
  ],
} as unknown as StyleSpecification

/** Swap between the satellite picture and a flat street map. The pins and town names stay. */
function draw(m: GlMap, street: boolean) {
  for (const { id } of m.getStyle().layers) {
    if (id !== 'towns') m.setLayoutProperty(id, 'visibility', id.startsWith('street-') === street ? 'visible' : 'none')
  }
  m.setPaintProperty('towns', 'text-color', street ? '#2c2b30' : '#f3efe2')
  m.setPaintProperty('towns', 'text-halo-color', street ? '#ffffff' : 'rgba(8,20,16,.85)')
  m.setTerrain(street ? null : STYLE.terrain!)
}

/** Leave room for the panels that float over the map. */
const wide = () => matchMedia('(min-width: 56rem)').matches
function room() {
  return wide()
    ? { top: 130, bottom: 270, left: 170, right: 330 }
    : { top: 70, bottom: 30, left: 40, right: 40 }
}
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export default function MapView(props: {
  places: Place[]
  selected: string | null
  /** True when the person picked the place, so the map should go there. */
  visit: boolean
  onSelect: (id: string) => void
  onAll: () => void
}) {
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<GlMap | null>(null)
  const markers = useRef(new Map<string, Marker>())
  const latest = useRef(props)
  const [failed, setFailed] = useState(false)
  const [bearing, setBearing] = useState(-12)
  const [street, setStreet] = useState(false)
  const flat = useRef(false)
  useEffect(() => {
    latest.current = props
  })

  useEffect(() => {
    let m: GlMap
    try {
      m = new GlMap({
        container: box.current!,
        style: STYLE,
        center: [77, 21.5],
        zoom: 5.6,
        pitch: 50,
        bearing: -12,
        maxZoom: MAX_ZOOM,
        minZoom: 4,
        maxPitch: 70,
        cooperativeGestures: !wide(), // on a phone, one finger scrolls the page and two move the map
        attributionControl: false, // our own line below, so no panel can cover it
      })
    } catch {
      setFailed(true) // no WebGL: the list still works
      return
    }
    m.on('rotate', () => setBearing(m.getBearing()))
    map.current = m
    const known = markers.current
    return () => {
      m.remove()
      map.current = null
      known.clear()
    }
  }, [])

  function toggleStreet() {
    const m = map.current
    if (!m?.getLayer('towns')) return // the map is still starting
    flat.current = !street
    setStreet(!street)
    draw(m, !street)
    m.easeTo({ pitch: street ? 50 : 0, bearing: street ? -12 : 0, duration: still() ? 0 : 700 })
  }

  // Keep one marker per place, so they stay put while the ranks change.
  useEffect(() => {
    const m = map.current
    if (!m) return
    const now = new Set(props.places.map((p) => p.place_id))
    for (const [id, marker] of markers.current) {
      if (!now.has(id)) {
        marker.remove()
        markers.current.delete(id)
      }
    }
    props.places.forEach((p, i) => {
      let marker = markers.current.get(p.place_id)
      if (!marker) {
        const el = document.createElement('button')
        el.append(document.createElement('b'), document.createElement('span'))
        el.addEventListener('click', () => latest.current.onSelect(p.place_id))
        marker = new Marker({ element: el, anchor: 'bottom', opacityWhenCovered: '1' }).setLngLat([p.lon, p.lat]).addTo(m)
        markers.current.set(p.place_id, marker)
      }
      const el = marker.getElement()
      const chosen = p.place_id === props.selected
      el.classList.add('pin')
      el.classList.toggle('chosen', chosen)
      el.classList.toggle('named', chosen || i < 3)
      el.style.zIndex = String(chosen ? 50 : 20 - i)
      el.setAttribute('aria-label', `Possible match ${i + 1}: ${p.name}`)
      el.children[0].textContent = String(i + 1)
      el.children[1].textContent = p.name
    })
  }, [props.places, props.selected])

  // Show all ten when the set of places changes.
  const set = props.places.map((p) => p.place_id).sort().join()
  useEffect(() => {
    const { places } = latest.current
    if (!map.current || !places.length || props.visit) return
    const all = new LngLatBounds()
    places.forEach((p) => all.extend([p.lon, p.lat]))
    const view = map.current.cameraForBounds(all, { padding: room(), maxZoom: 10, bearing: flat.current ? 0 : -12 })
    // The tilt spreads places out near the bottom of the screen, so stand back a little.
    if (view) map.current.easeTo({ ...view, zoom: (view.zoom ?? 7) - 0.5, pitch: flat.current ? 0 : 50, duration: still() ? 0 : 2200 })
  }, [set, props.visit])

  useEffect(() => {
    const p = latest.current.places.find((x) => x.place_id === props.selected)
    if (!p || !props.visit || !map.current) return
    const { top, bottom, left, right } = room()
    map.current.flyTo({
      center: [p.lon, p.lat],
      zoom: 11.8,
      pitch: flat.current ? 0 : 62,
      bearing: flat.current ? 0 : 18,
      offset: [(left - right) / 2, (top - bottom) / 2],
      duration: still() ? 0 : 2400,
    })
  }, [props.selected, props.visit])

  return (
    <>
    <div className={`map torn ${street ? 'street' : ''}`}>
      <div ref={box} className="map-box" role="region" aria-label="Map of possible matches" />
    </div>
    <div className="compass">
      <button className="tint" aria-label="Zoom in" onClick={() => map.current?.zoomIn()}><Icon name="plus" /></button>
      <button className="tint north" aria-label="Turn the map to north" onClick={() => map.current?.easeTo({ bearing: 0 })}>
        <span style={{ transform: `rotate(${-bearing}deg)` }}>N</span>
      </button>
      <button className="tint" aria-label="Zoom out" onClick={() => map.current?.zoomOut()}><Icon name="minus" /></button>
    </div>
    <div className="holes" role="group" aria-label="Show on the map">
      <button className="tint" aria-pressed={!props.visit} onClick={props.onAll}>All ten</button>
      {props.places.slice(0, 3).map((p, i) => (
        <button key={p.place_id} className="tint" aria-pressed={props.visit && p.place_id === props.selected} aria-label={`Show ${p.name}`} onClick={() => props.onSelect(p.place_id)}>
          Place {i + 1}
        </button>
      ))}
      <button className="tint" aria-pressed={street} onClick={toggleStreet}>Street map</button>
    </div>
      <p className="credits">
        © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>,{' '}
        <a href="https://openfreemap.org">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/">OpenMapTiles</a>.{' '}
        <a href="https://cloudless.eox.at">EOxCloudless</a> by EOX (modified Copernicus Sentinel data 2016 &amp; 2017),{' '}
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.{' '}
        <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">Terrain Tiles</a>.
      </p>
      {failed && <p className="map-failed">The map cannot be shown on this device. The list still works.</p>}
    </>
  )
}
