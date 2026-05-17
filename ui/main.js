/**
 * Used only for development (via `npm run dev`).
 * Lets you test the component in isolation from Node-RED.
 */
import { createApp } from 'vue'

import UIImageViewer from './components/UIImageViewer.vue'

createApp(UIImageViewer).mount('#app')
