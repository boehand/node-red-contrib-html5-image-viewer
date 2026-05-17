module.exports = function (RED) {
    function UIImageViewerNode (config) {
        RED.nodes.createNode(this, config)

        const node = this

        // The Dashboard 2 group this widget belongs to
        const group = RED.nodes.getNode(config.group)

        if (!group) {
            node.error('No group configured')
            return
        }

        const base = group.getBase()

        const evts = {
            onAction: true,

            // Allow dynamic updates to the widget's configuration via msg.ui_update
            beforeSend: function (msg) {
                const updates = msg.ui_update
                if (updates) {
                    const dynamicProps = [
                        'layout',
                        'thumbSize',
                        'showTitles',
                        'showCaptions',
                        'animation',
                        'theme',
                        'autoOpen',
                        'control'
                    ]
                    for (const prop of dynamicProps) {
                        if (typeof updates[prop] !== 'undefined') {
                            base.stores.state.set(base, node, msg, prop, updates[prop])
                        }
                    }
                }
                return msg
            },

            // Store incoming msg in the data store so a refreshed client gets the latest images
            onInput: function (msg, send, done) {
                base.stores.data.save(base, node, msg)
                send(msg)
                if (done) {
                    done()
                }
            }
        }

        group.register(node, config, evts)
    }

    RED.nodes.registerType('ui-image-viewer', UIImageViewerNode)
}
