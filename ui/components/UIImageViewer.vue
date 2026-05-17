<template>
    <div class="ui-image-viewer" :class="['layout-' + layout, 'theme-' + theme]">
        <div v-if="!images.length" class="ui-image-viewer__empty">
            {{ emptyText }}
        </div>

        <!-- Single image -->
        <div
            v-else-if="layout === 'single'"
            class="ui-image-viewer__single"
            @click="openSpotlight(0)"
        >
            <img
                :src="images[0].src"
                :alt="images[0].title || ''"
                class="ui-image-viewer__single-img"
            >
            <div
                v-if="(showTitles && images[0].title) || (showCaptions && images[0].description)"
                class="ui-image-viewer__caption"
            >
                <div v-if="showTitles && images[0].title" class="ui-image-viewer__title">
                    {{ images[0].title }}
                </div>
                <div v-if="showCaptions && images[0].description" class="ui-image-viewer__description">
                    {{ images[0].description }}
                </div>
            </div>
        </div>

        <!-- Grid / strip -->
        <div
            v-else-if="layout === 'grid' || layout === 'strip'"
            class="ui-image-viewer__gallery"
            :class="'ui-image-viewer__gallery--' + layout"
        >
            <div
                v-for="(img, idx) in images"
                :key="img.src + '_' + idx"
                class="ui-image-viewer__thumb"
                :style="thumbStyle"
                @click="openSpotlight(idx)"
            >
                <img :src="img.src" :alt="img.title || ''">
                <div
                    v-if="showTitles && img.title"
                    class="ui-image-viewer__thumb-title"
                >
                    {{ img.title }}
                </div>
            </div>
        </div>

        <!-- Hidden layout: nothing to render; lightbox opens only on action -->
    </div>
</template>

<script>
// Spotlight.js attaches itself to `window.Spotlight`; import for side effects only
import 'spotlight.js/dist/spotlight.bundle.js'

export default {
    name: 'UIImageViewer',
    inject: ['$socket', '$dataTracker'],
    props: {
        // Provided by Dashboard 2 layout manager - do not remove
        id: { type: String, required: true },
        props: { type: Object, default: () => ({}) },
        state: { type: Object, default: () => ({ enabled: true, visible: true }) }
    },
    data () {
        return {
            images: []
        }
    },
    computed: {
        layout () { return this.getProperty('layout') || 'grid' },
        thumbSize () { return Number(this.getProperty('thumbSize')) || 120 },
        showTitles () { return this.getProperty('showTitles') !== false },
        showCaptions () { return this.getProperty('showCaptions') !== false },
        animation () { return this.getProperty('animation') || 'fade' },
        theme () { return this.getProperty('theme') || 'dark' },
        autoOpen () { return this.getProperty('autoOpen') === true },
        control () { return this.getProperty('control') || 'page,zoom,fullscreen,autofit,close' },
        emptyText () { return this.getProperty('emptyText') || 'No image to display' },
        thumbStyle () {
            return {
                width: this.thumbSize + 'px',
                height: this.thumbSize + 'px'
            }
        }
    },
    created () {
        this.$dataTracker(this.id, this.onInput, this.onLoad, this.onDynamicProperties)
    },
    methods: {
        getProperty (key) {
            if (this.state && Object.prototype.hasOwnProperty.call(this.state, key)) {
                return this.state[key]
            }
            return this.props ? this.props[key] : undefined
        },
        // Normalise any supported payload shape into [{ src, title, description }, ...]
        normalise (payload, msg) {
            if (payload === null || typeof payload === 'undefined' || payload === '') {
                return []
            }
            if (Array.isArray(payload)) {
                return payload
                    .map(item => this.normaliseOne(item, msg))
                    .filter(Boolean)
            }
            const single = this.normaliseOne(payload, msg)
            return single ? [single] : []
        },
        normaliseOne (item, msg) {
            if (!item) return null

            // Buffer -> data URI
            if (this.isBuffer(item)) {
                const mime = (msg && msg.contentType) || 'image/jpeg'
                return { src: this.bufferToDataUri(item, mime) }
            }
            if (typeof item === 'string') {
                return { src: item }
            }
            if (typeof item === 'object') {
                let src = item.src || item.url || item.image
                if (this.isBuffer(src)) {
                    const mime = item.contentType || (msg && msg.contentType) || 'image/jpeg'
                    src = this.bufferToDataUri(src, mime)
                }
                if (!src) return null
                return {
                    src,
                    title: item.title || item.name,
                    description: item.description || item.caption
                }
            }
            return null
        },
        isBuffer (val) {
            if (!val) return false
            if (typeof Buffer !== 'undefined' && Buffer.isBuffer && Buffer.isBuffer(val)) {
                return true
            }
            if (val instanceof Uint8Array) return true
            if (val && val.type === 'Buffer' && Array.isArray(val.data)) return true
            return false
        },
        bufferToDataUri (buf, mime) {
            let bytes
            if (buf instanceof Uint8Array) {
                bytes = buf
            } else if (buf && buf.type === 'Buffer' && Array.isArray(buf.data)) {
                bytes = new Uint8Array(buf.data)
            } else if (typeof Buffer !== 'undefined' && Buffer.isBuffer && Buffer.isBuffer(buf)) {
                bytes = new Uint8Array(buf)
            } else {
                return ''
            }
            let binary = ''
            for (let i = 0; i < bytes.length; i++) {
                binary += String.fromCharCode(bytes[i])
            }
            return 'data:' + mime + ';base64,' + btoa(binary)
        },
        applyPayload (msg) {
            if (!msg) return
            const action = (msg.action || '').toLowerCase()

            if (action === 'clear') {
                this.images = []
                return
            }

            if (typeof msg.payload !== 'undefined' && msg.payload !== null) {
                const list = this.normalise(msg.payload, msg)
                if (list.length) {
                    this.images = list
                }
            }

            if (action === 'open') {
                this.$nextTick(() => this.openSpotlight(Number(msg.index) || 0))
                return
            }
            if (action === 'close') {
                this.closeSpotlight()
                return
            }

            if (this.autoOpen && this.images.length) {
                this.$nextTick(() => this.openSpotlight(Number(msg.index) || 0))
            }
        },
        openSpotlight (index) {
            if (!this.images.length) return

            const gallery = this.images.map(img => {
                const entry = { src: img.src }
                if (this.showTitles && img.title) entry.title = img.title
                if (this.showCaptions && img.description) entry.description = img.description
                return entry
            })

            const options = {
                index: (index || 0) + 1,
                theme: this.theme,
                animation: this.animation,
                control: this.control.split(',').map(s => s.trim()).filter(Boolean),
                onshow: (i) => this.emitEvent('show', i - 1),
                onchange: (i) => this.emitEvent('change', i - 1),
                onclose: (i) => this.emitEvent('close', i - 1)
            }

            try {
                window.Spotlight.show(gallery, options)
            } catch (err) {
                console.error('[ui-image-viewer] Spotlight failed to open:', err)
            }
        },
        closeSpotlight () {
            try {
                if (window.Spotlight && typeof window.Spotlight.close === 'function') {
                    window.Spotlight.close()
                }
            } catch (err) {
                console.error('[ui-image-viewer] Spotlight close failed:', err)
            }
        },
        emitEvent (event, index) {
            const img = this.images[index] || {}
            this.$socket.emit('widget-action', this.id, {
                payload: {
                    event,
                    index,
                    src: img.src,
                    title: img.title,
                    description: img.description
                }
            })
        },
        // Dashboard 2 hooks
        onInput (msg) {
            this.$store.commit('data/bind', {
                widgetId: this.id,
                msg
            })
            this.applyPayload(msg)
        },
        onLoad (msg /* , state */) {
            if (msg) this.applyPayload(msg)
        },
        onDynamicProperties (msg) {
            const updates = msg && msg.ui_update
            if (!updates) return
            const allowed = [
                'layout', 'thumbSize', 'showTitles', 'showCaptions',
                'animation', 'theme', 'autoOpen', 'control'
            ]
            const patch = {}
            for (const key of allowed) {
                if (typeof updates[key] !== 'undefined') patch[key] = updates[key]
            }
            if (Object.keys(patch).length) {
                this.setDynamicProperties(patch)
            }
        }
    }
}
</script>

<style>
@import "../stylesheets/ui-image-viewer.css";
</style>
