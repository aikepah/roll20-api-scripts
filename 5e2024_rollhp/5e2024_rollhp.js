// 5e2024_rollhp.js
// Rolls NPC HP based on sheet attributes (Beacon / 5e2024) and sets token HP bars.
// Usage: Select tokens and run: !5e2024-rollhp (GM only)
var API_Meta = API_Meta || {}; //eslint-disable-line no-var
API_Meta.RollHP2024 = API_Meta.RollHP2024 || {lineCount: -1};
(function() {
    'use strict';
    const VERSION = '1.0';
    const SCRIPT_NAME = '5e2024_rollhp';

    // Beacon / 5e2024 computed HP formula attribute (single value — no array/loop required)
    const hpAttribute = 'npc_hpformula';

    const sendError = function(who, msg) {
        sendChat(SCRIPT_NAME, '/w "' + who + '" ' + msg);
    };

    // Beacon-only attribute getter (inline) — uses getSheetItem only and returns undefined if unavailable.
    const getAttributeValue = async function(charId, name) {
        if (typeof getSheetItem === 'function') {
            try {
                const v = await getSheetItem(charId, name, 'current');
                if (v !== null && v !== undefined) { return v; }
            } catch (e) {
                log('getSheetItem error: ' + e);
                return undefined;
            }
        }
        return undefined;
    };

    const isExperimentalSandbox = function() {
        try {
            const sv = Campaign().sandboxVersion || '';
            return String(sv).toLowerCase() === 'experimental';
        } catch (e) {
            return false;
        }
    };

    // Inline helpers — processFormula and localRoll keep logic inside the script so it runs standalone on Roll20.
    const processFormula = function(formula) {
        if (!formula) return undefined;
        // canonicalize whitespace
        formula = `${formula}`.trim();
        // try to extract first dice expression or fall back to whole formula
        const diceRE = /[+-]?\s*\d*d\d+(?:\s*[+-]\s*\d+)?/i;
        const match = formula.match(diceRE);
        if (match) return match[0].replace(/\s+/g,'');
        // If it's a plain number, return it as a constant roll
        const num = parseInt(formula, 10);
        if (!isNaN(num)) return `${num}`;
        return undefined;
    };

    // We use a localRoll helper (or utils.localRoll) to evaluate formulas for token HP.
    // Temporary local rolling for testing due to sendChat roll bug: emulate inline rolls locally
    const localRoll = function(expression) {
        if (!expression) return 0;
        let expr = `${expression}`.replace(/\s+/g,'');
        // Normalize: replace '-' with '+-' then split on '+'
        expr = expr.replace(/^-/, '0-'); // ensure leading negative handles correctly
        expr = expr.replace(/-/g, '+-');
        const parts = expr.split('+').filter(Boolean);
        let total = 0;
        for (const p of parts) {
            if (!p) continue;
            // dice like NdM or dM
            const m = p.match(/^(-?\d*)d(\d+)$/i);
            if (m) {
                let n = m[1] === '' || m[1] === '+' ? 1 : parseInt(m[1],10);
                if (m[1] === '-') n = -1; // '-d6' => -1d6
                const sides = parseInt(m[2],10);
                const count = Math.abs(n);
                let sign = n < 0 ? -1 : 1;
                for (let i=0;i<count;i++) {
                    const r = Math.floor(Math.random()*sides)+1;
                    total += sign*r;
                }
                continue;
            }
            // integer constant
            const k = parseInt(p,10);
            if (!isNaN(k)) { total += k; continue; }
            // else ignore non-parseable piece
        }
        return total;
    };

    const rollAndApply = function(token, expression, who) {
        if (!token || !expression) return;
        const bar = 'bar1';
        // Local roll emulation (temporary workaround)
        const hp = Math.max(Math.round(localRoll(expression)), 0);
        const sets = {};
        sets[bar + '_value'] = `${hp}`;
        sets[bar + '_max'] = `${hp}`;
        token.set(sets);
        sendChat(SCRIPT_NAME, '/w "' + who + '" Rolled (local) and set HP for token "' + token.get('name') + '" to ' + hp);
    };

    const handleSelection = async function(selected, who) {
        // Ensure we are running in the Experimental sandbox (Beacon/getSheetItem support)
        if (!isExperimentalSandbox()) {
            const msg = SCRIPT_NAME + ': Experimental API sandbox required for Beacon access (getSheetItem). Aborting.';
            log(msg);
            sendChat(SCRIPT_NAME, '/w "' + who + '" Error: This script requires the Experimental API sandbox (Beacon).');
            return;
        }
        if (!selected || selected.length === 0) {
            sendChat(SCRIPT_NAME, '/w "' + who + '" No tokens selected.');
            return;
        }
        let total = 0;
        let skipped = 0;
        for (const sel of selected) {
            const token = getObj('graphic', sel._id);
            if (!token || token.get('isdrawing') || token.get('subtype') !== 'token') {
                skipped++; continue;
            }
            const charId = token.get('represents');
            if (!charId) { skipped++; continue; }

            // Only operate on unlinked tokens by default; linked tokens normally get bar values from sheet
            if ('' !== token.get('bar1_link')) {
                // we will skip linked tokens to avoid overriding sheet-managed bars
                skipped++; continue;
            }

            // Read the Beacon / 5e2024 hp formula attribute directly
            const val = await getAttributeValue(charId, hpAttribute);
            let formula = (val !== undefined && val !== null && `${val}`.trim() !== '') ? val : undefined;
            if (!formula) {
                // nothing to roll
                skipped++; continue;
            }
            const expression = processFormula(formula);
            if (!expression) { skipped++; continue; }
            rollAndApply(token, expression, who);
            total++;
        }
        sendChat(SCRIPT_NAME, '/w "' + who + '" Rolled HP for ' + total + ' token(s), skipped ' + skipped + '.');
    };

    const handleInput = function(msg_orig) {
        if (msg_orig.type !== 'api') return;
        const content = msg_orig.content;
        if (!/^!5e2024-rollhp(\b|$)/i.test(content)) return;
        const who = (getObj('player', msg_orig.playerid) || { get: () => 'API' }).get('_displayname');
        // Only allow GM by default
        if (!playerIsGM(msg_orig.playerid)) {
            sendError(who, 'Only GM may run this command.');
            return;
        }
        handleSelection(msg_orig.selected, who);
    };

    const registerEventHandlers = function() {
        on('chat:message', handleInput);
    };

    on('ready', function() {
        log('-=> ' + SCRIPT_NAME + ' v' + VERSION + ' <=-');
        registerEventHandlers();

        // Warn when not running in Experimental sandbox (Beacon/getSheetItem not guaranteed)
        if (!isExperimentalSandbox()) {
            const warn = SCRIPT_NAME + ': WARNING - Experimental API sandbox is not active; Beacon getSheetItem access may be unavailable.';
            log(warn);
            // Whisper the GM(s) so they see the warning in the campaign chat
            try {
                sendChat(SCRIPT_NAME, '/w gm ' + warn);
            } catch (e) {
                log(SCRIPT_NAME + ': failed to whisper GM about sandbox state: ' + e);
            }
        }
    });

})();
