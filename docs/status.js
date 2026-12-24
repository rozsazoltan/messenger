(() => {
  const PLATFORM_ORG_ID = "messenger";
  const orgsUrl = "/metastatus-data/orgs.json";
  const outagesUrl = "/metastatus-data/outages/messenger.json";
  const refreshButton = document.getElementById("status-refresh");
  const updatedLabel = document.getElementById("status-updated");
  const loadingEl = document.getElementById("status-loading");
  const errorEl = document.getElementById("status-error");
  const contentEl = document.getElementById("status-platform-content");
  const summaryPlatform = document.getElementById("status-summary-platform");
  const badgeEl = document.getElementById("status-platform-badge");
  const badgeTextEl = document.getElementById("status-platform-badge-text");
  const orgNameEl = document.getElementById("status-org-name");
  const componentsEl = document.getElementById("status-components");
  const incidentsEl = document.getElementById("status-incidents");
  const incidentListEl = document.getElementById("status-incident-list");

  if (
    !refreshButton ||
    !updatedLabel ||
    !loadingEl ||
    !errorEl ||
    !contentEl ||
    !summaryPlatform ||
    !badgeEl ||
    !badgeTextEl ||
    !orgNameEl ||
    !componentsEl ||
    !incidentsEl ||
    !incidentListEl
  ) {
    return;
  }

  let loading = false;
  let hasData = false;

  function classifyStatus(status) {
    const value = String(status ?? "")
      .trim()
      .toLowerCase();
    if (!value) return "neutral";
    if (
      value.includes("no known issues") ||
      value.includes("operational") ||
      value.includes("resolved") ||
      value.includes("available")
    ) {
      return "ok";
    }
    if (
      value.includes("outage") ||
      value.includes("critical") ||
      value.includes("major") ||
      value.includes("high disruption") ||
      value.includes("down")
    ) {
      return "critical";
    }
    if (
      value.includes("disruption") ||
      value.includes("degraded") ||
      value.includes("performance") ||
      value.includes("issue") ||
      value.includes("investigating") ||
      value.includes("monitoring")
    ) {
      return "warn";
    }
    return "neutral";
  }

  function summarizeStatuses(statuses) {
    const graded = statuses.map((value) => ({
      value: String(value ?? "").trim(),
      tone: classifyStatus(value),
    }));
    return (
      graded.find((entry) => entry.tone === "critical") ||
      graded.find((entry) => entry.tone === "warn") ||
      graded.find((entry) => entry.tone === "ok") || {
        value: graded[0]?.value || "Status unknown",
        tone: "neutral",
      }
    );
  }

  function formatDate(value) {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return date.toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  function setSummary(text, tone) {
    summaryPlatform.className = `status-pill status-pill-${tone}`;
    const dot = document.createElement("span");
    dot.className = "status-dot";
    dot.setAttribute("aria-hidden", "true");
    summaryPlatform.replaceChildren(dot, document.createTextNode(text));
  }

  function setBadge(text, tone) {
    badgeEl.className = `status-badge status-badge-${tone}`;
    badgeTextEl.textContent = text;
  }

  function renderPlatform(org, outages) {
    const services = Array.isArray(org.services) ? org.services : [];
    const summary = summarizeStatuses(
      services.map((service) => service.status),
    );
    orgNameEl.textContent = org.name || "Messenger Platform";
    setBadge(summary.value, summary.tone);
    setSummary(`Messenger Platform: ${summary.value}`, summary.tone);

    componentsEl.replaceChildren();
    if (services.length === 0) {
      const empty = document.createElement("p");
      empty.className = "status-component-status";
      empty.textContent = "No component details were reported.";
      componentsEl.append(empty);
    } else {
      for (const service of services) {
        const tone = classifyStatus(service.status);
        const row = document.createElement("div");
        row.className = `status-component is-${tone}`;
        const name = document.createElement("span");
        name.className = "status-component-name";
        name.textContent = service.name || "Messenger Platform";
        const status = document.createElement("span");
        status.className = "status-component-status";
        const statusText = String(service.status || "Status unknown");
        status.textContent =
          service.time && tone !== "ok"
            ? `${statusText} · ${formatDate(service.time)}`
            : statusText;
        row.append(name, status);
        componentsEl.append(row);
      }
    }

    const incidents = Array.isArray(outages) ? outages : [];
    incidentListEl.replaceChildren();
    if (incidents.length === 0) {
      incidentsEl.hidden = true;
    } else {
      incidentsEl.hidden = false;
      for (const incident of incidents) {
        const posts = Array.isArray(incident.posts) ? incident.posts : [];
        const latest = posts[0] ?? {};
        const card = document.createElement("div");
        card.className = "status-incident";
        const head = document.createElement("div");
        head.className = "status-incident-head";
        const status = document.createElement("span");
        status.className = "status-incident-status";
        status.textContent = String(
          latest.status || incident.status || "Active incident",
        );
        const time = document.createElement("span");
        time.className = "status-incident-time";
        time.textContent = formatDate(latest.time || incident.time);
        head.append(status, time);
        card.append(head);
        const body = document.createElement("p");
        body.textContent = String(
          latest.description ||
            incident.description ||
            "Meta is investigating an issue affecting Messenger Platform.",
        );
        card.append(body);
        incidentListEl.append(card);
      }
    }

    contentEl.hidden = false;
    loadingEl.hidden = true;
    errorEl.hidden = true;
    updatedLabel.textContent = `Updated ${new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })}`;
    hasData = true;
  }

  async function loadStatus() {
    if (loading) return;
    loading = true;
    refreshButton.disabled = true;
    refreshButton.setAttribute("aria-busy", "true");
    errorEl.hidden = true;
    if (!hasData) {
      loadingEl.hidden = false;
      contentEl.hidden = true;
    }

    try {
      const stamp = Date.now();
      const [orgsResponse, outagesResponse] = await Promise.all([
        fetch(`${orgsUrl}?t=${stamp}`, { cache: "no-store" }),
        fetch(`${outagesUrl}?t=${stamp}`, { cache: "no-store" }),
      ]);
      if (!orgsResponse.ok) {
        throw new Error(`Status API returned HTTP ${orgsResponse.status}`);
      }
      const orgs = await orgsResponse.json();
      const org = Array.isArray(orgs)
        ? orgs.find((entry) => entry && entry.id === PLATFORM_ORG_ID)
        : null;
      if (!org) {
        throw new Error("Messenger Platform was not found in the status data.");
      }
      let outages = [];
      if (outagesResponse.ok) {
        try {
          const parsed = await outagesResponse.json();
          if (Array.isArray(parsed)) outages = parsed;
        } catch {
          outages = [];
        }
      }
      renderPlatform(org, outages);
    } catch {
      errorEl.textContent =
        "Unable to load Messenger Platform status right now. Check your internet connection and press Refresh to try again.";
      errorEl.hidden = false;
      loadingEl.hidden = true;
      if (!hasData) {
        setSummary("Messenger Platform: unavailable", "neutral");
        setBadge("Unavailable", "neutral");
      }
    } finally {
      loading = false;
      refreshButton.disabled = false;
      refreshButton.removeAttribute("aria-busy");
    }
  }

  refreshButton.addEventListener("click", loadStatus);
  loadStatus();
})();
