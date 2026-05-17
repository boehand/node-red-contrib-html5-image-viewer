# node-red-contrib-html5-image-viewer

A [Node-RED Dashboard 2.0](https://dashboard.flowfuse.com/) widget for
displaying a **single image** or **multiple images** with a built-in
HTML5 lightbox (pan, zoom, fullscreen, slideshow, keyboard navigation).

The lightbox is powered by [Spotlight.js](https://github.com/nextapps-de/spotlight)
and the widget follows the
[FlowFuse third-party widget guide](https://dashboard.flowfuse.com/contributing/widgets/third-party.html).

## Features

- Single image, grid gallery, horizontal strip or hidden (action-only) layouts
- Click any thumbnail to open the full-screen lightbox
- Supports image URLs, `data:` URIs, Buffers, and `{ src, title, description }` objects
- Send an array to build a gallery in one message
- Trigger the lightbox programmatically via `msg.action = "open"`
- Configurable theme (dark / white), animation (fade / slide / scale) and toolbar controls
- Override widget settings at runtime with `msg.ui_update`

## Installation

From your Node-RED user directory (typically `~/.node-red`):

```bash
npm install node-red-contrib-html5-image-viewer
```

…or install via **Manage palette** in the Node-RED editor.

> This widget requires [`@flowfuse/node-red-dashboard`](https://www.npmjs.com/package/@flowfuse/node-red-dashboard)
> (Dashboard 2.0) to already be installed.

## Usage

Drop a **image viewer** node onto your flow, assign it to a Dashboard 2.0
group, and send it images.

### Single image (URL)

```json
{ "payload": "https://picsum.photos/id/1015/1600/1000" }
```

### Single image with title and caption

```json
{
  "payload": {
    "src": "https://picsum.photos/id/1015/1600/1000",
    "title": "Mountain Lake",
    "description": "A serene mountain lake at sunrise."
  }
}
```

### Multiple images (gallery)

```json
{
  "payload": [
    { "src": "https://picsum.photos/id/1015/1600/1000", "title": "Lake" },
    { "src": "https://picsum.photos/id/1016/1600/1000", "title": "Forest" },
    { "src": "https://picsum.photos/id/1018/1600/1000", "title": "Valley" }
  ]
}
```

### Buffer payload

A Buffer (for example from an `http request` or `file in` node) is
automatically converted to a base64 data URI. Set `msg.contentType` to
the correct MIME type (defaults to `image/jpeg`):

```js
msg.payload = imageBuffer;
msg.contentType = "image/png";
return msg;
```

### Programmatic control

```json
{ "action": "open",  "index": 2 }
{ "action": "close" }
{ "action": "clear" }
```

### Runtime configuration override

```json
{
  "ui_update": {
    "layout": "grid",
    "theme": "white",
    "animation": "slide",
    "thumbSize": 160,
    "showTitles": true,
    "showCaptions": true,
    "autoOpen": false,
    "control": "page,zoom,fullscreen,close"
  }
}
```

## Output

When the user interacts with the viewer (open, change slide, close, click),
the node emits:

```json
{
  "payload": {
    "event": "change",
    "index": 1,
    "src": "https://...",
    "title": "Forest",
    "description": "Deep green forest"
  }
}
```

## Example flow

An example flow is bundled with the node. In the Node-RED editor, choose
**Import → Examples → node-red-contrib-html5-image-viewer**.

## Building from source

```bash
npm install
npm run build
```

The build produces `resources/ui-image-viewer.umd.js`, which is what
Dashboard 2.0 loads at runtime.

## License

Apache-2.0
