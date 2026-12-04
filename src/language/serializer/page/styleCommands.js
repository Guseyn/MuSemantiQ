'use strict'

/**
 * The command that sets each custom style, by the style's key.
 */

import createCommandForEachKey from '#msq/language/serializer/page/createCommandForEachKey.js'
import configurableStyles from '#msq/language/parser/scenarios/static-objects/configurableStyles.js'

const STYLE_COMMANDS = createCommandForEachKey(configurableStyles)

export default STYLE_COMMANDS
