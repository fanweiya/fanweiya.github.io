# fanweiya

[fanweiya.github.io](https://fanweiya.github.io/) · Forward Deployed Engineer

The site is published directly from the root of `main`. Run `python -m http.server 8763 --bind 127.0.0.1` in this directory to preview it at [localhost](http://127.0.0.1:8763/).

## Content and interaction

- `main.js` holds the Chinese and English introduction. `clock.js` and `atmosphere.js` select the coastal illustration using the visitor’s local clock. Sound is opt-in.
- `workbench.js` contains six experiments. `sketches.js` renders their diagrams locally. `shape.js` loads Three.js on demand for the interactive knot.
- `assistant.js` contains the public profile and the streaming client. Sending a question shares it and up to three recent exchanges with the configured public AI endpoint. The client keeps conversation history in memory. Only the language preference goes into local storage.

## Deployment

GitHub Pages serves these files directly. All content in this repository, including the assistant instructions and public API address, is visible to visitors. The public bearer value is a placeholder. Keep credentials off the client and apply usage limits at the gateway.

## Credits

The site uses Bricolage Grotesque and Manrope, Three.js r187, and eventsource-parser 4.1.3. Their licenses are included alongside the fonts and scripts. The coastal illustrations were created for this site with AI.
