window.TripMap = (function () {
  let map,
    mainLayer,
    dayLayer,
    locatorMap,
    selected = "all";

  // Great Britain box: east of Ireland’s west coast, west of the Low Countries,
  // north of the Channel. A rectangle cannot exclude Ireland (same longitude as Skye).
  const UK_SW = [50.15, -6.85];
  const UK_NE = [58.4, 1.55];

  const mainStyle = {
    color: "#1f5fbf",
    weight: 4,
    opacity: 0.88,
    dashArray: null,
  };
  const dimStyle = {
    color: "#1f5fbf",
    weight: 3,
    opacity: 0.28,
    dashArray: null,
  };
  const spurStyle = {
    color: "#1f5fbf",
    weight: 3,
    opacity: 0.7,
    dashArray: "6 6",
  };
  const dayStyle = {
    color: "#9a3d2c",
    weight: 5,
    opacity: 0.95,
    dashArray: null,
  };

  function ukBounds() {
    return L.latLngBounds(UK_SW, UK_NE);
  }

  async function init(el, routes) {
    const bounds = ukBounds();
    map = L.map(el, {
      zoomControl: true,
      scrollWheelZoom: false,
      maxBounds: bounds.pad(0.04),
      maxBoundsViscosity: 1,
      minZoom: 5,
      maxZoom: 12,
      worldCopyJump: false,
    });
    const streets = L.tileLayer(
      "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        attribution: "&copy; OpenStreetMap",
        maxZoom: 19,
      },
    );
    const satellite = L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      { attribution: "Tiles &copy; Esri", maxZoom: 19 },
    );
    streets.addTo(map);
    L.control
      .layers({ 街道地图: streets, 卫星影像: satellite }, null, {
        position: "topright",
      })
      .addTo(map);

    mainLayer = L.layerGroup();
    ["south", "north", "highlands", "return"].forEach((k) => {
      L.polyline(routes.main[k], mainStyle).addTo(mainLayer);
    });
    Object.values(routes.spurs).forEach((pts) => {
      L.polyline(pts, spurStyle).addTo(mainLayer);
    });
    mainLayer.addTo(map);

    window.TRIP.overnights.forEach((s) => {
      const day = Number(String(s.days).replace("D", "").split(/[·–-]/)[0]);
      const tripDay = window.TRIP.days[day - 1];
      const img =
        (tripDay && tripDay.attractions.find((a) => a.image)?.image) ||
        "images/cover.jpg";
      const eatName = tripDay && tripDay.eat && tripDay.eat.name;
      const icon = L.divIcon({
        className: "map-stop-icon",
        html: `<button class="map-stop" type="button" data-day="${day}">
            <img src="${img}" alt="">
            <span class="pin">${s.n}</span>
            <span class="map-stop-card">
              <strong>${s.name}</strong>
              <em>${s.days}</em>
              ${eatName ? `<span>${eatName}</span>` : ""}
            </span>
          </button>`,
        iconSize: [58, 44],
        iconAnchor: [29, 44],
      });
      L.marker([s.lat, s.lon], {
        icon,
        zIndexOffset: 400,
      })
        .on("click", (e) => {
          if (!Number.isFinite(day)) return;
          const src =
            e.originalEvent && e.originalEvent.target
              ? e.originalEvent.target.closest(".map-stop")
              : null;
          if (window.openDayFromMap) window.openDayFromMap(day, src);
          else window.openDay(day);
        })
        .addTo(map);
    });
    window.TRIP.waypoints.forEach((s) => {
      const icon = L.divIcon({
        className: "",
        html: `<div class="pin dot"></div>`,
        iconSize: [10, 10],
        iconAnchor: [5, 5],
      });
      const marker = L.marker([s.lat, s.lon], { icon });
      if (Number.isFinite(s.day)) {
        marker.on("click", () => {
          if (window.openDayFromMap) window.openDayFromMap(s.day);
          else window.openDay(s.day);
        });
      } else {
        marker.bindPopup(s.name);
      }
      marker.addTo(map);
    });

    const routeBounds = L.featureGroup(mainLayer.getLayers()).getBounds();
    map.invalidateSize();
    map.setView(routeBounds.getCenter(), 7);
    map.setMinZoom(6);
    map.on("drag", () => {
      map.panInsideBounds(bounds, { animate: false });
    });
    map.on("click", () => map.scrollWheelZoom.enable());
    return { selectDay, showAll, renderLocator, destroyLocator };
  }

  function clearDay() {
    if (dayLayer) {
      map.removeLayer(dayLayer);
      dayLayer = null;
    }
  }

  function selectDay(id, routes) {
    selected = id;
    clearDay();
    mainLayer.eachLayer((layer) => {
      const isSpur = Boolean(layer.options.dashArray);
      layer.setStyle(isSpur ? { ...spurStyle, opacity: 0.22 } : dimStyle);
    });
    const pts = routes.days[String(id)];
    if (pts && pts.length) {
      dayLayer = L.polyline(pts, dayStyle).addTo(map);
    }
  }

  function showAll() {
    selected = "all";
    clearDay();
    mainLayer.eachLayer((layer) => {
      const isSpur = Boolean(layer.options.dashArray);
      layer.setStyle(isSpur ? spurStyle : mainStyle);
    });
    map.setView(
      L.featureGroup(mainLayer.getLayers()).getBounds().getCenter(),
      7,
    );
  }

  function stayForDay(id) {
    const day = window.TRIP.days[id - 1];
    if (!day) return null;
    return window.TRIP.overnights.find((x) => x.name === day.stay) || null;
  }

  function destroyLocator() {
    if (locatorMap) {
      locatorMap.remove();
      locatorMap = null;
    }
  }

  function renderLocator(el, id, routes) {
    destroyLocator();
    if (!el) return;
    const pts = routes && routes.days[String(id)];
    const stay = stayForDay(id);
    locatorMap = L.map(el, {
      zoomControl: false,
      attributionControl: false,
      dragging: false,
      scrollWheelZoom: false,
      doubleClickZoom: false,
      boxZoom: false,
      keyboard: false,
    });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 16,
    }).addTo(locatorMap);

    if (pts && pts.length) {
      L.polyline(pts, dayStyle).addTo(locatorMap);
      locatorMap.fitBounds(L.latLngBounds(pts), {
        padding: [18, 18],
        maxZoom: 10,
      });
    } else if (stay) {
      locatorMap.setView([stay.lat, stay.lon], 9);
    } else {
      locatorMap.fitBounds(ukBounds());
    }

    if (stay) {
      L.circleMarker([stay.lat, stay.lon], {
        radius: 7,
        color: "#fff",
        weight: 2,
        fillColor: "#9a3d2c",
        fillOpacity: 1,
      }).addTo(locatorMap);
    }

    requestAnimationFrame(() => {
      if (locatorMap) locatorMap.invalidateSize();
      setTimeout(() => {
        if (locatorMap) locatorMap.invalidateSize();
      }, 80);
    });
  }

  return { init, selectDay, showAll, renderLocator, destroyLocator };
})();
