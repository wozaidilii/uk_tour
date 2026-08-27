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

  function attractionHtml(a) {
    const photo = a.image
      ? `<img class="attraction-photo" src="${a.image}" alt="${a.name}">`
      : "";
    const extra = a.extraImage
      ? `<img class="attraction-photo" src="${a.extraImage}" alt="">`
      : "";
    const quote = a.quote ? `<p class="quote">${a.quote}</p>` : "";
    return `<article class="attraction">
      ${photo}${extra}
      <div class="attraction-copy">
        <p class="en">${a.nameEn || ""}</p>
        <h3>${a.name}</h3>
        ${quote}
        <p>${a.body}</p>
      </div>
    </article>`;
  }

  function renderPanel(day) {
    panelBody.innerHTML = `
      <div class="panel-toolbar">
        <button class="ghost" type="button" data-close>关闭</button>
        <div class="nav-btns">
          <button class="ghost" type="button" data-prev ${day.id === 1 ? "disabled" : ""}>上一天</button>
          <button class="ghost" type="button" data-next ${day.id === 20 ? "disabled" : ""}>下一天</button>
        </div>
      </div>
      <p class="day-kicker"><strong>D${day.id}</strong> · 住宿 ${day.stay} · 里程 ${day.distance} · 行车 ${day.drive}</p>
      ${day.attractions.map(attractionHtml).join("")}
    `;
    panel.classList.add("open");
    document.body.style.overflow = "hidden";
    panelBody.scrollTop = 0;
    document.querySelectorAll(".day-row").forEach((el) => {
      el.classList.toggle("on", Number(el.dataset.id) === day.id);
    });
  }

  function openDay(id) {
    const day = window.TRIP.days[id - 1];
    if (!day) return;
    current = id;
    renderPanel(day);
    document.getElementById("btn-all").classList.remove("on");
    if (routes) window.TripMap.selectDay(id, routes);
  }

  function closePanel() {
    panel.classList.remove("open");
    document.body.style.overflow = "";
    document
      .querySelectorAll(".day-row")
      .forEach((el) => el.classList.remove("on"));
    document.getElementById("btn-all").classList.add("on");
    if (routes) window.TripMap.showAll();
    current = null;
  }

  function openGoogle() {
    const id = current || 2;
    const stops = window.TRIP.googleStops[id] || ["London, UK"];
    const url =
      "https://www.google.com/maps/dir/" +
      stops.map(encodeURIComponent).join("/");
    window.open(url, "_blank");
  }

  window.openDay = openDay;

  document.getElementById("btn-all").addEventListener("click", closePanel);
  document.getElementById("btn-google").addEventListener("click", openGoogle);
  panel.addEventListener("click", (e) => {
    if (
      e.target.dataset.close !== undefined ||
      e.target.classList.contains("panel-backdrop")
    )
      closePanel();
    if (e.target.dataset.prev !== undefined && current > 1)
      openDay(current - 1);
    if (e.target.dataset.next !== undefined && current < 20)
      openDay(current + 1);
  });
  document.addEventListener("keydown", (e) => {
    if (!panel.classList.contains("open")) return;
    if (e.key === "Escape") closePanel();
    if (e.key === "ArrowLeft" && current > 1) openDay(current - 1);
    if (e.key === "ArrowRight" && current < 20) openDay(current + 1);
  });

  renderItinerary();

  if (routes) {
    window.TripMap.init("map", routes);
  } else {
    document.getElementById("map").textContent = "地图数据未加载。";
  }
})();
