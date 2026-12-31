# Home Twin

## First start

1. Start the app and open **Home Twin** in the sidebar.
2. Pick the Home Assistant areas you want as rooms.
3. Drag the boxes into the shape of your home, then choose **Save plan**.

Nothing needs to be typed in, and there is no token to create.

Devices appear only if they are assigned to an area in Home Assistant. If a room looks empty, check **Settings › Areas** in Home Assistant first, then use **Settings › Devices › Add from Home Assistant areas** in Home Twin.

## Settings

| Page | What it does |
| --- | --- |
| General | Name, units, theme, touch layout, starting floor and view |
| Home Assistant | Connection (automatic in the app version) |
| Floor plan | Draw, start from areas, or import a file |
| Rooms | Room names, types and the devices each one shows |
| Devices | Everything the dashboard may show or control |
| Top bar | Outside, inside and power readings |
| Cameras | On or off, and which cameras |
| Vacuums | Maps, live position and floor |
| 3D scan & tours | Upload a .glb scan, link Matterport tours |
| Flights | Aircraft overhead, from the internet or your own receiver |
| Security | Controls, garage doors and gates, PIN |
| Backup | Download, restore, start over |

## Good to know

- **Who can use it:** the sidebar entry is shown to administrators. Set a PIN under Security if you share it more widely.
- **Locks** are always view only. Garage doors and gates are view only until you allow them.
- **Cameras** refresh about once per second in the app version instead of streaming.
- **Vacuum maps** need an integration that provides a map image. Room outlines and live position need one that also publishes room coordinates.
- **3D scans** must be .glb files without Draco or Meshopt compression, up to 3 million triangles. They are included in Home Assistant backups and can make them much larger.
- **Privacy:** with adsb.lol flight tracking on, your location rounded to about 100 m is sent to adsb.lol. Matterport tours load from matterport.com. Both are off by default.

## Permissions

The app uses `homeassistant_api` to read areas, states and history, and to run the controls you allow. It asks for no other access.
