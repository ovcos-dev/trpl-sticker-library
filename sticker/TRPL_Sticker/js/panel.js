// 메인 패널: 그리드 렌더링 + 클릭 실행 + 편집 모드

(function () {
    var cs = new CSInterface();
    var grid = document.getElementById('grid');
    var toastEl = document.getElementById('toast');
    var config = Store.load();
    var editMode = false;
    var dragId = null;
    var pending = null; // 설정 창이 준비되면 보낼 명령 { cmd, time }

    // 말풍선
    // - 오류: 5초, 클릭하면 닫힘
    // - 안내(info): 5초, 클릭하면 설정 창 열기 (업데이트 알림용)
    // - action이 있으면: 10초, 클릭하면 action 실행 (새 버전 설치 알림용)
    var toastAction = null;
    function toast(text, kind, action) {
        toastEl.textContent = text;
        toastEl.className = 'show' + (kind === 'info' ? ' info' : '');
        toastEl.title = action ? '클릭하면 업데이트합니다' : (kind === 'info' ? '클릭하면 설정 창을 엽니다' : '클릭하면 닫힙니다');
        toastAction = action || null;
        clearTimeout(toast.t);
        toast.t = setTimeout(hideToast, action ? 10000 : 5000);
    }
    function hideToast() { toastEl.classList.remove('show'); }
    toastEl.onclick = function (e) {
        e.stopPropagation();
        if (toastAction) toastAction();
        else if (toastEl.classList.contains('info')) openSettings({ action: 'open' });
        hideToast();
    };

    // GitHub에 새 버전이 있는 Online 버튼 id 목록 (마지막으로 받은 목록 기준)
    function updatableIds() {
        var cache = Online.cached(), ids = {};
        if (!cache) return ids;
        var sha = {};
        cache.items.forEach(function (it) { sha[it.path] = it.sha; });
        config.buttons.forEach(function (b) {
            if (b.source === 'online' && sha[b.onlinePath] && sha[b.onlinePath] !== b.onlineSha) ids[b.id] = true;
        });
        return ids;
    }
    var updates = {};

    function setEditMode(on) {
        editMode = on;
        render();
        cs.updatePanelMenuItem(MENU_LABEL.edit, true, editMode); // 플라이아웃 메뉴 체크 표시 (지원 시)
    }

    function saveAndNotify() {
        Store.save(config);
        Events.send(Events.TYPES.CHANGED);
        render();
    }

    // ---------- 설정 창 열기 ----------
    function openSettings(cmd) {
        pending = { cmd: cmd, time: Date.now() };
        cs.requestOpenExtension('com.trpl.sticker.settings', '');
        Events.send(Events.TYPES.COMMAND, cmd); // 이미 열려있는 경우
    }

    Events.on(Events.TYPES.READY, function () {
        if (pending && Date.now() - pending.time < 5000) Events.send(Events.TYPES.COMMAND, pending.cmd);
        pending = null;
    });

    Events.on(Events.TYPES.CHANGED, function () {
        config = Store.load();
        render();
    });

    // ---------- 렌더링 ----------
    function renderLabel(btn, el) {
        var label = document.createElement('div');
        label.className = 'label';
        if (!Store.renderIcon(label, btn.icon)) {
            // 아이콘 없거나 못 읽으면 텍스트
            label.textContent = btn.displayName || btn.name || '?';
            el.classList.add('text');
        }
        el.appendChild(label);
    }

    function makeButton(btn) {
        var el = document.createElement('div');
        el.className = 'dock-btn';
        el.title = editMode ? '' : (btn.helptip || btn.name || '');
        el.style.background = Store.bgOf(btn.bgColor, btn.type);
        if (btn.btnColor) el.style.borderColor = btn.btnColor;
        el.style.color = Store.fgOf(btn.secondaryColor, btn.type, '');
        var size = Store.sizeOf(config, btn);
        el.style.setProperty('--icon-scale', size.iconScale + '%');
        el.style.setProperty('--font-size', size.fontSize + 'px');
        renderLabel(btn, el);

        if (updates[btn.id]) {
            var dot = document.createElement('span');
            dot.className = 'upd-dot';
            el.appendChild(dot);
            el.title = (el.title ? el.title + '\n' : '') + 'GitHub에 새 버전이 있습니다. (설정 창에서 업데이트)';
        }

        if (!editMode) {
            el.onclick = function () { run(btn); };
            return el;
        }

        // 편집 모드: 클릭 = 설정 열기, ✕ = 삭제, 드래그 = 순서 변경
        el.title = '클릭: 설정 / 드래그: 순서 변경';
        el.onclick = function (e) { e.stopPropagation(); openSettings({ action: 'edit', id: btn.id }); };

        var del = document.createElement('div');
        del.className = 'edit-badge del';
        del.textContent = '✕';
        del.title = '삭제';
        del.onclick = function (e) { e.stopPropagation(); removeButton(btn.id); };
        el.appendChild(del);

        el.draggable = true;
        el.ondragstart = function (e) {
            dragId = btn.id;
            el.classList.add('dragging');
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', btn.id);
        };
        el.ondragend = function () {
            dragId = null;
            el.classList.remove('dragging');
            clearDropMarks();
        };
        el.ondragover = function (e) {
            if (!dragId || dragId === btn.id) return;
            e.preventDefault();
            var after = isAfter(e, el);
            clearDropMarks();
            el.classList.add(after ? 'drop-after' : 'drop-before');
        };
        el.ondrop = function (e) {
            e.preventDefault();
            if (!dragId || dragId === btn.id) return;
            moveButton(dragId, btn.id, isAfter(e, el));
        };
        return el;
    }

    function isAfter(e, el) {
        var r = el.getBoundingClientRect();
        return e.clientX > r.left + r.width / 2;
    }

    function clearDropMarks() {
        var marks = grid.querySelectorAll('.drop-before, .drop-after');
        for (var i = 0; i < marks.length; i++) marks[i].classList.remove('drop-before', 'drop-after');
    }

    function render() {
        document.documentElement.style.setProperty('--btn-size', config.settings.buttonSize + 'px');
        grid.innerHTML = '';
        document.body.classList.toggle('edit-mode', editMode);
        updates = updatableIds();

        config.buttons.forEach(function (btn) { grid.appendChild(makeButton(btn)); });

        // 마지막 버튼 다음 칸의 '+'
        // - 평소: 패널에 마우스를 올리면 반투명으로 표시, 클릭 시 편집 모드
        // - 편집 모드: 새 버튼 추가 (설정 창)
        var add = document.createElement('div');
        add.className = 'dock-btn add-btn' + (editMode ? '' : ' ghost');
        add.textContent = '+';
        add.title = editMode ? '새 버튼 추가' : '편집 모드';
        add.onclick = function (e) {
            e.stopPropagation();
            editMode ? openSettings({ action: 'add' }) : setEditMode(true);
        };
        grid.appendChild(add);
    }

    // 편집 모드에서 빈 영역(버튼 밖)을 클릭하면 편집 모드 종료
    document.addEventListener('click', function (e) {
        if (!editMode) return;
        var t = e.target;
        if (t === grid || t === document.body || t === document.documentElement) setEditMode(false);
    });

    // ---------- 편집 동작 ----------
    function indexOf(id) {
        for (var i = 0; i < config.buttons.length; i++) if (config.buttons[i].id === id) return i;
        return -1;
    }

    function removeButton(id) {
        config = Store.load(); // 설정 창에서 바뀐 내용 덮어쓰기 방지
        var i = indexOf(id);
        if (i < 0) return;
        config.buttons.splice(i, 1);
        saveAndNotify();
    }

    function moveButton(fromId, targetId, after) {
        config = Store.load();
        var from = indexOf(fromId);
        if (from < 0) return;
        var item = config.buttons.splice(from, 1)[0];
        var to = indexOf(targetId) + (after ? 1 : 0);
        config.buttons.splice(to, 0, item);
        saveAndNotify();
    }

    // ---------- 패널 플라이아웃 메뉴 (패널 이름 옆 ≡) ----------
    var MENU_LABEL = { edit: '편집 모드', settings: '설정 열기', panel: 'Panel Settings' };
    cs.setPanelFlyoutMenu(
        '<Menu>' +
        '<MenuItem Id="edit" Label="' + MENU_LABEL.edit + '" Enabled="true" Checked="false"/>' +
        '<MenuItem Label="---"/>' +
        '<MenuItem Id="settings" Label="' + MENU_LABEL.settings + '" Enabled="true" Checked="false"/>' +
        '<MenuItem Id="panel" Label="' + MENU_LABEL.panel + '" Enabled="true" Checked="false"/>' +
        '</Menu>'
    );
    cs.addEventListener('com.adobe.csxs.events.flyoutMenuClicked', function (evt) {
        var d = evt.data;
        if (typeof d === 'string') { try { d = JSON.parse(d); } catch (e) { d = {}; } }
        var id = d && d.menuId;
        if (id === 'edit') setEditMode(!editMode);
        if (id === 'settings') openSettings({ action: 'open' });
        if (id === 'panel') openSettings({ action: 'panelSettings' });
    });

    // ---------- 실행 ----------
    function run(btn) {
        var fn = { file: 'trpl_runFile', script: 'trpl_runScript', expression: 'trpl_applyExpression' }[btn.type];
        var arg = btn.type === 'file' ? Store.absPath(btn.filePath) : btn.code;
        var call = fn + '("' + encodeURIComponent(arg || '') + '","' + encodeURIComponent(btn.name || btn.displayName) + '")';

        cs.evalScript(call, function (res) {
            if (res.indexOf('OK|') === 0) return; // 성공 메시지는 표시하지 않음
            toast((btn.displayName || btn.name) + ': ' + res.replace(/^ERR\|/, ''));
        });
    }

    render();

    // TRPL Online Script 목록 갱신 (최근 10분 내 갱신했으면 생략) → 설정 창에 알림
    // 업데이트가 있으면 버튼에 점 표시 + 안내 말풍선 (패널을 열 때 1회)
    Online.refresh(false, function () {
        Events.send(Events.TYPES.CHANGED);
        render();
        var n = Object.keys(updates).length;
        if (n) toast('GitHub에 새 버전이 있는 버튼이 ' + n + '개 있습니다. 클릭하면 설정 창에서 업데이트할 수 있습니다.', 'info');
        checkUpdate(false, false);
    });

    // ---------- TRPL Sticker 업데이트 (GitHub Releases) ----------
    // 자동 업데이트 켜짐: 새 버전이 있으면 바로 설치 / 꺼짐: 알림만 (클릭하면 설치)
    var installing = false;
    function installUpdate(info) {
        if (installing) return;
        installing = true;
        toast('TRPL Sticker v' + info.latest + '을(를) 설치하는 중입니다...', 'info');
        Updater.install(info.url, info.latest, function (err, res) {
            installing = false;
            if (err) return toast('업데이트 실패: ' + err.message);
            Updater.markInstalled(info.latest, res.restart);
            Events.send(Events.TYPES.RELOAD); // 열려 있는 설정 창도 새 버전으로
            location.reload();
        });
    }

    // force: 확인 간격 무시 / install: 자동 업데이트가 꺼져 있어도 설치
    function checkUpdate(force, install) {
        Updater.check(force, function (err, info) {
            Events.send(Events.TYPES.CHANGED); // 설정 창의 업데이트 상태 갱신
            if (err) { if (force) toast('업데이트 확인 실패: ' + err.message); return; }
            if (!info.newer) { if (force) toast('최신 버전입니다. (v' + info.current + ')', 'info'); return; }
            if (install || Store.load().settings.autoUpdate) return installUpdate(info);
            toast('TRPL Sticker 새 버전(v' + info.latest + ')이 있습니다. 클릭하면 업데이트합니다.', 'info', function () { installUpdate(info); });
        });
    }

    Events.on(Events.TYPES.UPDATE, function (req) { checkUpdate(true, !!(req && req.install)); });

    // 방금 설치한 경우 안내 (새로고침 후 1회)
    var done = Updater.takeNotice();
    if (done) {
        toast('TRPL Sticker v' + done.version + '(으)로 업데이트되었습니다.' +
            (done.restart ? ' 일부 변경은 After Effects를 다시 시작해야 적용됩니다.' : ''), 'info');
    }
})();
