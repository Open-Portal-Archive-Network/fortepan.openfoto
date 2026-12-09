import { renderLiquid, renderTemplateContent, photoUrl } from "./render"
import { photos } from "./samples"

export default { title: "Components/Map", parameters: { layout: "fullscreen" } }

// Live: OpenStreetMap with the organisation's center and zoom from .env, pins from the backend
export const Mapview = {
  render: (args, { globals }) => {
    setTimeout(() => document.dispatchEvent(new CustomEvent("mapview:show")), 100)
    return `<div style="position:relative;height:100vh">${renderLiquid(
      "mapview/mapview.liquid",
      {},
      globals.locale
    )}</div>`
  },
}

const staticMarker = (count, single) => {
  const holder = document.createElement("div")
  holder.innerHTML = renderTemplateContent("mapmarker/mapmarker.liquid").replace(/\sdata-controller="[^"]*"/g, "")
  const marker = holder.querySelector(".mapmarker")
  marker.classList.add(single ? "is-single" : "is-multiple")
  marker.querySelector(".map-cluster-marker").textContent = count
  return marker
}

// Markers as the mapmarker controller labels them: a cluster count, or a single photo
export const Markers = {
  render: () => {
    const wrapper = document.createElement("div")
    wrapper.style.cssText = "display:flex;gap:32px;align-items:end;padding:48px"
    ;[staticMarker("1", true), staticMarker("24"), staticMarker("1,136")].forEach(marker => wrapper.appendChild(marker))
    return wrapper
  },
}

// The thumbnail popup a marker opens on hover
export const MarkerWithThumbnail = {
  argTypes: { photo: { control: "select", options: photos.map((photo, index) => index) } },
  args: { photo: 0 },
  render: args => {
    const photo = photos[args.photo]
    const marker = staticMarker("1", true)
    const holder = document.createElement("div")
    holder.innerHTML = renderTemplateContent("mapmarker/mapmarker.liquid")
    const thumbnails = holder.querySelector(".mapmarker__thumbnails")
    thumbnails.querySelector(".mapmarker__thumbnail-wrapper").innerHTML = `<img src="${photoUrl(
      photo.photo
    )}" alt="" style="display:block;height:160px;border-radius:4px">`
    marker.insertBefore(thumbnails, marker.firstChild)

    const wrapper = document.createElement("div")
    wrapper.style.cssText = "display:inline-block;padding:48px"
    wrapper.appendChild(marker)
    return wrapper
  },
}
