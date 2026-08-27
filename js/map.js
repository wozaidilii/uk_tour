window.TripMap = (function () {
  let map,
    mainLayer,
    dayLayer,
    selected = "all";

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

  async function init(el, routes) {
    map = L.map(el, { zoomControl: true, scrollWheelZoom: false });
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
      const icon = L.divIcon({
        className: "",
        html: `<div class="pin">${s.n}</div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });
      L.marker([s.lat, s.lon], { icon, zIndexOffset: 400 })
        .bindPopup(`<strong>${s.name}</strong><br>${s.days} 住宿`)
        .on("click", () => {
          const day = Number(s.days.replace("D", "").split(/[·–-]/)[0]);
          if (Number.isFinite(day)) window.openDay(day);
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
      L.marker([s.lat, s.lon], { icon }).bindPopup(s.name).addTo(map);
    });

    map.fitBounds(L.featureGroup(mainLayer.getLayers()).getBounds(), {
      padding: [28, 28],
    });
    map.on("click", () => map.scrollWheelZoom.enable());
    return { selectDay, showAll };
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
      map.fitBounds(dayLayer.getBounds(), { padding: [40, 40], maxZoom: 11 });
    } else {
      const stay = window.TRIP.days[id - 1].stay;
      const o = window.TRIP.overnights.find((x) => x.name === stay);
      if (o) map.setView([o.lat, o.lon], 12);
    }
  }

  function showAll() {
    selected = "all";
    clearDay();
    mainLayer.eachLayer((layer) => {
      const isSpur = Boolean(layer.options.dashArray);
      layer.setStyle(isSpur ? spurStyle : mainStyle);
    });
    map.fitBounds(L.featureGroup(mainLayer.getLayers()).getBounds(), {
      padding: [28, 28],
    });
  }

  return { init, selectDay, showAll };
})();
