# Home Twin

A 3D floor plan of your home, connected to Home Assistant: lights, climate, presence, cameras, vacuums and more, in one view.

![Home Twin showing the demo house](docs/screenshot.png)

*The picture shows the built-in demo house and sample data.*

## Install

### Home Assistant OS (easiest)

1. In Home Assistant, open **Settings › Apps › Install app**, then the menu, then **Repositories**. (Apps used to be called add-ons.)
2. Add `https://github.com/YOUR-GITHUB-USERNAME/home-twin`.
3. Install **Home Twin**, start it, and open it from the sidebar.

Home Assistant builds the app on your device the first time, which can take a few minutes. There is no token to create and no port to open.

### Portainer

Paste [`portainer-stack.yaml`](portainer-stack.yaml) into a new stack and deploy it. Then open `http://<docker-host>:8098`.

### Docker Compose

```
git clone https://github.com/YOUR-GITHUB-USERNAME/home-twin
cd home-twin
docker compose up -d
```

Then open `http://<docker-host>:8098`. With Portainer or Compose, the setup asks for your Home Assistant address and a long-lived access token.

## Security

- The Docker versions have no sign-in of their own. **Set a PIN during setup**, and don't expose the port to the internet. A PIN protects controls and settings, not viewing.
- The token stays on the server. No page or API returns it, and backups leave it out.
- The dashboard can only send a fixed set of actions to devices you have added.
- Forgot the PIN? Delete `secrets.json` from the data volume and restart. You will need to connect Home Assistant again.

## Optional variables (Docker only)

| Variable | Purpose |
| --- | --- |
| `HA_URL`, `HA_TOKEN` | Set the connection here instead of in Settings. `HA_TOKEN_FILE` reads the token from a file. |
| `HA_VERIFY_TLS` | `false` accepts a self-signed certificate |
| `CONTROL_PIN` | Set the PIN here |
| `HOST_PORT`, `BIND_IP` | Port (8098) and address to listen on |

## Development

The app is plain Python and JavaScript with no dependencies: `TWIN_DATA=./data PORT=8099 python home_twin/app/server.py`

After changing anything in `home_twin/app`, run `python tools/build_stack.py` to update the Portainer file.
