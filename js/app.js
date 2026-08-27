(function () {
  const daysEl = document.getElementById("days");
  const panel = document.getElementById("panel");
  const panelBody = document.getElementById("panel-body");
  const routes = window.ROUTES;
  let current = null;

  function chapterFor(day) {
    return window.TRIP.chapters.find((c) => c.id === day.chapter);
  }

  function firstImage(day) {
    const hit = day.attractions.find((a) => a.image);
    return hit ? hit.image : "images/cover.jpg";
  }

  function renderItinerary() {
    const frag = document.createDocumentFragment();
    let lastChapter = null;
    window.TRIP.days.forEach((day) => {
      if (day.chapter !== lastChapter) {
        lastChapter = day.chapter;
        const ch = chapterFor(day);
        const wrap = document.createElement("section");
        wrap.className = "chapter";
        wrap.id = ch.id;
        wrap.innerHTML = `
          <img src="${ch.image}" alt="${ch.title}">
          <div class="veil"></div>
          <div class="chapter-copy">
            <p class="label">${ch.label} · ${ch.days}</p>
            <h2>${ch.title}</h2>
            <em>${ch.en}</em>
          </div>`;
        frag.appendChild(wrap);
      }
      const btn = document.createElement("button");
      btn.className = "day-row";
      btn.type = "button";
      btn.dataset.id = String(day.id);
      btn.innerHTML = `
        <span class="day-num">D${day.id}</span>
        <div>
          <h3>${day.title}</h3>
          <p class="sum">${day.summary}</p>
        </div>
        <div class="day-meta">宿 ${day.stay}${day.distance !== "—" ? " · " + day.distance : ""}</div>
        <img class="thumb" src="${firstImage(day)}" alt="">`;
      btn.addEventListener("click", () => openDay(day.id));
      frag.appendChild(btn);
    });
    daysEl.appendChild(frag);
  }

  function photoHtml(src, alt) {
    if (!src) return "";
    return `<div class="attraction-photo-wrap"><img class="attraction-photo" src="${src}" alt="${alt}"></div>`;
  }

  function attractionHtml(a) {
    const photo = photoHtml(a.image, a.name);
    const extra = a.extraImage ? photoHtml(a.extraImage, a.name) : "";
    const quote = a.quote ? `<p class="quote">${a.quote}</p>` : "";
    const tips = a.tips ? `<p class="tips">${a.tips}</p>` : "";
    const kicker = a.role === "eat" ? `<p class="eat-kicker">吃饭推荐</p>` : "";
    const links = (a.links || [])
      .map(
        (l) =>
          `<a class="ext-link" href="${l.href}" target="_blank" rel="noopener noreferrer">${l.label}</a>`,
      )
      .join("");
    const linkRow = links ? `<div class="ext-links">${links}</div>` : "";
    const cls = a.role === "eat" ? "attraction eat-article" : "attraction";
    return `<article class="${cls}">
      ${photo}${extra}
      <div class="attraction-copy">
        ${kicker}
        <p class="en">${a.nameEn || ""}</p>
        <h3>${a.name}</h3>
        ${quote}
        <p>${a.body}</p>
        ${tips}
        ${linkRow}
      </div>
    </article>`;
  }

  function stayPoint(day) {
    return window.TRIP.overnights.find((x) => x.name === day.stay) || null;
  }

  function formatCoord(lat, lon) {
    const ns = lat >= 0 ? "N" : "S";
    const ew = lon >= 0 ? "E" : "W";
    return `${Math.abs(lat).toFixed(2)}°${ns} · ${Math.abs(lon).toFixed(2)}°${ew}`;
  }

  function locatorHtml(day) {
    const ch = chapterFor(day);
    const stay = stayPoint(day);
    const coord = stay ? formatCoord(stay.lat, stay.lon) : "";
    return `
      <div class="day-locator">
        <div class="day-locator-map" id="day-locator-map" role="img" aria-label="${day.stay}位置"></div>
        <div class="day-locator-meta">
          <p class="loc-region">${ch ? ch.title : ""}</p>
          <p class="loc-place">${day.stay}</p>
          <p class="loc-route">${day.title}</p>
          ${coord ? `<p class="loc-coord">${coord}</p>` : ""}
        </div>
      </div>`;
  }

  function eatHtml(day) {
    if (!day.eat) return "";
    return attractionHtml({ ...day.eat, role: "eat" });
  }

  function renderDayJumps() {
    const wrap = document.getElementById("day-jumps");
    wrap.innerHTML = "";
    window.TRIP.days.forEach((day) => {
      const btn = document.createElement("button");
      btn.className = "day-jump";
      btn.type = "button";
      btn.dataset.id = String(day.id);
      const eat = day.eat ? day.eat.name : "";
      btn.innerHTML = `
        <span class="jump-num">D${day.id}</span>
        <span class="jump-title">${day.title}</span>
        ${eat ? `<span class="jump-eat">吃 · ${eat}</span>` : ""}`;
      btn.addEventListener("click", () => openDay(day.id));
      wrap.appendChild(btn);
    });
  }

  function markCurrent(id) {
    document.querySelectorAll(".day-row").forEach((el) => {
      el.classList.toggle("on", Number(el.dataset.id) === id);
    });
    document.querySelectorAll(".day-jump").forEach((el) => {
      el.classList.toggle("on", Number(el.dataset.id) === id);
    });
    if (window.matchMedia("(min-width: 901px)").matches) {
      const jump = document.querySelector(`.day-jump[data-id="${id}"]`);
      if (jump) jump.scrollIntoView({ block: "nearest" });
      const row = document.querySelector(`.day-row[data-id="${id}"]`);
      if (row) row.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }

  function renderPanel(day) {
    if (window.TripMap.destroyLocator) window.TripMap.destroyLocator();
    panelBody.innerHTML = `
      <div class="panel-toolbar">
        <button class="panel-close" type="button" data-close>← 返回</button>
        <div class="nav-btns">
          <button class="ghost" type="button" data-prev ${day.id === 1 ? "disabled" : ""}>上一天</button>
          <button class="ghost" type="button" data-next ${day.id === 20 ? "disabled" : ""}>下一天</button>
        </div>
      </div>
      <div class="panel-scroll">
        <p class="day-kicker"><strong>D${day.id}</strong> · 住宿 ${day.stay} · 里程 ${day.distance} · 行车 ${day.drive}</p>
        ${locatorHtml(day)}
        ${day.attractions.map(attractionHtml).join("")}
        ${eatHtml(day)}
      </div>
      <div class="panel-dock">
        <button type="button" data-close>返回行程</button>
      </div>
    `;
    panel.classList.add("open");
    document.body.style.overflow = "hidden";
    document.body.classList.add("panel-open");
    panelBody.scrollTop = 0;
    const scroller = panelBody.querySelector(".panel-scroll");
    if (scroller) scroller.scrollTop = 0;
    markCurrent(day.id);
    if (routes && window.TripMap.renderLocator) {
      window.TripMap.renderLocator(
        document.getElementById("day-locator-map"),
        day.id,
        routes,
      );
    }
    panelBody.classList.remove("enter");
    void panelBody.offsetWidth;
    panelBody.classList.add("enter");
  }

  function openDay(id, opts) {
    const day = window.TRIP.days[id - 1];
    if (!day) return;
    current = id;
    renderPanel(day);
    if (routes) window.TripMap.selectDay(id, routes);
    if (!opts || !opts.fromPop) {
      const state = { panel: true, day: id };
      if (history.state && history.state.panel) history.replaceState(state, "");
      else history.pushState(state, "");
    }
  }

  function closePanel(opts) {
    const wasOpen = panel.classList.contains("open");
    if (window.TripMap.destroyLocator) window.TripMap.destroyLocator();
    panel.classList.remove("open");
    document.body.style.overflow = "";
    document.body.classList.remove("panel-open");
    document
      .querySelectorAll(".day-row, .day-jump")
      .forEach((el) => el.classList.remove("on"));
    if (routes) window.TripMap.showAll();
    current = null;
    if (
      wasOpen &&
      !(opts && opts.fromPop) &&
      history.state &&
      history.state.panel
    ) {
      history.back();
    }
  }

  function openDayFromMap(id, sourceEl) {
    const node =
      sourceEl && sourceEl.closest
        ? sourceEl.closest(".map-stop") || sourceEl
        : sourceEl;
    if (node && node.classList) node.classList.add("is-launch");
    const thumb = node && node.querySelector ? node.querySelector("img") : null;
    if (!thumb) {
      openDay(id);
      return;
    }
    const rect = thumb.getBoundingClientRect();
    const ghost = document.createElement("img");
    ghost.className = "fly-ghost";
    ghost.src = thumb.currentSrc || thumb.src;
    ghost.alt = "";
    ghost.style.left = `${rect.left}px`;
    ghost.style.top = `${rect.top}px`;
    ghost.style.width = `${rect.width}px`;
    ghost.style.height = `${rect.height}px`;
    document.body.appendChild(ghost);
    const destLeft = Math.round(window.innerWidth * 0.52);
    requestAnimationFrame(() => {
      ghost.style.left = `${destLeft}px`;
      ghost.style.top = "10vh";
      ghost.style.width = "280px";
      ghost.style.height = "180px";
      ghost.style.opacity = "0.2";
    });
    window.setTimeout(() => {
      ghost.remove();
      openDay(id);
    }, 380);
  }

  window.openDay = openDay;
  window.openDayFromMap = openDayFromMap;

  panel.addEventListener("click", (e) => {
    if (
      e.target.closest("[data-close]") ||
      e.target.classList.contains("panel-backdrop")
    )
      closePanel();
    if (e.target.closest("[data-prev]") && current > 1) openDay(current - 1);
    if (e.target.closest("[data-next]") && current < 20) openDay(current + 1);
  });
  document.addEventListener("keydown", (e) => {
    if (!panel.classList.contains("open")) return;
    if (e.key === "Escape") closePanel();
    if (e.key === "ArrowLeft" && current > 1) openDay(current - 1);
    if (e.key === "ArrowRight" && current < 20) openDay(current + 1);
  });
  window.addEventListener("popstate", () => {
    if (history.state && history.state.panel && history.state.day) {
      openDay(history.state.day, { fromPop: true });
    } else {
      closePanel({ fromPop: true });
    }
  });

  renderDayJumps();
  renderItinerary();

  if (routes) {
    window.TripMap.init("map", routes);
  } else {
    document.getElementById("map").textContent = "地图数据未加载。";
  }
})();
