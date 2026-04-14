/** @jsx jsx */
import { React, jsx } from "jimu-core"
import Map from "@arcgis/core/Map"
import MapView from "@arcgis/core/views/MapView"
import Graphic from "@arcgis/core/Graphic"
import * as locator from "@arcgis/core/rest/locator"
import Search from "@arcgis/core/widgets/Search"

export default function Widget() {
  const mapDiv = React.useRef<HTMLDivElement>(null)

  const [view, setView] = React.useState<MapView>()
  const [location, setLocation] = React.useState<any>(null)

  const locatorUrl =
    "https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer"

  React.useEffect(() => {
    if (!mapDiv.current) return

    const map = new Map({
      basemap: "streets-navigation-vector",
    })

    const mapView = new MapView({
      container: mapDiv.current,
      map: map,
      center: [78.4867, 17.385],
      zoom: 10,
    })

    const searchWidget = new Search({
      view: mapView,
    })
    mapView.ui.add(searchWidget, "top-right")

    mapView.on("click", async (event) => {
      const point = event.mapPoint

      let address = "Fetching..."

      try {
        const res = await locator.locationToAddress(locatorUrl, {
          location: point,
        })
        address = res.address
      } catch {
        address = "No address found"
      }

      setLocation({
        lat: point.latitude.toFixed(5),
        lon: point.longitude.toFixed(5),
        address,
      })

      addMarker(mapView, point, address)
    })

    setView(mapView)

    return () => {
      mapView.destroy()
    }
  }, [])

  const addMarker = (view: MapView, point: any, address: string) => {
    view.graphics.removeAll()

    const marker = new Graphic({
      geometry: point,
      symbol: {
        type: "simple-marker",
        color: "red",
        size: 10,
      },
      popupTemplate: {
        title: "📍 Location Info",
        content: `
          <b>Lat:</b> ${point.latitude.toFixed(5)}<br/>
          <b>Lon:</b> ${point.longitude.toFixed(5)}<br/>
          <b>Address:</b> ${address}
        `,
      },
    })

    view.graphics.add(marker)
    view.popup.open({
      features: [marker],
      location: point,
    })
  }

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      console.error("Geolocation not supported")
      return
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords

        const point = {
          type: "point",
          latitude,
          longitude,
        }

        let address = "Fetching..."

        try {
          const res = await locator.locationToAddress(locatorUrl, {
            location: point as any,
          })
          address = res.address
        } catch {
          address = "No address found"
        }

        setLocation({
          lat: latitude.toFixed(5),
          lon: longitude.toFixed(5),
          address,
        })

        view.goTo({
          center: [longitude, latitude],
          zoom: 15,
        })

        addMarker(view, point, address)
      },
      () => { console.error("Location access denied") },
    )
  }

  return (
    <div
      style={{
        height: "100%",
        width: "100%",
        overflowY: "auto", // ✅ SCROLL ENABLED
        fontFamily: "'Poppins', 'Segoe UI', sans-serif", // ✅ FANCY FONT
        background: "#f0f2f5",
      }}
    >
      {/* 📍 GPS Button */}
      <button
        onClick={getCurrentLocation}
        style={{
          position: "absolute",
          zIndex: 10,
          top: 90,
          left: 15,
          padding: "10px 14px",
          background: "linear-gradient(135deg, #007ac2, #00c6ff)",
          color: "white",
          border: "none",
          borderRadius: "10px",
          cursor: "pointer",
          fontWeight: "600",
          letterSpacing: "0.5px",
          boxShadow: "0 6px 14px rgba(0,0,0,0.25)",
        }}
      >
        📍 My Location
      </button>

      {/* 🗺️ Map */}
      <div
        ref={mapDiv}
        style={{
          height: "400px",
          width: "100%",
          borderRadius: "10px",
          overflow: "hidden",
          boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
        }}
      />

      {/* 📊 Info Panel */}
      {location && (
        <div
          style={{
            margin: "15px",
            padding: "15px",
            background: "white",
            borderRadius: "12px",
            boxShadow: "0 6px 15px rgba(0,0,0,0.1)",
          }}
        >
          <h3 style={{ marginBottom: "10px", color: "#007ac2" }}>
            📍 Location Details
          </h3>

          <p style={{ marginTop: "10px", lineHeight: "1.5" }}>
  <span style={{ fontWeight: 600, color: "#555" }}>Address:</span><br />
  <span style={{ color: "#333", fontSize: "14px" }}>
    {location.address}
  </span>
</p>

        </div>
      )}
    </div>
  )
}
