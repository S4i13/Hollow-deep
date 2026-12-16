HOLLOW DEEP — QUEST 3S APK PREPARATION

I added a Render deployment file (render.yaml) so the game can be hosted with its Node server and multiplayer WebSocket support.

IMPORTANT:
- This ZIP is the game project, NOT an APK.
- The game uses WebXR and needs a secure HTTPS website to run in VR.
- The APK method described in README.md is an Android Trusted Web Activity (TWA) wrapper around the hosted game. It is not a full native Unity port.
- The .well-known/assetlinks.json file contains placeholders. It must be updated with the final Android package name and signing-certificate SHA-256 fingerprint after the APK signing key is created.

NEXT STEP:
Create a GitHub repository and upload the contents of this folder. Then create a Render Web Service from that repository. Use the included render.yaml settings (or let Render detect the Blueprint).

Do not share your APK signing key or private key with anyone. Keep a backup somewhere safe.
