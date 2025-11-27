// token_ping.js — root copy of 1.0 canonical implementation
// Small utility to ping a token's location and move players' views to it.
// Usage: !token-ping <token-id>  (GM only for moving all players)
var API_Meta = API_Meta || {}; // eslint-disable-line no-var
API_Meta.TokenPing = API_Meta.TokenPing || { lineCount: -1 };
(function() {
    'use strict';
    const VERSION = '1.0';
    const SCRIPT_NAME = 'TokenPing';

    const sendError = function(who, msg) {
        sendChat(SCRIPT_NAME, '/w "' + who + '" ' + msg);
    };

    const cmd_re = /^!token-ping\s+(\S+)\s*$/i;

    const handleInput = function(msg) {
        if (msg.type !== 'api') return;
        if (!cmd_re.test(msg.content)) return;

        const who = (getObj('player', msg.playerid) || { get: () => 'API' }).get('_displayname');

        // Only GM may move everyone; non-GMs are blocked from doing global moves.
        if (!playerIsGM(msg.playerid)) {
            sendError(who, 'Only GM may use !token-ping to move everyone.');
            return;
        }

        const m = msg.content.match(cmd_re);
        const tokenId = m && m[1];
        if (!tokenId) {
            sendError(who, 'Usage: !token-ping <token-id>');
            return;
        }

        const token = getObj('graphic', tokenId);
        if (!token) {
            sendError(who, 'Token with id ' + tokenId + ' not found.');
            return;
        }

        const left = token.get('left');
        const top = token.get('top');
        const pageid = token.get('pageid') || token.get('_pageid');

        // sendPing(left, top, pageid, playerid, moveAll, visibleTo)
        // We want to move everyone, so set moveAll to true. playerid null -> API ping color
        try {
            sendPing(left, top, pageid, null, true);
            sendChat(SCRIPT_NAME, '/w "' + who + '" Pinging token ' + token.get('name') + ' and moving all views.');
        } catch (e) {
            log(SCRIPT_NAME + ': sendPing failed: ' + e);
            sendError(who, 'Failed to send ping: ' + e);
        }
    };

    const registerEventHandlers = function() {
        on('chat:message', handleInput);
    };

    on('ready', function() {
        log('-=> ' + SCRIPT_NAME + ' v' + VERSION + ' <=-');
        registerEventHandlers();
    });

})();
