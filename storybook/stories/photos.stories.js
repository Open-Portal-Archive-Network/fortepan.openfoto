import { renderLiquid, renderTemplateContent, photoUrl } from "./render"
import { photos } from "./samples"

// thumbnail, carousel, sidebar and timeline read their data from the site's photo manager, which
// needs a whole search page around them. These stories fill the real markup with sample PhotoHall
// photos instead, and leave out data-controller so the site's JS doesn't empty it again.
export default { title: "Components/Photos" }

const MAX_THUMBNAIL_WIDTH = 240
const THUMBNAIL_HEIGHT = 160

const staticMarkup = html => html.replace(/\sdata-controller="[^"]*"/g, "")

const locationText = photo => [photo.year, photo.city, photo.country].filter(Boolean).join(" · ")

const thumbnail = (photo, locale) => {
  const holder = document.createElement("div")
  holder.innerHTML = staticMarkup(renderTemplateContent("thumbnail/thumbnail-template.liquid", {}, locale))
  const element = holder.firstElementChild
  element.classList.add("is-visible", "is-loaded")
  element.querySelector(".photos-thumbnail__link").href = `#${photo.mid}`
  element.querySelector(".photos-thumbnail__meta--location").textContent = locationText(photo)
  element.querySelector(".photos-thumbnail__meta--description").textContent = photo.description
  element.querySelector(".photos-thumbnail__image").style.height = `${THUMBNAIL_HEIGHT}px`

  const image = element.querySelector("img")
  image.alt = photo.description
  // Same sizing as resize() in thumbnail-controller.js
  image.addEventListener("load", () => {
    const width = Math.min(MAX_THUMBNAIL_WIDTH, (image.naturalWidth / image.naturalHeight) * THUMBNAIL_HEIGHT)
    element.style.flex = `${width}`
    element.style.minWidth = `${width}px`
    image.classList.add("is-loaded")
  })
  image.src = photoUrl(photo.photo)
  return element
}

export const Thumbnail = {
  argTypes: { photo: { control: "select", options: photos.map((photo, index) => index) } },
  args: { photo: 0 },
  render: (args, { globals }) => {
    const wrapper = document.createElement("div")
    wrapper.className = "photos__grid"
    wrapper.style.cssText = "display:flex;width:240px"
    wrapper.appendChild(thumbnail(photos[args.photo], globals.locale))
    return wrapper
  },
}

export const ThumbnailGrid = {
  parameters: { layout: "fullscreen" },
  render: (args, { globals }) => {
    const wrapper = document.createElement("div")
    wrapper.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;padding:16px"
    photos.forEach(photo => wrapper.appendChild(thumbnail(photo, globals.locale)))
    return wrapper
  },
}

const fillSidebar = (element, photo, locale) => {
  const set = (target, value) => {
    const node = element.querySelector(`[data-sidebar-target~="${target}"]`)
    if (node) node.textContent = value
  }
  set("location", locationText(photo))
  set("description", photo.description)
  set("year", photo.year)
  set("mid", photo.mid)
  set("donor", photo.donor)
  set("author", photo.author)
  set("tags", photo.tags.join(", "))

  const license = element.querySelector('[data-sidebar-target~="license"]')
  photo.license
    .split("_")
    .filter(part => ["cc", "by", "sa"].includes(part))
    .forEach(part => {
      const image = document.createElement("img")
      image.src = `/images/icons/cc/${part}.svg`
      image.alt = part
      license.appendChild(image)
    })
  element.dataset.locale = locale
}

export const Sidebar = {
  argTypes: { photo: { control: "select", options: photos.map((photo, index) => index) } },
  args: { photo: 0 },
  render: (args, { globals }) => {
    const wrapper = document.createElement("div")
    wrapper.className = "carousel is-visible"
    wrapper.style.cssText = "position:relative;height:600px"
    wrapper.innerHTML = staticMarkup(renderLiquid("sidebar/sidebar.liquid", {}, globals.locale))
    fillSidebar(wrapper, photos[args.photo], globals.locale)
    return wrapper
  },
}

export const Carousel = {
  parameters: { layout: "fullscreen" },
  argTypes: { photo: { control: "select", options: photos.map((photo, index) => index) } },
  args: { photo: 0 },
  render: (args, { globals }) => {
    const photo = photos[args.photo]
    const wrapper = document.createElement("div")
    wrapper.style.cssText = "position:relative;height:100vh"
    wrapper.innerHTML = staticMarkup(renderLiquid("carousel/carousel.liquid", {}, globals.locale))

    const carousel = wrapper.querySelector(".carousel")
    carousel.classList.add("is-visible")
    carousel.querySelector(".carousel__photos").classList.remove("hide-controls")
    carousel.querySelector(".carousel__photos__background-image").style.backgroundImage = `url(${photoUrl(
      photo.photo
    )})`

    // Markup that loadPhoto() in carousel-controller.js and the image-loader build
    const image = document.createElement("img")
    image.alt = photo.description
    image.className = "is-loaded"
    image.src = photoUrl(photo.photo, 1600)
    const photoElement = document.createElement("div")
    photoElement.className = "image-loader carousel__photo is-active is-loaded"
    photoElement.appendChild(image)
    carousel.querySelector(".carousel__photos__all").appendChild(photoElement)

    fillSidebar(carousel, photo, globals.locale)
    return wrapper
  },
}

export const Timeline = {
  parameters: { layout: "fullscreen" },
  args: { yearStart: 1900, yearEnd: 1990, year: 1935 },
  render: (args, { globals }) => {
    const wrapper = document.createElement("div")
    wrapper.style.cssText = "position:relative;padding:48px 16px"
    wrapper.innerHTML = staticMarkup(renderLiquid("timeline/timeline.liquid", {}, globals.locale))

    const timeline = wrapper.querySelector(".photos-timeline")
    timeline.classList.add("is-visible")
    timeline.querySelector('[data-timeline-target~="yearStart"]').textContent = args.yearStart
    timeline.querySelector('[data-timeline-target~="yearEnd"]').textContent = args.yearEnd
    timeline.querySelector('[data-timeline-target="sliderYearLabel"]').textContent = args.year

    // Position the knob the way fixSlider() in timeline-controller.js does, once it has a size
    requestAnimationFrame(() => {
      const container = timeline.querySelector(".photos-timeline__slider__container")
      const knob = timeline.querySelector(".photos-timeline__slider")
      const range = container.offsetWidth - knob.offsetWidth
      const left = Math.floor(knob.offsetWidth / 2)
      const share = (args.year - args.yearStart) / Math.max(1, args.yearEnd - args.yearStart)
      const start = left + Math.round(Math.min(Math.max(share, 0), 1) * range)
      knob.style.left = `${start - left}px`
      timeline.querySelector(".photos-timeline__slider-selected-range").style.width = `${start + 2}px`
    })
    return wrapper
  },
}

// Live: the site's image-loader controller fetches the photo and fades it in
export const ImageLoader = {
  argTypes: { photo: { control: "select", options: photos.map((photo, index) => index) } },
  args: { photo: 0 },
  render: args => {
    const photo = photos[args.photo]
    const element = document.createElement("div")
    element.className = "image-loader is-active"
    element.style.cssText = "position:relative;width:480px;height:360px"
    element.imageSrc = photoUrl(photo.photo, 480)
    element.altText = photo.description
    element.dataset.controller = "image-loader"
    return element
  },
}
