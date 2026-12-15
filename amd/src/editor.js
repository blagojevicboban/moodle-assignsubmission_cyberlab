// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle.  If not, see <http://www.gnu.org/licenses/>.

/**
 * CyberLab assignment submission editor and read-only viewer.
 *
 * @module     assignsubmission_cyberlab/editor
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {parseConfig} from 'filter_cyberlab/schema';
import {expand} from 'filter_cyberlab/presets';
import {mount} from 'filter_cyberlab/modules/tool';
import {describe as cryptoClassic} from 'filter_cyberlab/modules/crypto_classic';
import {describe as cryptoModern} from 'filter_cyberlab/modules/crypto_modern';
import {describe as passwordLab} from 'filter_cyberlab/modules/password_lab';
import {describe as appsecSqli} from 'filter_cyberlab/modules/appsec_sqli';
import {describe as appsecXss} from 'filter_cyberlab/modules/appsec_xss';
import {describe as appsecJwt} from 'filter_cyberlab/modules/appsec_jwt';
import {describe as appsecIdor} from 'filter_cyberlab/modules/appsec_idor';
import {describe as appsecCookies} from 'filter_cyberlab/modules/appsec_cookies';
import {describe as forensicsLogs} from 'filter_cyberlab/modules/forensics_logs';
import {describe as forensicsHeaders} from 'filter_cyberlab/modules/forensics_headers';
import {describe as phishingLab} from 'filter_cyberlab/modules/phishing_lab';

const DESCRIBERS = {
    'crypto_classic': cryptoClassic,
    'crypto_modern': cryptoModern,
    'password_lab': passwordLab,
    'appsec_sqli': appsecSqli,
    'appsec_xss': appsecXss,
    'appsec_jwt': appsecJwt,
    'appsec_idor': appsecIdor,
    'appsec_cookies': appsecCookies,
    'forensics_logs': forensicsLogs,
    'forensics_headers': forensicsHeaders,
    'phishing_lab': phishingLab,
};

/**
 * Resolve CyberLab configuration from custom JSON or preset id.
 *
 * @param {string} presetId
 * @param {string} configJson
 * @returns {Object|null}
 */
const resolveConfig = (presetId, configJson) => {
    let parsed = null;
    if (configJson) {
        const res = parseConfig(configJson);
        if (res && res.config) {
            parsed = res.config;
        }
    }
    if (!parsed) {
        parsed = {schema: 'cyberlab-v1', preset: presetId || 'caesar-brute'};
    }
    const expanded = expand(parsed);
    return expanded && expanded.config ? expanded.config : null;
};

/**
 * Parse saved submission state.
 *
 * @param {string} raw
 * @returns {Object|null}
 */
const parseSaved = (raw) => {
    if (!raw) {
        return null;
    }
    try {
        const obj = JSON.parse(raw);
        if (!obj || typeof obj !== 'object') {
            return null;
        }
        return obj.state && typeof obj.state === 'object' ? obj.state : obj;
    } catch (e) {
        return null;
    }
};

/**
 * Mount the interactive CyberLab tool inside the submission form.
 *
 * @param {string} hostId
 * @param {string} fieldName
 * @param {string} presetId
 * @param {string} configJson
 */
export const initEditor = async(hostId, fieldName, presetId = 'caesar-brute', configJson = '') => {
    const host = document.getElementById(hostId);
    const input = document.querySelector(`input[name="${fieldName}"]`);
    if (!host || !input) {
        return;
    }
    const cfg = resolveConfig(presetId, configJson);
    if (!cfg || !DESCRIBERS[cfg.module]) {
        return;
    }
    const controller = await mount(host, DESCRIBERS[cfg.module](cfg.params || {}));
    const saved = parseSaved(input.value);
    if (saved) {
        await controller.setState(saved);
    }
    controller.onChange((source) => {
        if (source === 'user') {
            input.value = JSON.stringify({state: controller.getState(), status: controller.status()});
        }
    });
};

/**
 * Mount the read-only CyberLab viewer for grading and review.
 *
 * @param {string} hostId
 * @param {string} payload
 * @param {string} presetId
 * @param {string} configJson
 */
export const initViewer = async(hostId, payload, presetId = 'caesar-brute', configJson = '') => {
    const host = document.getElementById(hostId);
    if (!host || !payload) {
        return;
    }
    const cfg = resolveConfig(presetId, configJson);
    if (!cfg || !DESCRIBERS[cfg.module]) {
        return;
    }
    const controller = await mount(host, DESCRIBERS[cfg.module](cfg.params || {}));
    const saved = parseSaved(payload);
    if (saved) {
        await controller.setState(saved);
    }
    controller.setReadOnly(true);
};
