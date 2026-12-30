const menuButton = document.querySelector(".menu-button");
const navLinks = [...document.querySelectorAll(".guide-nav a")];
const sections = navLinks
  .map((link) => document.querySelector(link.getAttribute("href")))
  .filter(Boolean);
const headerNavigationLinks = [...document.querySelectorAll(".header-nav a")];
const themeOptions = [...document.querySelectorAll("[data-theme]")];
const themeMeta = document.querySelector('meta[name="theme-color"]');
const themeStorageKey = "messenger-next-docs-theme";
const themes = new Set(["system", "light", "dark"]);
const mobileNavigationQuery = window.matchMedia("(max-width: 960px)");
const guideNavigation = [
  {
    label: "Start here",
    links: [
      ["Overview", "overview"],
      ["Download and install", "download"],
      ["Updates and releases", "updates"],
    ],
  },
  {
    label: "Using the app",
    links: [
      ["Keyboard controls", "controls"],
      ["Settings", "settings"],
      ["Notifications", "notifications"],
      ["Downloads", "downloads"],
    ],
  },
  {
    label: "Trust and help",
    links: [
      ["Privacy and security", "privacy"],
      ["Questions", "faq"],
      ["For developers", "developers"],
      ["Support", "support"],
    ],
  },
];
const motionQuery = window.matchMedia(
  "(prefers-reduced-motion: no-preference)",
);
const colorSchemeQuery = window.matchMedia("(prefers-color-scheme: dark)");
const navigationEntry = performance.getEntriesByType("navigation")[0];
const shouldStartStoryAtTop =
  (!window.location.hash || window.location.hash === "#home") &&
  (window.__messengerNextStartAtTop === true ||
    navigationEntry?.type === "reload");
let motionRuntime;

function revealMotionContent() {
  window.clearTimeout(window.__messengerNextMotionFallback);
  document.documentElement.classList.remove("motion-pending");
}

function normalizePagePath(pathname) {
  const withoutIndex = pathname.replace(/\/index\.html$/, "");
  return withoutIndex === "/" ? "/" : withoutIndex.replace(/\/$/, "");
}

function buildMobileNavigation() {
  const siteHeader = document.querySelector(".site-header");

  if (!menuButton || !siteHeader) {
    return undefined;
  }

  const isGuidePage = normalizePagePath(window.location.pathname) === "/";
  const navigation = document.createElement("div");
  const backdrop = document.createElement("button");
  const panel = document.createElement("nav");
  const grid = document.createElement("div");
  const pages = document.createElement("section");
  const documentation = document.createElement("section");
  const pageLinks = document.createElement("div");
  const guideGroups = document.createElement("div");

  navigation.id = "mobile-navigation";
  navigation.className = "mobile-navigation";
  navigation.setAttribute("aria-hidden", "true");
  navigation.inert = true;

  backdrop.className = "mobile-navigation-backdrop";
  backdrop.type = "button";
  backdrop.tabIndex = -1;
  backdrop.setAttribute("aria-label", "Close navigation");

  panel.className = "mobile-navigation-panel";
  panel.setAttribute("aria-label", "Mobile navigation");
  grid.className = "mobile-navigation-grid";
  pages.className = "mobile-navigation-section";
  documentation.className = "mobile-navigation-section";
  pageLinks.className = "mobile-navigation-links";
  guideGroups.className = "mobile-navigation-guide-groups";

  const pagesLabel = document.createElement("p");
  pagesLabel.className = "mobile-navigation-label";
  pagesLabel.textContent = "Pages";
  pages.append(pagesLabel, pageLinks);

  const seenPageLinks = new Set();

  headerNavigationLinks.forEach((sourceLink) => {
    const url = new URL(sourceLink.href, window.location.href);
    const linkKey =
      url.origin === window.location.origin
        ? `${normalizePagePath(url.pathname)}${url.search}${url.hash}`
        : url.href;

    if (seenPageLinks.has(linkKey)) {
      return;
    }

    seenPageLinks.add(linkKey);

    const link = document.createElement("a");
    link.href = sourceLink.getAttribute("href");
    link.textContent =
      sourceLink.dataset.navLabel || sourceLink.textContent.trim();

    if (
      url.origin === window.location.origin &&
      !url.hash &&
      normalizePagePath(url.pathname) ===
        normalizePagePath(window.location.pathname)
    ) {
      link.setAttribute("aria-current", "page");
    }

    pageLinks.append(link);
  });

  const documentationLabel = document.createElement("p");
  documentationLabel.className = "mobile-navigation-label";
  documentationLabel.textContent = "Documentation";

  guideNavigation.forEach((group) => {
    const groupElement = document.createElement("div");
    const groupLabel = document.createElement("p");
    groupElement.className = "mobile-navigation-guide-group";
    groupLabel.className = "mobile-navigation-group-label";
    groupLabel.textContent = group.label;
    groupElement.append(groupLabel);

    group.links.forEach(([label, id]) => {
      const link = document.createElement("a");
      link.href = `${isGuidePage ? "" : "/"}#${id}`;
      link.dataset.docTarget = `#${id}`;
      link.textContent = label;
      groupElement.append(link);
    });

    guideGroups.append(groupElement);
  });

  documentation.append(documentationLabel, guideGroups);
  grid.append(pages, documentation);
  panel.append(grid);
  navigation.append(backdrop, panel);
  siteHeader.insertAdjacentElement("afterend", navigation);

  return { backdrop, navigation };
}

const mobileNavigation = buildMobileNavigation();
const headerNav = document.querySelector(".header-nav");
const megaTriggers = [...document.querySelectorAll(".mega-trigger")];
const megaNavItems = [...document.querySelectorAll(".mega-nav")];
const megaHoverQuery = window.matchMedia(
  "(hover: hover) and (min-width: 961px)",
);
let megaCloseTimer;
let megaHoverOpenedTrigger;
let megaTransitionTimer;
const megaMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

function getMegaPanel(trigger) {
  const panelId = trigger.getAttribute("aria-controls");
  return panelId ? document.getElementById(panelId) : null;
}

function hideMegaPanel(panel) {
  panel.querySelectorAll(".mega-panel-card").forEach((card) => {
    card.getAnimations().forEach((animation) => animation.cancel());
  });
  panel.classList.remove("is-leaving");
  panel.toggleAttribute("inert", true);
  panel.hidden = true;
}

function animateMegaPanel(panel, keyframes, options) {
  if (megaMotionQuery.matches) {
    return false;
  }

  const card = panel.querySelector(".mega-panel-card");
  if (!card || typeof card.animate !== "function") {
    return false;
  }

  card.getAnimations().forEach((animation) => animation.cancel());
  card.animate(keyframes, options);
  return true;
}

function closeMegaPanels() {
  window.clearTimeout(megaCloseTimer);
  megaHoverOpenedTrigger = undefined;

  const openTrigger = megaTriggers.find(
    (trigger) => trigger.getAttribute("aria-expanded") === "true",
  );
  if (!openTrigger) {
    if (megaTransitionTimer) {
      return;
    }
    megaTriggers.forEach((trigger) => {
      const panel = getMegaPanel(trigger);
      if (panel) {
        hideMegaPanel(panel);
      }
    });
    return;
  }

  window.clearTimeout(megaTransitionTimer);
  megaTransitionTimer = undefined;
  const closingPanel = getMegaPanel(openTrigger);

  megaTriggers.forEach((trigger) => {
    trigger.setAttribute("aria-expanded", "false");
    const panel = getMegaPanel(trigger);
    if (panel && panel !== closingPanel) {
      hideMegaPanel(panel);
    }
  });

  if (!closingPanel || closingPanel.hidden) {
    return;
  }

  closingPanel.classList.add("is-leaving");
  closingPanel.toggleAttribute("inert", true);
  const closingAnimated = animateMegaPanel(
    closingPanel,
    [
      { opacity: 1, transform: "translateY(0) scale(1)" },
      { opacity: 0, transform: "translateY(-6px) scale(0.99)" },
    ],
    {
      duration: 160,
      easing: "cubic-bezier(0.4, 0, 1, 1)",
      fill: "forwards",
    },
  );
  if (!closingAnimated) {
    hideMegaPanel(closingPanel);
    return;
  }

  megaTransitionTimer = window.setTimeout(() => {
    hideMegaPanel(closingPanel);
    megaTransitionTimer = undefined;
  }, 180);
}

function openMegaPanel(selectedTrigger) {
  window.clearTimeout(megaCloseTimer);
  window.clearTimeout(megaTransitionTimer);
  megaTransitionTimer = undefined;

  const selectedPanel = getMegaPanel(selectedTrigger);
  if (!selectedPanel) {
    return;
  }

  const openTrigger = megaTriggers.find(
    (trigger) => trigger.getAttribute("aria-expanded") === "true",
  );
  const openPanel = openTrigger ? getMegaPanel(openTrigger) : null;
  const switching = Boolean(
    openTrigger &&
    openPanel &&
    openTrigger !== selectedTrigger &&
    !openPanel.hidden,
  );
  const forward =
    switching &&
    megaTriggers.indexOf(selectedTrigger) > megaTriggers.indexOf(openTrigger);

  megaTriggers.forEach((trigger) => {
    const panel = getMegaPanel(trigger);
    if (!panel) {
      return;
    }

    panel.querySelectorAll(".mega-panel-card").forEach((card) => {
      card.getAnimations().forEach((animation) => animation.cancel());
    });
    panel.classList.remove("is-leaving");

    if (panel !== selectedPanel && (!switching || panel !== openPanel)) {
      hideMegaPanel(panel);
    }
  });

  megaTriggers.forEach((trigger) => {
    trigger.setAttribute("aria-expanded", String(trigger === selectedTrigger));
  });

  selectedPanel.hidden = false;
  selectedPanel.toggleAttribute("inert", false);

  if (switching && openPanel) {
    openPanel.classList.add("is-leaving");
    openPanel.toggleAttribute("inert", true);
    const direction = forward ? 1 : -1;
    const leavingAnimated = animateMegaPanel(
      openPanel,
      [
        { opacity: 1, transform: "translateX(0) scale(1)" },
        {
          opacity: 0,
          transform: `translateX(${-direction * 36}px) scale(0.985)`,
        },
      ],
      {
        duration: 220,
        easing: "cubic-bezier(0.4, 0, 1, 1)",
        fill: "forwards",
      },
    );
    animateMegaPanel(
      selectedPanel,
      [
        {
          opacity: 0,
          transform: `translateX(${direction * 36}px) scale(0.985)`,
        },
        { opacity: 1, transform: "translateX(0) scale(1)" },
      ],
      {
        duration: 280,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
    );

    if (!leavingAnimated) {
      hideMegaPanel(openPanel);
      return;
    }

    megaTransitionTimer = window.setTimeout(() => {
      if (selectedTrigger.getAttribute("aria-expanded") === "true") {
        hideMegaPanel(openPanel);
      } else {
        openPanel.classList.remove("is-leaving");
      }
      megaTransitionTimer = undefined;
    }, 300);
    return;
  }

  if (openTrigger !== selectedTrigger) {
    animateMegaPanel(
      selectedPanel,
      [
        { opacity: 0, transform: "translateY(-8px)" },
        { opacity: 1, transform: "translateY(0)" },
      ],
      { duration: 180, easing: "ease-out" },
    );
  }
}

function markCurrentMegaLinks() {
  const currentPath = normalizePagePath(window.location.pathname);

  document.querySelectorAll(".mega-column a").forEach((link) => {
    const url = new URL(link.href, window.location.href);
    if (
      url.origin === window.location.origin &&
      !url.hash &&
      normalizePagePath(url.pathname) === currentPath
    ) {
      link.setAttribute("aria-current", "page");
    }
  });
}

megaTriggers.forEach((trigger) => {
  trigger.addEventListener("click", (event) => {
    const isOpen = trigger.getAttribute("aria-expanded") === "true";

    if (isOpen) {
      if (megaHoverOpenedTrigger === trigger && event.detail > 0) {
        megaHoverOpenedTrigger = undefined;
        return;
      }
      closeMegaPanels();
      return;
    }

    openMegaPanel(trigger);
  });
});

megaNavItems.forEach((item) => {
  item.addEventListener("pointerenter", (event) => {
    if (!megaHoverQuery.matches || event.pointerType === "touch") {
      return;
    }

    window.clearTimeout(megaCloseTimer);
    const trigger = item.querySelector(".mega-trigger");
    if (trigger && trigger.getAttribute("aria-expanded") !== "true") {
      openMegaPanel(trigger);
      megaHoverOpenedTrigger = trigger;
    }
  });

  item.addEventListener("pointerleave", () => {
    if (!megaHoverQuery.matches) {
      return;
    }

    window.clearTimeout(megaCloseTimer);
    megaCloseTimer = window.setTimeout(() => closeMegaPanels(), 250);
  });
});

headerNav?.addEventListener("focusout", (event) => {
  const next = event.relatedTarget;
  if (next instanceof Node && headerNav.contains(next)) {
    return;
  }

  window.setTimeout(() => {
    if (!headerNav.contains(document.activeElement)) {
      closeMegaPanels();
    }
  }, 0);
});

document.addEventListener("pointerdown", (event) => {
  if (
    !(event.target instanceof Element) ||
    !event.target.closest(".header-nav")
  ) {
    closeMegaPanels();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") {
    return;
  }

  const openTrigger = megaTriggers.find(
    (trigger) => trigger.getAttribute("aria-expanded") === "true",
  );
  if (!openTrigger) {
    return;
  }

  event.preventDefault();
  closeMegaPanels();
  openTrigger.focus();
});

megaHoverQuery.addEventListener("change", () => closeMegaPanels());
markCurrentMegaLinks();

const releaseTabs = [...document.querySelectorAll("[data-release-tab]")];
const releasePanels = [...document.querySelectorAll("[data-release-panel]")];

function setReleaseTab(selectedTab, { focus = false } = {}) {
  const selectedPanel = selectedTab.dataset.releaseTab;

  releaseTabs.forEach((tab) => {
    const isSelected = tab === selectedTab;
    tab.setAttribute("aria-selected", String(isSelected));
    tab.tabIndex = isSelected ? 0 : -1;
  });

  releasePanels.forEach((panel) => {
    panel.hidden = panel.dataset.releasePanel !== selectedPanel;
  });

  if (focus) {
    selectedTab.focus();
  }
}

releaseTabs.forEach((tab, index) => {
  tab.addEventListener("click", () => setReleaseTab(tab));
  tab.addEventListener("keydown", (event) => {
    const navigation = {
      ArrowLeft: -1,
      ArrowRight: 1,
      End: releaseTabs.length - 1 - index,
      Home: -index,
    };
    const offset = navigation[event.key];

    if (offset === undefined) {
      return;
    }

    event.preventDefault();
    const nextIndex =
      (index + offset + releaseTabs.length) % releaseTabs.length;
    setReleaseTab(releaseTabs[nextIndex], { focus: true });
  });
});

function setMobileNavigationOpen(isOpen, { restoreFocus = true } = {}) {
  if (!menuButton || !mobileNavigation) {
    return;
  }

  mobileNavigation.navigation.classList.toggle("open", isOpen);
  mobileNavigation.navigation.setAttribute("aria-hidden", String(!isOpen));
  mobileNavigation.navigation.inert = !isOpen;
  menuButton.setAttribute("aria-expanded", String(isOpen));
  menuButton.setAttribute(
    "aria-label",
    isOpen ? "Close navigation" : "Open navigation",
  );
  menuButton.title = isOpen ? "Close navigation" : "Open navigation";
  document.body.classList.toggle("mobile-navigation-open", isOpen);

  if (isOpen) {
    window.requestAnimationFrame(() => {
      mobileNavigation.navigation.querySelector("a")?.focus();
    });
  } else if (restoreFocus) {
    menuButton.focus();
  }
}

if (shouldStartStoryAtTop) {
  history.scrollRestoration = "manual";
  window.scrollTo({ left: 0, top: 0 });
}

menuButton?.addEventListener("click", () => {
  setMobileNavigationOpen(menuButton.getAttribute("aria-expanded") !== "true");
});

mobileNavigation?.backdrop.addEventListener("click", () => {
  setMobileNavigationOpen(false);
});

mobileNavigation?.navigation.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    setMobileNavigationOpen(false, { restoreFocus: false });
  });
});

mobileNavigationQuery.addEventListener("change", ({ matches }) => {
  if (!matches) {
    setMobileNavigationOpen(false, { restoreFocus: false });
  } else {
    closeMegaPanels();
  }
});

document.addEventListener("keydown", (event) => {
  if (
    !mobileNavigation ||
    menuButton?.getAttribute("aria-expanded") !== "true"
  ) {
    return;
  }

  if (event.key === "Escape") {
    event.preventDefault();
    setMobileNavigationOpen(false);
    return;
  }

  if (event.key !== "Tab") {
    return;
  }

  const focusable = [
    menuButton,
    ...mobileNavigation.navigation.querySelectorAll("a"),
  ];
  const first = focusable[0];
  const last = focusable.at(-1);

  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
});

const sectionObserver = new IntersectionObserver(
  (entries) => {
    const visible = entries
      .filter((entry) => entry.isIntersecting)
      .sort(
        (left, right) => right.intersectionRatio - left.intersectionRatio,
      )[0];

    if (!visible) {
      return;
    }

    navLinks.forEach((link) => {
      const isActive = link.getAttribute("href") === `#${visible.target.id}`;
      link.classList.toggle("active", isActive);

      if (isActive) {
        mobileNavigation?.navigation
          .querySelectorAll("[data-doc-target]")
          .forEach((mobileLink) => {
            mobileLink.classList.toggle(
              "active",
              mobileLink.dataset.docTarget === link.getAttribute("href"),
            );
          });
      }
    });
  },
  { rootMargin: "-18% 0px -72% 0px", threshold: [0.1, 0.5] },
);

sections.forEach((section) => sectionObserver.observe(section));

function readStoredTheme() {
  try {
    const theme = window.localStorage.getItem(themeStorageKey);
    return themes.has(theme) ? theme : "system";
  } catch {
    return "system";
  }
}

function updateThemeColor(theme) {
  if (!themeMeta) {
    return;
  }

  const useDark =
    theme === "dark" || (theme === "system" && colorSchemeQuery.matches);
  themeMeta.setAttribute("content", useDark ? "#000000" : "#ffffff");
}

function applyTheme(theme, { persist = true } = {}) {
  const nextTheme = themes.has(theme) ? theme : "system";
  document.documentElement.classList.remove(...themes);
  document.documentElement.classList.add(nextTheme);

  themeOptions.forEach((option) => {
    option.setAttribute(
      "aria-pressed",
      String(option.dataset.theme === nextTheme),
    );
  });

  if (persist) {
    try {
      window.localStorage.setItem(themeStorageKey, nextTheme);
    } catch {
      // The visual preference is optional when local storage is unavailable.
    }
  }

  updateThemeColor(nextTheme);
}

applyTheme(readStoredTheme(), { persist: false });

themeOptions.forEach((option) => {
  option.addEventListener("click", () => applyTheme(option.dataset.theme));
});

colorSchemeQuery.addEventListener("change", () => {
  if (document.documentElement.classList.contains("system")) {
    updateThemeColor("system");
  }
});

document.querySelectorAll('a[href^="http"]').forEach((link) => {
  link.classList.add("external-link");
  link.setAttribute("target", "_blank");
  link.setAttribute("rel", "noreferrer");

  if (!link.hasAttribute("aria-label")) {
    link.setAttribute(
      "aria-label",
      `${link.textContent.trim()} (opens in a new tab)`,
    );
  }
});

function parseReleaseVersion(tagName) {
  const match = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/.exec(
    tagName.trim(),
  );

  if (!match) {
    return undefined;
  }

  return {
    core: match.slice(1, 4).map(Number),
    prerelease: match[4],
  };
}

function compareCoreVersion(left, right) {
  for (let index = 0; index < left.length; index += 1) {
    const difference = left[index] - right[index];
    if (difference !== 0) {
      return difference;
    }
  }

  return 0;
}

function compareRelease(left, right) {
  const leftVersion = parseReleaseVersion(left.tag_name);
  const rightVersion = parseReleaseVersion(right.tag_name);

  if (!leftVersion || !rightVersion) {
    return new Date(left.published_at) - new Date(right.published_at);
  }

  const coreDifference = compareCoreVersion(
    leftVersion.core,
    rightVersion.core,
  );
  if (coreDifference !== 0) {
    return coreDifference;
  }

  if (leftVersion.prerelease && !rightVersion.prerelease) {
    return -1;
  }

  if (!leftVersion.prerelease && rightVersion.prerelease) {
    return 1;
  }

  return left.tag_name.localeCompare(right.tag_name, undefined, {
    numeric: true,
  });
}

function newestRelease(releases) {
  return [...releases].sort(compareRelease).at(-1);
}

function buildReleaseSummary(releases) {
  const published = releases.filter((release) => !release.draft);
  const stable = newestRelease(
    published.filter((release) => !release.prerelease),
  );
  const stableVersion = stable && parseReleaseVersion(stable.tag_name);
  const activePreviews = published.filter((release) => {
    if (!release.prerelease) {
      return false;
    }

    const version = parseReleaseVersion(release.tag_name);
    return Boolean(
      version &&
      (!stableVersion ||
        compareCoreVersion(version.core, stableVersion.core) > 0),
    );
  });
  const preview = newestRelease(activePreviews);
  const downloads = published.reduce(
    (total, release) =>
      total +
      release.assets.reduce((count, asset) => count + asset.download_count, 0),
    0,
  );

  return {
    downloads,
    preview: preview?.tag_name ?? "None",
    previewNote: preview
      ? "Available for early testing"
      : "No newer preview is active",
    previewUrl: preview?.html_url,
    stable: stable?.tag_name ?? "Unavailable",
    stableUrl: stable?.html_url,
  };
}

function setReleaseAction(link, url, label) {
  if (!link) {
    return;
  }

  const isAvailable = Boolean(url);
  link.hidden = !isAvailable;

  if (!isAvailable) {
    link.removeAttribute("href");
    link.removeAttribute("aria-label");
    return;
  }

  link.href = url;
  link.setAttribute("aria-label", `${label} (opens in a new tab)`);
}

function setReleaseSummary(summary) {
  const downloads = document.querySelector("[data-release-downloads]");
  const stable = document.querySelector("[data-release-stable]");
  const preview = document.querySelector("[data-release-prerelease]");
  const previewNote = document.querySelector("[data-release-prerelease-note]");
  const stableLink = document.querySelector("[data-release-stable-link]");
  const previewLink = document.querySelector("[data-release-prerelease-link]");

  if (downloads) {
    downloads.textContent = formatDownloadCount(summary.downloads);
  }

  if (stable) {
    stable.textContent = summary.stable;
  }

  if (preview) {
    preview.textContent = summary.preview;
  }

  if (previewNote) {
    previewNote.textContent = summary.previewNote;
  }

  setReleaseAction(stableLink, summary.stableUrl, `Download ${summary.stable}`);
  setReleaseAction(
    previewLink,
    summary.previewUrl,
    `Download ${summary.preview} preview`,
  );
}

function formatDownloadCount(downloads) {
  if (downloads < 1_000) {
    return new Intl.NumberFormat("en-US").format(downloads);
  }

  const thousands = Math.ceil(downloads / 100) / 10;
  const formatted = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 1,
  }).format(thousands);

  return `${formatted}K`;
}

const releaseCacheKey = "messenger-next-docs-release-summary-v3";
const releaseCacheLifetime = 12 * 60 * 60 * 1000;

function readReleaseCache() {
  try {
    const value = JSON.parse(window.localStorage.getItem(releaseCacheKey));
    return value && Date.now() - value.cachedAt < releaseCacheLifetime
      ? value.summary
      : undefined;
  } catch {
    return undefined;
  }
}

function saveReleaseCache(summary) {
  try {
    window.localStorage.setItem(
      releaseCacheKey,
      JSON.stringify({ cachedAt: Date.now(), summary }),
    );
  } catch {
    // Release status remains optional when local storage is unavailable.
  }
}

async function loadReleaseSummary() {
  const cached = readReleaseCache();
  if (cached) {
    setReleaseSummary(cached);
    return;
  }

  try {
    const response = await fetch(
      "https://api.github.com/repos/rozsazoltan/messenger/releases?per_page=100",
      { headers: { Accept: "application/vnd.github+json" } },
    );

    if (!response.ok) {
      throw new Error(`Release API responded with ${response.status}`);
    }

    const summary = buildReleaseSummary(await response.json());
    saveReleaseCache(summary);
    setReleaseSummary(summary);
  } catch {
    setReleaseSummary({
      downloads: 0,
      preview: "Unavailable",
      previewNote: "Check GitHub Releases",
      previewUrl: undefined,
      stable: "Unavailable",
      stableUrl: undefined,
    });
  }
}

if (document.querySelector("[data-release-status]")) {
  loadReleaseSummary();
}

function initializeMotion() {
  motionRuntime?.revert();
  motionRuntime = undefined;
  document.documentElement.classList.remove("motion-ready");

  const { gsap, ScrollTrigger, SplitText } = window;
  if (!motionQuery.matches || !gsap || !ScrollTrigger) {
    revealMotionContent();
    return;
  }

  document.documentElement.classList.add("motion-ready");
  gsap.registerPlugin(ScrollTrigger);
  if (SplitText) {
    gsap.registerPlugin(SplitText);
  }

  const cleanupCallbacks = [];
  const titleSplits = [];
  const media = gsap.matchMedia();
  let heroTimeline;
  let hasHeroEntrance = false;
  const context = gsap.context(() => {
    const header = document.querySelector(".header-inner");
    const runway = document.querySelector("[data-product-runway]");
    const heroCopy = document.querySelector("[data-hero-copy]");
    const heroTitle = heroCopy?.querySelector("[data-split-title]");
    const heroActions = document.querySelector("[data-hero-actions]");
    const heroWindow = document.querySelector("[data-hero-window]");
    const heroFocus = document.querySelector("[data-focus-overlay]");
    const scrollCue = document.querySelector("[data-scroll-cue]");
    const productFrame = document.querySelector("[data-product-frame]");
    const productWindow = productFrame?.querySelector(".product-window");
    const noiseStory = document.querySelector("[data-noise-story]");
    const noiseGate = document.querySelector("[data-noise-gate]");
    const noiseOrbit = noiseGate?.querySelector(".noise-gate-orbit");
    const noiseRing = noiseGate?.querySelector(".noise-gate-ring");
    const noiseSource = noiseStory?.querySelector(".noise-source");
    const noiseLead = noiseStory?.querySelector(".noise-story-copy > p");
    const noiseRecipient = noiseStory?.querySelector(".noise-recipient");
    const noiseRoutes = gsap.utils.toArray("[data-noise-route]");
    const mobileNoiseRoutes = gsap.utils.toArray("[data-noise-route-mobile]");
    const outputRoute = noiseStory?.querySelector("[data-output-route]");
    const mobileOutputRoute = noiseStory?.querySelector(
      "[data-output-route-mobile]",
    );
    const noiseItems = gsap.utils.toArray("[data-noise-item]");
    const blockedNoise = noiseItems.filter(
      (item) => item.dataset.noiseItem !== "message",
    );
    const messageNoise = noiseItems.find(
      (item) => item.dataset.noiseItem === "message",
    );
    const noiseOutput = gsap.utils.toArray("[data-noise-output]");
    const guideBoundary = document.querySelector("[data-guide-boundary]");
    const guideTransition = document.querySelector("[data-guide-transition]");
    const releaseCards = gsap.utils.toArray("[data-release-card]");
    const totalDownloadsCard = document.querySelector(
      ".release-metric-downloads",
    );
    const secondaryReleaseCards = releaseCards.filter(
      (card) => card !== totalDownloadsCard,
    );

    const heroWords = heroTitle
      ? Array.from(heroTitle.querySelectorAll("[data-hero-title-line]"))
      : [];
    const heroTagline = heroCopy?.querySelector(".landing-tagline");
    const heroLead = heroCopy?.querySelector(".landing-lead");
    const heroActionItems = heroActions ? Array.from(heroActions.children) : [];

    if (shouldStartStoryAtTop && header && heroWords.length > 0 && heroWindow) {
      // Apply the visual starting state before revealing the document. A paused
      // timeline with explicit final values cannot flash its completed state.
      gsap.set(header, { autoAlpha: 0, y: -16 });
      gsap.set(heroWords, { autoAlpha: 0, yPercent: 112 });
      gsap.set(heroTagline, { autoAlpha: 0, y: 16 });
      gsap.set(heroLead, { autoAlpha: 0, y: 16 });
      gsap.set(heroActionItems, { autoAlpha: 0, y: 14 });
      gsap.set(heroWindow, {
        autoAlpha: 0,
        rotateX: 7,
        rotateY: -8,
        scale: 0.9,
        transformPerspective: 1600,
        y: 34,
      });
      gsap.set(releaseCards, {
        autoAlpha: 0,
        scale: 0.985,
        transformOrigin: "center center",
        y: 20,
      });

      heroTimeline = gsap.timeline({
        defaults: { ease: "power3.out" },
        paused: true,
      });

      heroTimeline
        .to(header, { autoAlpha: 1, duration: 0.56, y: 0 })
        .to(
          heroWords,
          { autoAlpha: 1, duration: 0.72, stagger: 0.075, yPercent: 0 },
          "-=0.14",
        )
        .to(heroTagline, { autoAlpha: 1, duration: 0.5, y: 0 }, "-=0.42")
        .to(heroLead, { autoAlpha: 1, duration: 0.5, y: 0 }, "-=0.3")
        .to(
          heroActionItems,
          { autoAlpha: 1, duration: 0.45, stagger: 0.09, y: 0 },
          "-=0.24",
        )
        .to(
          heroWindow,
          {
            autoAlpha: 1,
            duration: 0.94,
            rotateX: 0,
            rotateY: 0,
            scale: 1,
            y: 0,
          },
          "-=0.78",
        )
        .to(
          totalDownloadsCard,
          { autoAlpha: 1, duration: 0.58, scale: 1, y: 0 },
          "-=0.18",
        )
        .to(
          secondaryReleaseCards,
          { autoAlpha: 1, duration: 0.52, scale: 1, stagger: 0.1, y: 0 },
          "-=0.34",
        );
      hasHeroEntrance = true;
    }

    gsap.utils
      .toArray(".landing-download h2, .guide-intro h2")
      .forEach((title) => {
        if (!SplitText) {
          return;
        }

        const split = SplitText.create(title, {
          aria: "auto",
          autoSplit: true,
          linesClass: "split-line",
          type: "lines",
        });
        titleSplits.push(split);
        gsap.from(split.lines, {
          autoAlpha: 0,
          duration: 0.68,
          ease: "power3.out",
          scrollTrigger: {
            invalidateOnRefresh: true,
            once: true,
            start: "top 84%",
            trigger: title,
          },
          stagger: 0.08,
          yPercent: 72,
        });
      });

    if (runway && productFrame && productWindow) {
      const incoming = productWindow.querySelector("[data-current-prompt]");
      const outgoing = productWindow.querySelector("[data-current-response]");
      const outgoingRow = productWindow.querySelector("[data-outgoing-row]");
      const lateMessage = productWindow.querySelector(".demo-message-late");
      const incomingStage = productWindow.querySelector(
        "[data-incoming-stage]",
      );
      const typing = productWindow.querySelector(".demo-typing");
      const notification = productWindow.querySelector(".demo-notification");
      const activeAvatars = productWindow.querySelectorAll(
        "[data-active-avatar]",
      );
      const statusBefore = productWindow.querySelector("[data-status-before]");
      const statusAfter = productWindow.querySelector("[data-status-after]");
      const theoContact = productWindow.querySelector("[data-theo-contact]");
      const theoBefore = theoContact?.querySelector("[data-theo-before]");
      const theoAfter = theoContact?.querySelector("[data-theo-after]");
      const noraInitial = productWindow.querySelector("[data-nora-initial]");
      const noraResponse = productWindow.querySelector("[data-nora-response]");
      const noraLatest = productWindow.querySelector("[data-nora-latest]");
      const noraTimeInitial = productWindow.querySelector(
        "[data-nora-time-initial]",
      );
      const noraTimeResponse = productWindow.querySelector(
        "[data-nora-time-response]",
      );
      const noraTimeLatest = productWindow.querySelector(
        "[data-nora-time-latest]",
      );
      const animatedProductDetails = [
        outgoing,
        lateMessage,
        typing,
        notification,
        statusAfter,
        theoAfter,
        noraResponse,
        noraLatest,
        noraTimeResponse,
        noraTimeLatest,
      ].filter(Boolean);

      media.add("(min-width: 961px)", () => {
        gsap.set(heroFocus, { autoAlpha: 0, y: 52 });
        gsap.set(animatedProductDetails, { autoAlpha: 0 });
        gsap.set(
          [
            incoming,
            statusBefore,
            theoBefore,
            noraInitial,
            noraTimeInitial,
          ].filter(Boolean),
          {
            autoAlpha: 1,
          },
        );
        gsap.set([outgoingRow, incomingStage].filter(Boolean), {
          height: 0,
        });
        gsap.set(activeAvatars, {
          "--active-dot-opacity": 0,
          "--active-dot-scale": 0.7,
        });
        gsap.set(theoContact, { "--unread-dot-opacity": 0 });

        const messageRowHeight = (element) => {
          const gap = window.innerWidth <= 960 ? 6 : 9;
          return (element?.offsetHeight ?? 0) + gap;
        };

        const centerProduct = () => {
          const bounds = productFrame.getBoundingClientRect();
          return window.innerWidth / 2 - (bounds.left + bounds.width / 2);
        };

        const productTimeline = gsap.timeline({
          scrollTrigger: {
            anticipatePin: 1,
            end: () => `+=${Math.max(window.innerHeight * 3.45, 2350)}`,
            invalidateOnRefresh: true,
            pin: true,
            scrub: 0.68,
            start: "top top+=68",
            trigger: runway,
          },
        });

        productTimeline
          .to(scrollCue, { autoAlpha: 0, duration: 0.16, y: 12 }, 0)
          .to(heroCopy, { autoAlpha: 0, duration: 0.52, xPercent: -24 }, 0.03)
          .to(
            productFrame,
            {
              duration: 0.92,
              ease: "power1.inOut",
              rotateX: 0,
              rotateY: 0,
              scale: 1.18,
              x: centerProduct,
              y: () => (window.innerHeight < 860 ? 34 : -18),
            },
            0,
          )
          .to(statusBefore, { autoAlpha: 0, duration: 0.16 }, 0.25)
          .fromTo(
            statusAfter,
            { autoAlpha: 0, y: 3 },
            { autoAlpha: 1, duration: 0.18, y: 0 },
            0.27,
          )
          .to(
            activeAvatars,
            {
              "--active-dot-opacity": 1,
              "--active-dot-scale": 1,
              duration: 0.2,
            },
            0.27,
          )
          .to(
            outgoingRow,
            {
              duration: 0.2,
              ease: "power1.out",
              height: () => messageRowHeight(outgoing),
            },
            0.34,
          )
          .fromTo(
            outgoing,
            { autoAlpha: 0, x: 18, y: 8 },
            {
              autoAlpha: 1,
              duration: 0.22,
              ease: "power2.out",
              x: 0,
              y: 0,
            },
            0.37,
          )
          .to(
            [noraInitial, noraTimeInitial].filter(Boolean),
            { autoAlpha: 0, duration: 0.14, y: -2 },
            0.47,
          )
          .fromTo(
            [noraResponse, noraTimeResponse].filter(Boolean),
            { autoAlpha: 0, y: 3 },
            { autoAlpha: 1, duration: 0.18, y: 0 },
            0.49,
          )
          .to(
            incomingStage,
            {
              duration: 0.18,
              ease: "power1.out",
              height: () => messageRowHeight(typing),
            },
            0.53,
          )
          .fromTo(
            typing,
            { autoAlpha: 0, x: -12 },
            { autoAlpha: 1, duration: 0.16, x: 0 },
            0.56,
          )
          .to(typing, { autoAlpha: 0, duration: 0.12 }, 0.76)
          .to(
            incomingStage,
            {
              duration: 0.2,
              ease: "power1.inOut",
              height: () => messageRowHeight(lateMessage),
            },
            0.85,
          )
          .fromTo(
            lateMessage,
            { autoAlpha: 0, x: -16, y: 7 },
            {
              autoAlpha: 1,
              duration: 0.2,
              ease: "power2.out",
              x: 0,
              y: 0,
            },
            0.88,
          )
          .to(
            [noraResponse, noraTimeResponse].filter(Boolean),
            { autoAlpha: 0, duration: 0.14, y: -2 },
            0.88,
          )
          .fromTo(
            [noraLatest, noraTimeLatest].filter(Boolean),
            { autoAlpha: 0, y: 3 },
            { autoAlpha: 1, duration: 0.18, y: 0 },
            0.9,
          )
          .to(theoBefore, { autoAlpha: 0, duration: 0.14, y: -2 }, 1.04)
          .fromTo(
            theoAfter,
            { autoAlpha: 0, y: 3 },
            { autoAlpha: 1, duration: 0.18, y: 0 },
            1.06,
          )
          .to(
            theoContact,
            {
              "--unread-dot-opacity": 1,
              duration: 0.2,
            },
            1.06,
          )
          .fromTo(
            notification,
            { autoAlpha: 0, scale: 0.96, x: 16, y: -10 },
            {
              autoAlpha: 1,
              duration: 0.24,
              ease: "power2.out",
              scale: 1,
              x: 0,
              y: 0,
            },
            1.09,
          )
          .to(
            productFrame,
            {
              duration: 0.42,
              ease: "power1.inOut",
              scale: 1.24,
              x: () => centerProduct() - window.innerWidth * 0.1,
              y: () => (window.innerHeight < 860 ? 34 : -32),
            },
            1.24,
          )
          .to(
            heroFocus,
            { autoAlpha: 1, duration: 0.36, ease: "power2.out", y: 0 },
            1.3,
          )
          .to({}, { duration: 0.34 });

        return () => {
          gsap.set(
            [
              heroCopy,
              heroFocus,
              productFrame,
              incoming,
              outgoing,
              outgoingRow,
              lateMessage,
              incomingStage,
              typing,
              notification,
              activeAvatars,
              statusBefore,
              statusAfter,
              theoContact,
              theoBefore,
              theoAfter,
              noraBefore,
              noraAfter,
            ],
            { clearProps: "all" },
          );
        };
      });
    }

    if (
      noiseStory &&
      noiseGate &&
      noiseOrbit &&
      noiseLead &&
      messageNoise &&
      noiseOutput.length > 0
    ) {
      const itemToGateX = (item) => {
        const itemBounds = item.getBoundingClientRect();
        const gateBounds = noiseGate.getBoundingClientRect();
        return (
          gateBounds.left +
          gateBounds.width / 2 -
          (itemBounds.left + itemBounds.width / 2)
        );
      };
      const itemToGateY = (item) => {
        const itemBounds = item.getBoundingClientRect();
        const gateBounds = noiseGate.getBoundingClientRect();
        return (
          gateBounds.top +
          gateBounds.height / 2 -
          (itemBounds.top + itemBounds.height / 2)
        );
      };
      const gateToOutputX = (output) => {
        const gateBounds = noiseGate.getBoundingClientRect();
        const outputBounds = output.getBoundingClientRect();
        return (
          gateBounds.left +
          gateBounds.width / 2 -
          (outputBounds.left + outputBounds.width / 2)
        );
      };
      const gateToOutputY = (output) => {
        const gateBounds = noiseGate.getBoundingClientRect();
        const outputBounds = output.getBoundingClientRect();
        return (
          gateBounds.top +
          gateBounds.height / 2 -
          (outputBounds.top + outputBounds.height / 2)
        );
      };

      const setupNoiseSequence = ({ isMobile, routes, routeOut }) => {
        const noiseTitleLines = gsap.utils.toArray(".noise-story h2 > span");
        gsap.set(noiseOutput, {
          autoAlpha: 0,
          scale: 0.72,
          x: (_, output) => gateToOutputX(output),
          y: (_, output) => gateToOutputY(output),
        });
        gsap.set(noiseRecipient, { autoAlpha: 0.38, scale: 0.9 });
        gsap.set([...routes, routeOut].filter(Boolean), {
          strokeDashoffset: 72,
        });
        const noiseTimeline = gsap.timeline({
          scrollTrigger: isMobile
            ? {
                end: "bottom 22%",
                invalidateOnRefresh: true,
                scrub: 0.75,
                start: "top 72%",
                trigger: noiseStory,
              }
            : {
                anticipatePin: 1,
                end: () => `+=${Math.max(window.innerHeight * 2.4, 1900)}`,
                invalidateOnRefresh: true,
                pin: true,
                scrub: 0.9,
                start: "top top+=68",
                trigger: noiseStory,
              },
        });

        noiseTimeline
          .from(
            noiseTitleLines,
            {
              autoAlpha: 0,
              duration: 0.42,
              stagger: 0.1,
              yPercent: 48,
            },
            0,
          )
          .from(
            noiseLead,
            {
              autoAlpha: 0,
              duration: 0.36,
              ease: "power2.out",
              y: 18,
            },
            0.18,
          )
          .from(noiseSource, { autoAlpha: 0, duration: 0.24, scale: 0.8 }, 0)
          .to(
            routes,
            { duration: 0.58, ease: "none", strokeDashoffset: 0 },
            0.04,
          )
          .from(
            noiseItems,
            {
              autoAlpha: 0,
              duration: 0.32,
              scale: 0.72,
              stagger: 0.055,
              x: isMobile ? 0 : -48,
              y: isMobile ? -42 : 0,
            },
            0.14,
          )
          .to(
            noiseItems,
            {
              duration: 0.82,
              ease: "power1.inOut",
              x: (_, item) => itemToGateX(item),
              y: (_, item) => itemToGateY(item),
            },
            0.44,
          )
          .to(
            noiseOrbit,
            {
              borderRadius: "39% 61% 43% 57% / 62% 38% 62% 38%",
              duration: 0.58,
              rotation: 18,
              scale: 1.12,
            },
            0.68,
          )
          .to(
            noiseRing,
            {
              borderRadius: "61% 39% 48% 52% / 35% 57% 43% 65%",
              duration: 0.68,
              rotation: -24,
              scale: 1.05,
            },
            0.62,
          )
          .to(
            blockedNoise,
            {
              autoAlpha: 0,
              duration: 0.2,
              scale: 0.18,
              stagger: 0.015,
            },
            0.92,
          )
          .to(
            messageNoise,
            {
              autoAlpha: 0,
              duration: 0.18,
              ease: "power1.inOut",
              scale: 0.32,
            },
            1.02,
          )
          .to(
            routeOut,
            { duration: 0.48, ease: "none", strokeDashoffset: 0 },
            1.18,
          )
          .to(
            noiseOutput,
            {
              autoAlpha: 1,
              duration: 0.58,
              ease: "power2.out",
              scale: 1,
              stagger: 0.12,
              x: 0,
              y: 0,
            },
            1.22,
          )
          .to(noiseRecipient, { autoAlpha: 1, duration: 0.38, scale: 1 }, 1.34)
          .to({}, { duration: 0.5 });

        return () => {
          gsap.set(
            [
              ...noiseItems,
              ...noiseOutput,
              ...noiseTitleLines,
              ...routes,
              routeOut,
              noiseOrbit,
              noiseRing,
              noiseLead,
              noiseSource,
              noiseRecipient,
            ].filter(Boolean),
            { clearProps: "all" },
          );
        };
      };

      media.add("(min-width: 681px)", () => {
        return setupNoiseSequence({
          isMobile: false,
          routeOut: outputRoute,
          routes: noiseRoutes,
        });
      });

      media.add("(max-width: 680px)", () => {
        return setupNoiseSequence({
          isMobile: true,
          routeOut: mobileOutputRoute,
          routes: mobileNoiseRoutes,
        });
      });
    }

    media.add("(hover: hover) and (pointer: fine)", () => {
      const magneticElements = gsap.utils.toArray("[data-magnetic]");
      const listeners = magneticElements.map((element) => {
        const moveX = gsap.quickTo(element, "x", {
          duration: 0.28,
          ease: "power3.out",
        });
        const moveY = gsap.quickTo(element, "y", {
          duration: 0.28,
          ease: "power3.out",
        });
        const onMove = (event) => {
          const bounds = element.getBoundingClientRect();
          const strength = element.matches(".button-primary") ? 0.18 : 0.075;
          moveX((event.clientX - bounds.left - bounds.width / 2) * strength);
          moveY((event.clientY - bounds.top - bounds.height / 2) * strength);
        };
        const onLeave = () => {
          moveX(0);
          moveY(0);
        };

        element.addEventListener("pointermove", onMove);
        element.addEventListener("pointerleave", onLeave);
        return () => {
          element.removeEventListener("pointermove", onMove);
          element.removeEventListener("pointerleave", onLeave);
          gsap.set(element, { clearProps: "transform" });
        };
      });

      return () => listeners.forEach((remove) => remove());
    });

    if (guideBoundary && guideTransition) {
      gsap.fromTo(
        guideBoundary,
        { scaleX: 0.08 },
        {
          ease: "none",
          scaleX: 1,
          scrollTrigger: {
            end: "bottom 72%",
            scrub: 0.5,
            start: "top bottom",
            trigger: guideBoundary,
          },
          transformOrigin: "left center",
        },
      );
      gsap.fromTo(
        guideTransition,
        { clipPath: "inset(0 5% 0 5%)", y: 34 },
        {
          clipPath: "inset(0 0% 0 0%)",
          ease: "power2.out",
          scrollTrigger: {
            end: "top 48%",
            scrub: 0.55,
            start: "top 88%",
            trigger: guideTransition,
          },
          y: 0,
        },
      );
    }
  }, document.body);

  const refresh = () => ScrollTrigger.refresh();
  window.addEventListener("load", refresh, { once: true });
  motionRuntime = {
    revert() {
      window.removeEventListener("load", refresh);
      cleanupCallbacks.forEach((cleanup) => cleanup());
      media.revert();
      titleSplits.forEach((split) => split.revert());
      context.revert();
    },
  };
  revealMotionContent();
  if (hasHeroEntrance) {
    window.requestAnimationFrame(() => heroTimeline?.play(0));
  }
}

motionQuery.addEventListener("change", initializeMotion);
window.addEventListener(
  "pagehide",
  (event) => {
    if (!event.persisted) {
      motionRuntime?.revert();
    }
  },
  { once: true },
);
window.addEventListener("pageshow", (event) => {
  if (!event.persisted || !motionRuntime) {
    return;
  }

  window.requestAnimationFrame(() => {
    window.ScrollTrigger?.refresh();
  });
});

if (shouldStartStoryAtTop) {
  window.scrollTo({ left: 0, top: 0 });
  initializeMotion();
  window.addEventListener(
    "load",
    () => {
      window.requestAnimationFrame(() => {
        window.scrollTo({ left: 0, top: 0 });
        window.ScrollTrigger?.refresh(true);
      });
    },
    { once: true },
  );
} else {
  initializeMotion();
}

function scrollToHashTarget() {
  const hash = window.location.hash.slice(1);

  if (!hash) {
    return;
  }

  const target = document.getElementById(decodeURIComponent(hash));

  if (!target) {
    return;
  }

  const scroll = () => {
    target.scrollIntoView({ block: "start" });
  };

  window.requestAnimationFrame(() => {
    scroll();
    window.requestAnimationFrame(scroll);
  });
}

window.addEventListener("hashchange", scrollToHashTarget);
window.addEventListener(
  "load",
  () => {
    scrollToHashTarget();
    window.setTimeout(scrollToHashTarget, 100);
  },
  { once: true },
);
window.addEventListener("pageshow", scrollToHashTarget);
const searchHost = document.querySelector(".header-actions");
if (searchHost) {
  const searchTrigger = document.createElement("button");
  searchTrigger.className = "docs-search-trigger";
  searchTrigger.type = "button";
  searchTrigger.setAttribute("aria-label", "Search this site");
  searchTrigger.innerHTML =
    '<svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10.8" cy="10.8" r="6.3"></circle><path d="m15.4 15.4 4.2 4.2"></path></svg><span>Search</span>';
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform);
  const shortcut = document.createElement("kbd");
  shortcut.textContent = isMac ? "⌘K" : "Ctrl K";
  searchTrigger.append(shortcut);
  const searchDialog = document.createElement("section");
  searchDialog.className = "docs-search";
  searchDialog.hidden = true;
  searchDialog.innerHTML = `
    <button class="docs-search-backdrop" type="button" tabindex="-1" aria-label="Close search"></button>
    <div class="docs-search-panel" role="dialog" aria-modal="true" aria-labelledby="docs-search-title">
      <div class="docs-search-heading">
        <h2 class="docs-search-title" id="docs-search-title">Search Messenger Next</h2>
        <button class="docs-search-close" type="button" aria-label="Close search">×</button>
      </div>
      <label class="docs-search-input-wrap">
        <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10.8" cy="10.8" r="6.3"></circle><path d="m15.4 15.4 4.2 4.2"></path></svg>
        <input class="docs-search-input" type="search" autocomplete="off" placeholder="Search pages and guides…" aria-label="Search pages and guides" aria-controls="docs-search-results">
        <kbd>ESC</kbd>
      </label>
      <p class="docs-search-status" aria-live="polite"></p>
      <div class="docs-search-results" id="docs-search-results" role="region" aria-label="Search results"></div>
      <div class="docs-search-suggestions" aria-label="Suggested searches">
        <span>Try</span>
        <button type="button">install</button>
        <button type="button">keyboard shortcuts</button>
        <button type="button">privacy</button>
      </div>
    </div>`;
  const searchInput = searchDialog.querySelector(".docs-search-input");
  const searchResults = searchDialog.querySelector(".docs-search-results");
  const searchStatus = searchDialog.querySelector(".docs-search-status");
  let searchEntries;
  let searchIndexPromise;
  let selectedSearchResult = -1;
  let previousSearchFocus;
  const getSearchIndex = () => {
    if (!searchIndexPromise) {
      searchIndexPromise = fetch("/search-index.json")
        .then((response) => {
          if (!response.ok) throw new Error("Search index unavailable");
          return response.json();
        })
        .then((entries) => {
          if (
            !Array.isArray(entries) ||
            entries.some(
              (entry) =>
                !entry ||
                typeof entry.url !== "string" ||
                typeof entry.title !== "string" ||
                typeof entry.section !== "string" ||
                typeof entry.text !== "string" ||
                !entry.url.startsWith("/") ||
                entry.url.startsWith("//"),
            )
          ) {
            throw new Error("Invalid search index");
          }
          searchEntries = entries.filter((entry) => {
            try {
              return (
                new URL(entry.url, window.location.origin).origin ===
                window.location.origin
              );
            } catch {
              return false;
            }
          });
        })
        .catch((error) => {
          searchIndexPromise = undefined;
          throw error;
        });
    }
    return searchIndexPromise;
  };
  const closeSearch = () => {
    searchDialog.hidden = true;
    document.body.classList.remove("docs-search-open");
    previousSearchFocus?.focus();
  };
  const searchPanel = searchDialog.querySelector(".docs-search-panel");
  const resumeKey = "docs-search-resume";
  const followSearchResult = () => {
    try {
      const expanded = [
        ...searchResults.querySelectorAll(".docs-search-sections"),
      ]
        .filter((group) => !group.hidden)
        .map((group) => group.id);
      sessionStorage.setItem(
        resumeKey,
        JSON.stringify({
          query: searchInput.value,
          expanded,
          scrollTop: searchPanel.scrollTop,
          time: Date.now(),
        }),
      );
    } catch {
      // Storage may be disabled; navigation must still work.
    }
    closeSearch();
  };
  const takeSearchState = () => {
    try {
      const saved = sessionStorage.getItem(resumeKey);
      sessionStorage.removeItem(resumeKey);
      const state = JSON.parse(saved);
      if (typeof state?.query === "string" && Date.now() - state.time < 300000)
        return state;
    } catch {
      // Start a fresh search if this tab's state is unavailable.
    }
  };
  const loadSearch = (state) => {
    searchStatus.textContent = "Loading search…";
    getSearchIndex()
      .then(() => {
        if (searchDialog.hidden) return;
        renderSearchResults(searchInput.value);
        if (state && state.query === searchInput.value) {
          for (const button of searchResults.querySelectorAll(
            ".docs-search-expand",
          )) {
            if (
              Array.isArray(state.expanded) &&
              state.expanded.includes(button.getAttribute("aria-controls"))
            )
              button.click();
          }
          searchPanel.scrollTop = state.scrollTop || 0;
        }
      })
      .catch(() => {
        if (searchDialog.hidden) return;
        searchStatus.textContent =
          "Search is unavailable. Check your connection and try again.";
        const retry = document.createElement("button");
        retry.className = "docs-search-retry";
        retry.type = "button";
        retry.textContent = "Try again";
        retry.addEventListener("click", () => loadSearch(state));
        searchResults.replaceChildren(retry);
      });
  };
  const openSearch = () => {
    if (!searchDialog.hidden) {
      searchInput.focus();
      return;
    }
    previousSearchFocus = document.activeElement;
    searchDialog.hidden = false;
    document.body.classList.add("docs-search-open");
    const state = takeSearchState();
    searchInput.value = state?.query ?? "";
    searchResults.replaceChildren();
    selectedSearchResult = -1;
    searchInput.focus();
    loadSearch(state);
  };
  const renderSearchResults = (query) => {
    if (!searchEntries) return;
    const terms = query.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
    selectedSearchResult = -1;
    searchResults.replaceChildren();
    delete searchResults.dataset.bestMatchUrl;
    if (!terms.length) {
      searchStatus.textContent = "Search all pages and guides.";
      return;
    }
    const matches = searchEntries
      .map((entry) => {
        const title = entry.title.toLocaleLowerCase();
        const section = entry.section.toLocaleLowerCase();
        const text = entry.text.toLocaleLowerCase();
        const score = terms.reduce((total, term) => {
          if (!`${title} ${section} ${text}`.includes(term)) return -Infinity;
          return (
            total +
            (title.includes(term) ? 8 : 0) +
            (section.includes(term) ? 4 : 0) +
            (text.includes(term) ? 1 : 0)
          );
        }, 0);
        const titleOnly =
          entry.section &&
          !terms.some((term) => section.includes(term) || text.includes(term));
        return { entry, score: titleOnly ? 0 : score };
      })
      .filter(({ score }) => Number.isFinite(score) && score > 0)
      .sort(
        (a, b) =>
          b.score - a.score || a.entry.title.localeCompare(b.entry.title),
      );
    const pages = new Map();
    for (const { entry } of matches) {
      const page = entry.url.split("#", 1)[0];
      const best = pages.get(page);
      if (best) best.matches.push(entry);
      else pages.set(page, { entry, matches: [entry] });
    }
    const categories = ["Best match", "Highly relevant", "Related"];
    const ranked = [...pages.values()]
      .map((page) => {
        const title = page.entry.title.toLocaleLowerCase();
        const titleMatch = terms.every((term) => title.includes(term));
        const category = titleMatch ? 0 : page.matches.length > 1 ? 1 : 2;
        return { ...page, category };
      })
      .sort((a, b) => a.category - b.category)
      .slice(0, 8);
    searchStatus.textContent = ranked.length
      ? `${ranked.length} ${ranked.length === 1 ? "page" : "pages"}`
      : "No results. Try a different search.";
    const appendHighlightedText = (element, text) => {
      const escapedTerms = [...new Set(terms)].map((term) =>
        term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      );
      if (!escapedTerms.length) {
        element.textContent = text;
        return;
      }
      const expression = new RegExp(`(${escapedTerms.join("|")})`, "gi");
      let offset = 0;
      for (const match of text.matchAll(expression)) {
        element.append(
          document.createTextNode(text.slice(offset, match.index)),
        );
        const mark = document.createElement("mark");
        mark.textContent = match[0];
        element.append(mark);
        offset = match.index + match[0].length;
      }
      element.append(document.createTextNode(text.slice(offset)));
    };
    const makeSnippet = (text) => {
      if (!text) return "";
      const lower = text.toLocaleLowerCase();
      const firstMatch = terms
        .map((term) => lower.indexOf(term))
        .filter((position) => position >= 0)
        .sort((a, b) => a - b)[0];
      const start = Math.max(0, (firstMatch ?? 0) - 48);
      const end = Math.min(text.length, start + 150);
      return `${start ? "…" : ""}${text.slice(start, end)}${end < text.length ? "…" : ""}`;
    };
    ranked.forEach(({ entry, matches: pageMatches, category }, index) => {
      if (category !== ranked[index - 1]?.category) {
        const label = document.createElement("h3");
        label.className = "docs-search-category";
        label.textContent = categories[category];
        searchResults.append(label);
      }
      if (index === 0) {
        const bestUrl = new URL(entry.url, window.location.origin);
        searchResults.dataset.bestMatchUrl = `${bestUrl.pathname}${bestUrl.search}${bestUrl.hash}`;
      }
      const page = document.createElement("div");
      page.className = "docs-search-page";
      const heading = document.createElement("div");
      heading.className = "docs-search-page-heading";
      const link = document.createElement("a");
      link.className = "docs-search-result";
      const title = document.createElement("strong");
      appendHighlightedText(title, entry.title);
      link.append(title);
      const expand = document.createElement("button");
      expand.className = "docs-search-expand";
      expand.type = "button";
      expand.setAttribute("aria-expanded", "false");
      expand.setAttribute("aria-controls", `docs-search-sections-${index}`);
      expand.textContent = `${pageMatches.length} ${pageMatches.length === 1 ? "match" : "matches"} ▾`;
      const sections = document.createElement("div");
      sections.className = "docs-search-sections";
      sections.id = `docs-search-sections-${index}`;
      sections.hidden = true;
      heading.append(link);
      page.append(heading);
      pageMatches.slice(0, 5).forEach((match, position) => {
        const sectionLink = position === 0 ? link : document.createElement("a");
        if (position !== 0) sectionLink.className = "docs-search-section";
        const matchUrl = new URL(match.url, window.location.origin);
        sectionLink.href = `${matchUrl.pathname}${matchUrl.search}${matchUrl.hash}`;
        if (match.section || !match.text) {
          const sectionTitle = document.createElement("strong");
          appendHighlightedText(sectionTitle, match.section || "Overview");
          sectionLink.append(sectionTitle);
        }
        const snippet = makeSnippet(match.text);
        if (snippet) {
          const context = document.createElement("span");
          appendHighlightedText(context, snippet);
          sectionLink.append(context);
        }
        if (position !== 0) sections.append(sectionLink);
      });
      searchResults.append(page);
      if (pageMatches.length === 1) return;
      expand.addEventListener("click", () => {
        const expanded = expand.getAttribute("aria-expanded") === "true";
        expand.setAttribute("aria-expanded", String(!expanded));
        sections.hidden = expanded;
        expand.textContent = `${pageMatches.length} ${pageMatches.length === 1 ? "match" : "matches"} ${expanded ? "▾" : "▴"}`;
      });
      heading.append(expand);
      page.append(sections);
    });
  };
  searchTrigger.addEventListener("click", openSearch);
  searchDialog
    .querySelector(".docs-search-backdrop")
    .addEventListener("click", closeSearch);
  searchDialog
    .querySelector(".docs-search-close")
    .addEventListener("click", closeSearch);
  searchInput.addEventListener("input", () => {
    if (searchEntries) renderSearchResults(searchInput.value);
  });
  searchInput.addEventListener("dblclick", () => {
    searchInput.value = "";
    renderSearchResults("");
  });
  searchDialog
    .querySelectorAll(".docs-search-suggestions button")
    .forEach((button) => {
      button.addEventListener("click", () => {
        searchInput.value = button.textContent;
        renderSearchResults(searchInput.value);
        searchInput.focus();
      });
    });
  searchResults.addEventListener("click", (event) => {
    if (event.target.closest("a")) followSearchResult();
  });
  document.addEventListener("keydown", (event) => {
    const isTyping =
      event.target instanceof HTMLElement &&
      (event.target.matches("input, textarea, select") ||
        event.target.isContentEditable);
    if (
      !searchDialog.hidden &&
      (event.key === "Escape" || event.key === "Esc")
    ) {
      event.preventDefault();
      closeSearch();
      return;
    }
    if (!searchDialog.hidden && event.key === "Tab") {
      const focusable = [
        ...searchDialog.querySelectorAll(
          'button:not([tabindex="-1"]), input, a[href]',
        ),
      ].filter((element) => !element.disabled && element.offsetParent);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
      return;
    }
    if (
      !searchDialog.hidden &&
      (event.key === "ArrowDown" || event.key === "ArrowUp") &&
      (event.target === searchInput ||
        event.target.matches?.(".docs-search-result, .docs-search-section"))
    ) {
      const results = [
        ...searchResults.querySelectorAll(
          ".docs-search-result, .docs-search-section",
        ),
      ].filter((link) => !link.closest("[hidden]"));
      if (!results.length) return;
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      const currentIndex = results.indexOf(document.activeElement);
      selectedSearchResult =
        currentIndex >= 0
          ? (currentIndex + direction + results.length) % results.length
          : direction > 0
            ? 0
            : results.length - 1;
      results[selectedSearchResult].focus();
      return;
    }
    if (
      !searchDialog.hidden &&
      event.key === "Enter" &&
      event.target === searchInput
    ) {
      if (searchResults.dataset.bestMatchUrl) {
        event.preventDefault();
        followSearchResult();
        window.location.assign(searchResults.dataset.bestMatchUrl);
      }
      return;
    }
    if (
      !isTyping &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey &&
      event.key === "/"
    ) {
      event.preventDefault();
      openSearch();
    } else if (
      (event.ctrlKey || event.metaKey) &&
      event.key.toLowerCase() === "k"
    ) {
      event.preventDefault();
      openSearch();
    }
  });
  searchHost.prepend(searchTrigger);
  document.body.append(searchDialog);
}

async function copyText(value) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }

  const input = document.createElement("textarea");
  input.value = value;
  input.setAttribute("readonly", "");
  input.style.position = "fixed";
  input.style.opacity = "0";
  document.body.append(input);
  try {
    input.select();
    if (!document.execCommand("copy")) throw new Error("Copy failed");
  } finally {
    input.remove();
  }
}

document.querySelectorAll("[data-copy]").forEach((button) => {
  const originalLabel = button.textContent;
  let resetTimer;

  button.addEventListener("click", async () => {
    try {
      await copyText(button.dataset.copy);
      button.textContent = "Copied";
    } catch {
      button.textContent = "Copy failed";
    }

    window.clearTimeout(resetTimer);
    resetTimer = window.setTimeout(() => {
      button.textContent = originalLabel;
    }, 1800);
  });
});

const blogToc = document.querySelector(".blog-toc");

if (blogToc) {
  const tocLinks = [...blogToc.querySelectorAll('a[href^="#"]')];
  const tocSections = tocLinks
    .map((link) =>
      document.getElementById(decodeURIComponent(link.hash.slice(1))),
    )
    .filter(Boolean);
  let tocTicking = false;

  const setActiveTocLink = (activeId) => {
    tocLinks.forEach((link) => {
      if (link.hash === `#${activeId}`) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  };

  const updateActiveTocLink = () => {
    tocTicking = false;
    if (!tocSections.length) {
      return;
    }

    const headerOffset =
      document.querySelector(".site-header")?.getBoundingClientRect().height ??
      0;
    const threshold = Math.max(120, headerOffset + 48);
    let current = tocSections[0];

    for (const section of tocSections) {
      if (section.getBoundingClientRect().top <= threshold) {
        current = section;
      } else {
        break;
      }
    }

    const atBottom =
      window.innerHeight + window.scrollY >=
      document.documentElement.scrollHeight - 4;

    if (atBottom) {
      current = tocSections[tocSections.length - 1];
    }

    setActiveTocLink(current.id);
  };

  const requestTocUpdate = () => {
    if (tocTicking) {
      return;
    }
    tocTicking = true;
    window.requestAnimationFrame(updateActiveTocLink);
  };

  window.addEventListener("scroll", requestTocUpdate, { passive: true });
  window.addEventListener("resize", requestTocUpdate);
  window.addEventListener("load", requestTocUpdate, { once: true });
  requestTocUpdate();
}
