import { Controller } from "stimulus"
import { setOptions, importLibrary } from "@googlemaps/js-api-loader"
import { MarkerClusterer, SuperClusterAlgorithm } from "@googlemaps/markerclusterer"
import L from "leaflet"
import "leaflet.markercluster"

import { getLocale, getURLParams, lang, trigger } from "../../js/utils"
import photoManager from "../../js/photo-manager"
import { appState } from "../../js/app"

const MAX_INDIVIDUAL_MARKERS = 999

export default class extends Controller {
  static get targets() {
    return ["map"]
  }

  connect() {
    this.markers = []
    this.groupMarkers = []
    this.markerTemplate = document.getElementById("mapmarker-template").content.firstElementChild
    this.boundLoad = this.load.bind(this)
    this.boundOnClusterClick = this.onClusterClick.bind(this)
    this.boundRenderClusterMarker = this.renderClusterMarker.bind(this)
    this.boundRenderLeafletClusterMarker = this.renderLeafletClusterMarker.bind(this)
  }

  async show() {
    this.element.classList.add("is-visible")
    await this.initMap()
  }

  async initMap() {
    if (this.map) return

    if (this.mapType === "google") {
      await this.initGoogleMap()
    } else {
      this.initOpenStreetMap()
    }
    if (!this.map) return

    // Both providers can initialize before their first viewport event fires.
    this.queueLoad()
    setTimeout(() => trigger("search:syncWithURL"), 20)
  }

  get mapType() {
    return this.element.dataset.mapType === "google" ? "google" : "openstreet"
  }

  getInitialView() {
    const params = getURLParams()
    const parseCenter = value => {
      const [lat, lng] = (value || "").split(",").map(Number)
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) return null
      return { lat, lng }
    }
    const defaultCenter = parseCenter(this.element.dataset.defaultCenter) || { lat: 47.4979, lng: 19.0402 }
    const parseZoom = value => {
      const zoom = Number(value)
      return Number.isInteger(zoom) && zoom >= 0 && zoom <= 22 ? zoom : null
    }
    const requestedZoom = parseZoom(params.gz)
    const defaultZoom = parseZoom(this.element.dataset.defaultZoom)
    return {
      center: parseCenter(params.gc) || defaultCenter,
      zoom: requestedZoom === null ? (defaultZoom === null ? 12 : defaultZoom) : requestedZoom,
    }
  }

  async initGoogleMap() {
    const key = this.element.dataset.googleMapsKey
    if (!key) {
      trigger("snackbar:show", { message: "Google Maps is not configured.", status: "error", autoHide: false })
      return
    }

    trigger("loader:show", { id: "loaderBase" })
    setOptions({ key, version: "weekly", language: getLocale() })

    const [maps, marker] = await Promise.all([importLibrary("maps"), importLibrary("marker")])
    this.maps = maps
    this.marker = marker

    const { center, zoom } = this.getInitialView()
    this.map = new maps.Map(this.mapTarget, {
      center,
      zoom,
      mapId: this.element.dataset.googleMapsId || undefined,
      colorScheme: appState("theme--light") ? "LIGHT" : "DARK",
    })

    this.clusterer = new MarkerClusterer({
      map: this.map,
      algorithm: new SuperClusterAlgorithm({ radius: 320, maxZoom: 22 }),
      renderer: { render: this.boundRenderClusterMarker },
    })
    this.clusterer.defaultOnClusterClick = this.clusterer.onClusterClick
    this.clusterer.onClusterClick = null
    this.map.addListener("idle", () => this.queueLoad())
    trigger("loader:hide", { id: "loaderBase" })
  }

  initOpenStreetMap() {
    const { center, zoom } = this.getInitialView()
    this.map = L.map(this.mapTarget).setView([center.lat, center.lng], zoom)
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxNativeZoom: 19,
      maxZoom: 22,
    }).addTo(this.map)

    this.clusterer = L.markerClusterGroup({
      maxClusterRadius: 320,
      iconCreateFunction: this.boundRenderLeafletClusterMarker,
    })
    this.map.addLayer(this.clusterer)
    this.map.on("moveend", () => this.queueLoad())
  }

  queueLoad() {
    clearTimeout(this.loadTimer)
    this.loadTimer = setTimeout(this.boundLoad, 200)
  }

  async load() {
    if (!this.map) return
    if (this.loading) {
      this.loadPending = true
      return
    }

    this.loading = true
    trigger("loader:show", { id: "loaderBase" })
    trigger("snackbar:hide")

    try {
      do {
        this.loadPending = false
        const bounds = this.map.getBounds()
        if (!bounds) return

        const params = getURLParams()
        const northEast = bounds.getNorthEast()
        const southWest = bounds.getSouthWest()
        params.gb = `${this.latitude(northEast).toFixed(4)},${this.longitude(southWest).toFixed(4)},${this.latitude(
          southWest
        ).toFixed(4)},${this.longitude(northEast).toFixed(4)}`
        params.gz = Math.round(this.map.getZoom()).toString()
        params.size = 0
        params.clustered = true
        params.disableAggregatedYears = true

        // The second request depends on the total from the clustered request.
        // eslint-disable-next-line no-await-in-loop
        let data = await photoManager.loadPhotoData(params, true)
        if (data.total <= MAX_INDIVIDUAL_MARKERS) {
          params.size = MAX_INDIVIDUAL_MARKERS
          params.clustered = false
          // eslint-disable-next-line no-await-in-loop
          data = await photoManager.loadPhotoData(params, true)
        }

        this.updateHistory(params)
        this.renderMarkers(data)

        if (data.total === 0) {
          trigger("snackbar:show", { message: lang("map").no_results, status: "error", autoHide: false })
        }
      } while (this.loadPending)
    } finally {
      this.loading = false
      trigger("loader:hide", { id: "loaderBase" })
      if (this.loadPending) this.load()
    }
  }

  renderMarkers(data) {
    this.clearMarkers()

    const markers =
      data.clusters && data.clusters.length
        ? data.clusters.map(cluster => this.createServerCluster(cluster))
        : data.items.map(item => this.createPhotoMarker(item))
    this.markers = markers
    if (this.mapType === "google") {
      this.clusterer.addMarkers(markers)
    } else {
      this.clusterer.addLayers(markers)
    }
  }

  clearMarkers() {
    if (this.mapType === "google") {
      this.clusterer.clearMarkers()
    } else {
      this.clusterer.clearLayers()
    }
    this.markers.forEach(marker => {
      if (this.mapType === "google") marker.map = null
    })
    this.groupMarkers.forEach(marker => {
      if (this.mapType === "google") marker.map = null
    })
    this.markers = []
    this.groupMarkers = []
  }

  createPhotoMarker(data) {
    const content = this.markerTemplate.cloneNode(true)
    content.data = data
    content.id = `marker-${data.mid}`

    if (this.mapType === "google") {
      return new this.marker.AdvancedMarkerElement({
        map: this.map,
        position: { lat: data.location.lat, lng: data.location.lon },
        content,
      })
    }

    const marker = L.marker([data.location.lat, data.location.lon], { icon: this.createLeafletIcon(content) })
    marker.data = data
    return marker
  }

  createServerCluster(data) {
    const content = this.markerTemplate.cloneNode(true)
    content.isESCluster = true
    content.data = data
    content.id = `marker-${data.key}`
    content.classList.add("is-multiple", "is-es-cluster")
    if (this.mapType === "google") content.addEventListener("click", this.boundOnClusterClick)

    if (this.mapType === "google") {
      return new this.marker.AdvancedMarkerElement({
        map: this.map,
        position: { lat: data.center.location.lat, lng: data.center.location.lon },
        content,
      })
    }

    const marker = L.marker([data.center.location.lat, data.center.location.lon], {
      icon: this.createLeafletIcon(content),
    })
    marker.data = data
    marker.isESCluster = true
    marker.on("click", () => this.fitGeotileBounds(data.key))
    return marker
  }

  renderClusterMarker(cluster) {
    const content = this.createClusterContent(cluster.markers, cluster)
    const marker = new this.marker.AdvancedMarkerElement({
      map: this.map,
      position: cluster.position,
      content,
      gmpClickable: true,
    })
    this.groupMarkers.push(marker)
    return marker
  }

  renderLeafletClusterMarker(cluster) {
    return this.createLeafletIcon(this.createClusterContent(cluster.getAllChildMarkers(), cluster))
  }

  createClusterContent(markers, cluster) {
    const data = []
    let counter = 0
    let containsESCluster = false

    markers.forEach(marker => {
      const markerData = this.mapType === "google" ? marker.content.data : marker.data
      const isESCluster = this.mapType === "google" ? marker.content.isESCluster : marker.isESCluster
      if (isESCluster) {
        data.push(markerData)
        counter += markerData.doc_count
        containsESCluster = true
      } else {
        data.push(markerData)
        counter += 1
      }
    })

    if (data[0].year) data.sort((a, b) => a.year - b.year)

    const content = this.markerTemplate.cloneNode(true)
    content.isGroup = true
    content.containsESCluster = containsESCluster
    content.data = data
    content.counter = counter
    content.id = `marker-${data[0].mid}-${data[data.length - 1].mid}-${data.length}`
    content.classList.add("is-multiple")
    content.cluster = cluster
    content.addEventListener("click", this.boundOnClusterClick)
    return content
  }

  createLeafletIcon(content) {
    return {
      options: { className: "" },
      createIcon: () => content,
      createShadow: () => null,
    }
  }

  onClusterClick(e) {
    if (!e.target.classList.contains("map-cluster-marker")) return

    const content = e.target.parentElement
    if (content.isESCluster) {
      this.fitGeotileBounds(content.data.key)
    } else if (content.isGroup && content.cluster) {
      if (content.mapMarker && content.mapMarker.showPreview()) {
        e.preventDefault()
        e.stopPropagation()
      } else if (this.mapType === "google") {
        this.clusterer.defaultOnClusterClick(e, content.cluster, this.map)
      }
    }
  }

  onMarkerPhotoSelected(e) {
    const photoData = e.detail && e.detail.photoData
    const photoId = e.detail && e.detail.photoId
    if (!photoData || !photoId) return

    const photo = photoData.find(item => item.mid.toString() === photoId.toString())
    if (!photo) return

    photoManager.selectPhotoById(photoId)
    trigger("photosThumbnail:select", { data: photo })
  }

  geotileToBounds(key) {
    const [zoom, x, y] = key.split("/").map(Number)
    const tileCount = 2 ** zoom
    const tileToLat = tileY => {
      const radians = Math.PI - (2 * Math.PI * tileY) / tileCount
      return (180 / Math.PI) * Math.atan(Math.sinh(radians))
    }

    return {
      west: (x / tileCount) * 360 - 180,
      east: ((x + 1) / tileCount) * 360 - 180,
      north: tileToLat(y),
      south: tileToLat(y + 1),
    }
  }

  fitGeotileBounds(key) {
    const bounds = this.geotileToBounds(key)
    if (this.mapType === "google") {
      this.map.fitBounds(bounds)
    } else {
      this.map.fitBounds([
        [bounds.south, bounds.west],
        [bounds.north, bounds.east],
      ])
    }
  }

  latitude(point) {
    return typeof point.lat === "function" ? point.lat() : point.lat
  }

  longitude(point) {
    return typeof point.lng === "function" ? point.lng() : point.lng
  }

  updateHistory(params) {
    const center = this.map.getCenter()
    const query = new URLSearchParams(params)
    query.delete("gb")
    query.delete("size")
    query.delete("clustered")
    query.delete("disableAggregatedYears")
    query.set("gc", `${this.latitude(center).toFixed(4)},${this.longitude(center).toFixed(4)}`)
    query.set("gz", Math.round(this.map.getZoom()).toString())
    const url = `/${getLocale()}/map/?${query.toString()}`
    if (window.location.pathname + window.location.search !== url) {
      window.history.pushState(null, null, url)
    }
  }

  onPopState() {
    if (!this.map) return
    const params = getURLParams()
    if (params.gc) {
      const [lat, lng] = params.gc.split(",").map(Number)
      if (this.mapType === "google") {
        this.map.setCenter({ lat, lng })
      } else {
        this.map.setView([lat, lng], this.map.getZoom())
      }
    }
    if (params.gz) this.map.setZoom(Number(params.gz))

    // the search may have changed too, so refresh the field and the markers
    trigger("search:syncWithURL")
    this.load()
  }

  toggleMapStyles() {
    if (!this.map) return

    if (this.mapType === "openstreet") {
      this.map.invalidateSize()
      return
    }

    const center = this.map.getCenter()
    const zoom = this.map.getZoom()
    this.clearMarkers()
    this.map = null
    this.mapTarget.innerHTML = ""

    requestAnimationFrame(() => {
      this.initMap().then(() => {
        this.map.setCenter(center)
        this.map.setZoom(zoom)
      })
    })
  }
}
