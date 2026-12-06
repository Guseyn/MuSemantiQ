'use strict'

/**
 * The command that sets each midi setting, by the setting's key.
 */

import createCommandForEachKey from '#msq/language/serializer/page/createCommandForEachKey.js'
import midiSettingNames from '#msq/language/parser/scenarios/static-objects/midiSettings.js'

const MIDI_SETTING_COMMANDS = createCommandForEachKey(midiSettingNames)

export default MIDI_SETTING_COMMANDS
