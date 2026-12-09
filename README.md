# DVB Departures Card

A Home Assistant dashboard card with live departures for public transport stops in Dresden and the VVO area. It reads the public VVO API directly, so you need no integration and no API key.

<img src="https://raw.githubusercontent.com/j0nes-L/dvb-departures-ha/main/screenshot.png" alt="DVB Departures Card" width="370">

- Several stops as tabs, which you can scroll by swiping, dragging or with the mouse wheel
- Official DVB line colors: trams as squares, buses as circles, S-Bahn in green
- Real-time minutes until departure, delays and cancellations
- Highlight the lines and directions you care about. The card dims all other departures
- Refreshes on its own

## Installation

[![Open in the Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=j0nes-L&repository=dvb-departures-ha&category=plugin)

Or go to **Settings → Marketplace → Add from link** and enter `https://github.com/j0nes-L/dvb-departures-ha`. On Home Assistant before 2026.11, add the same URL in HACS as a custom repository of type **Dashboard**.

**Manual:** copy `dvb-departures-ha.js` to `/config/www/` and add `/local/dvb-departures-ha.js` as a dashboard resource of type JavaScript module.

## Configuration

```yaml
type: custom:dvb-departures-card
stops:
  - id: "33000028"
    name: Hauptbahnhof
    lines: [3, 8, 10]
    directions:
      "3": [Wilder Mann]
  - id: "33000037"
    name: Postplatz
```

| Option | Default | Description |
| --- | --- | --- |
| `stops` | **required** | List of stops, one tab each |
| `limit` | `10` | Departures per stop |
| `refresh` | `30` | Refresh interval in seconds |
| `scale` | `1` | Size factor for the rows |

Each stop takes these options:

| Option | Description |
| --- | --- |
| `id` | VVO stop ID (**required**) |
| `name` | Tab label |
| `lines` | Lines to highlight |
| `directions` | Per line, the destinations to highlight. Other directions of that line are dimmed |

To find a stop ID, open `https://webapi.vvo-online.de/tr/pointfinder?query=Postplatz&stopsOnly=true&format=json` with your stop's name. The ID is the first number in each result, e.g. `33000037`.

This project is not affiliated with DVB AG or VVO.

## License

MIT
