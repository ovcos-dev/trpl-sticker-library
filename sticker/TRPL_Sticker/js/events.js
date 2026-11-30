// 패널 ↔ 설정 창 이벤트 공통 모듈

var Events = (function () {
    var cs = new CSInterface();
    var me = Math.random().toString(36).slice(2); // 자기가 보낸 이벤트 무시용

    var TYPES = {
        CHANGED: 'com.trpl.sticker.configChanged',   // config.json 변경됨 → 다시 읽기
        COMMAND: 'com.trpl.sticker.settingsCommand', // 패널 → 설정 창: { action: 'add' | 'edit', id }
        READY:   'com.trpl.sticker.settingsReady',   // 설정 창 → 패널: 창 준비 완료
        UPDATE:  'com.trpl.sticker.updateRequest',   // 설정 창 → 패널: 업데이트 확인/설치 { install }
        RELOAD:  'com.trpl.sticker.reload'           // 패널 → 설정 창: 새 버전 설치됨, 창 새로고침
    };

    function send(type, payload) {
        var evt = new CSEvent(type, 'APPLICATION');
        evt.data = JSON.stringify({ from: me, payload: payload || null });
        cs.dispatchEvent(evt);
    }

    function on(type, handler) {
        cs.addEventListener(type, function (evt) {
            var msg = evt.data;
            if (typeof msg === 'string') { try { msg = JSON.parse(msg); } catch (e) { msg = {}; } }
            if (msg && msg.from === me) return;
            handler(msg ? msg.payload : null);
        });
    }

    return { TYPES: TYPES, send: send, on: on };
})();
