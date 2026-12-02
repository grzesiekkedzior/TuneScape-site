const root = document.documentElement;

// The website appearance is independent of the app screenshots.
const themeButtons = [...document.querySelectorAll("[data-site-theme]")];
const themeColors = [...document.querySelectorAll('meta[name="theme-color"]')].map((meta) => ({
  meta,
  systemColor: meta.content
}));

function setSiteTheme(theme) {
  if (theme === "system") delete root.dataset.theme;
  else root.dataset.theme = theme;

  themeButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.siteTheme === theme));
  });

  const background = getComputedStyle(document.body).backgroundColor;
  themeColors.forEach(({ meta, systemColor }) => {
    meta.content = theme === "system" ? systemColor : background;
  });
}

setSiteTheme(root.dataset.theme || "system");
themeButtons[0].parentElement.hidden = false;
themeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const theme = button.dataset.siteTheme;
    setSiteTheme(theme);

    try {
      if (theme === "system") localStorage.removeItem("tunescape-site-theme");
      else localStorage.setItem("tunescape-site-theme", theme);
    } catch {}
  });
});

// Mobile navigation remains visible as a regular list without JavaScript.
const navToggle = document.querySelector(".nav-toggle");
const navMenu = document.getElementById("nav-menu");
const mobileNavigation = window.matchMedia("(max-width: 55rem)");

function navigationIsOpen() {
  return navToggle.getAttribute("aria-expanded") === "true";
}

function setNavigation(open) {
  navToggle.setAttribute("aria-expanded", String(open));
  navToggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  navToggle.querySelector("use").setAttribute("href", open ? "#icon-close" : "#icon-menu");
}

root.classList.add("has-navigation");
navToggle.hidden = false;

navToggle.addEventListener("click", () => setNavigation(!navigationIsOpen()));
navMenu.addEventListener("click", (event) => {
  const link = event.target.closest("a");
  if (!link || !navigationIsOpen()) return;

  document.querySelector(link.hash)?.focus({ preventScroll: true });
  setNavigation(false);
});

mobileNavigation.addEventListener("change", () => setNavigation(false));

document.addEventListener("click", (event) => {
  if (navigationIsOpen() && !event.target.closest(".site-nav")) setNavigation(false);
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || !navigationIsOpen()) return;

  setNavigation(false);
  navToggle.focus();
});

// App theme controls load the full-size image in the preview and gallery.
const themePreview = document.getElementById("theme-preview");
const themeTrigger = document.getElementById("theme-preview-trigger");
const themeName = document.getElementById("theme-name");
const themeVersion = document.getElementById("theme-version").textContent;
const themeChoices = [...document.querySelectorAll("[data-theme-preview]")].map((link) => {
  const name = link.textContent;
  const button = document.createElement("button");
  button.type = "button";
  button.className = link.className;
  button.textContent = name;
  button.setAttribute("aria-controls", "theme-stage");
  button.setAttribute("aria-pressed", String(link.href === themeTrigger.href));
  link.replaceWith(button);

  return {
    button, name,
    src: link.href,
    alt: `${themeVersion} station browser in the ${name} theme`,
    caption: `${themeVersion} · ${name}`
  };
});

themeChoices.forEach((choice) => {
  choice.button.addEventListener("click", () => {
    themeChoices.forEach(({ button }) => {
      button.setAttribute("aria-pressed", String(button === choice.button));
    });

    themePreview.src = choice.src;
    themePreview.alt = choice.alt;
    themeTrigger.href = choice.src;
    themeTrigger.setAttribute("aria-label", `Enlarge ${themeVersion} in ${choice.name}`);
    themeName.textContent = choice.name;
  });
});

// Every preview still links to its image if native dialogs are unavailable.
const lightbox = document.getElementById("lightbox");

if (typeof lightbox.showModal === "function") {
  const imageLinks = [...document.querySelectorAll("[data-lightbox-caption]")];
  const gallery = new Map(themeChoices.map((choice) => [choice.src, choice]));
  imageLinks.forEach((link) => {
    if (gallery.has(link.href)) return;

    gallery.set(link.href, {
      src: link.href,
      alt: link.querySelector("img").alt,
      caption: link.dataset.lightboxCaption
    });
  });
  const images = [...gallery.values()];
  const lightboxImage = document.createElement("img");
  const lightboxTitle = document.getElementById("lightbox-title");
  const original = document.getElementById("lightbox-original");
  let currentIndex = 0;
  let activeLink;

  document.getElementById("lightbox-content").append(lightboxImage);

  function showImage(index) {
    currentIndex = (index + images.length) % images.length;
    const image = images[currentIndex];

    lightboxImage.alt = image.alt;
    lightboxImage.src = image.src;
    lightboxTitle.textContent = image.caption;
    original.href = image.src;
  }

  imageLinks.forEach((link) => {
    link.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

      event.preventDefault();
      activeLink = link;
      showImage(images.findIndex((image) => image.src === link.href));
      lightbox.showModal();
    });
  });

  lightbox.querySelector("[data-lightbox-prev]").addEventListener("click", () => showImage(currentIndex - 1));
  lightbox.querySelector("[data-lightbox-next]").addEventListener("click", () => showImage(currentIndex + 1));

  lightbox.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      showImage(currentIndex + (event.key === "ArrowLeft" ? -1 : 1));
    }
  });

  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) lightbox.close();
  });

  lightbox.addEventListener("close", () => {
    if (lightbox.open) return;

    lightboxImage.removeAttribute("src");
    activeLink?.focus({ preventScroll: true });
  });
}
