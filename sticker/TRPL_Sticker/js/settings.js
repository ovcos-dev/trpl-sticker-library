// 설정 창: 왼쪽 목록 + 오른쪽 상세 편집

(function () {
    var $ = function (id) { return document.getElementById(id); };
    var config = Store.load();
    var selectedId = null;
    var draftPath = ''; // 폼에서 선택한 파일 경로 (UPDATE 전까지 임시)
    var draft = {};     // 아이콘·컬러 임시값 { icon, bgColor, btnColor, secondaryColor }
    var DEFAULT_BORDER = '#3a3a3a';
    var PANEL = '__panel__'; // 목록의 Panel Settings 항목 id

    // 목록 트리: 패널 설정 / Github (Script · Expression) / Add Script / Add Expression
    // Online Script 버튼(source: 'online')은 Github 그룹에만, 직접 만든 버튼은 Add Script / Add Expression에 표시
    var GITHUB = 'github';
    var ONLINE_GROUPS = [
        { key: 'online:script', title: 'Script', kind: 'script' },
        { key: 'online:expression', title: 'Expression', kind: 'expression' }
    ];
    var MINE_GROUPS = [
        { key: 'mine:script', title: 'Add Script', addType: 'script', match: function (b) { return b.type === 'script' || b.type === 'file'; } },
        { key: 'mine:expression', title: 'Add Expression', addType: 'expression', match: function (b) { return b.type === 'expression'; } }
    ];
    var collapsed = { 'online:script': true, 'online:expression': true };

    // 목록 항목 앞 아이콘 칸: 아이콘이 없으면 '?'
    function makeListIcon(iconPath) {
        var ic = document.createElement('span');
        ic.className = 'ic';
        if (!Store.renderIcon(ic, iconPath)) { ic.textContent = '?'; ic.classList.add('none'); }
        return ic;
    }
    var online = { busy: {}, error: '', loading: false }; // busy: 다운로드 중인 path

    function find(id) {
        for (var i = 0; i < config.buttons.length; i++) if (config.buttons[i].id === id) return config.buttons[i];
        return null;
    }

    function saveAndNotify() {
        Store.save(config);
        Events.send(Events.TYPES.CHANGED);
    }

    function flash(text, isError) {
        var m = $('msg');
        m.textContent = text;
        m.title = text;
        m.className = isError ? 'error' : '';
        clearTimeout(flash.t);
        flash.t = setTimeout(function () { m.textContent = ''; }, 2500);
    }

    // ---------- 왼쪽 목록 ----------
    function renderList() {
        var q = $('search').value.trim().toLowerCase();
        var list = $('list');
        list.innerHTML = '';

        var panelRow = document.createElement('div');
        panelRow.className = 'cat panel-item' + (selectedId === PANEL ? ' selected' : '');
        panelRow.innerHTML = '<svg viewBox="0 0 24 24"><path d="M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z"/></svg><span class="t">패널 설정</span>';
        panelRow.onclick = function () { select(PANEL); };
        list.appendChild(panelRow);

        renderOnlineList(list, q);

        // Add Script / Add Expression: 직접 만든 버튼 (+ 로 추가)
        MINE_GROUPS.forEach(function (g) {
            var items = config.buttons.filter(function (b) { return b.source !== 'online' && g.match(b); }).filter(function (b) {
                return !q || (b.name + ' ' + b.displayName).toLowerCase().indexOf(q) >= 0;
            });
            var head = document.createElement('div');
            head.className = 'cat' + (collapsed[g.key] ? ' closed' : '');
            head.innerHTML = '<span class="arrow"></span><span class="t"></span><span class="count"></span><span class="add" title="추가">+</span>';
            head.querySelector('.t').textContent = g.title;
            head.querySelector('.count').textContent = items.length;
            head.onclick = function () { collapsed[g.key] = !collapsed[g.key]; renderList(); };
            head.querySelector('.add').onclick = function (e) { e.stopPropagation(); addButton(g.addType); };
            list.appendChild(head);
            if (collapsed[g.key]) return;
            items.forEach(function (b) {
                var row = document.createElement('div');
                row.className = 'item' + (b.id === selectedId ? ' selected' : '');
                row.innerHTML = '<span class="t"></span><span class="trash" title="삭제">' +
                    '<svg viewBox="0 0 24 24"><path d="M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg></span>';
                row.querySelector('.t').textContent = b.name || b.displayName;
                row.insertBefore(makeListIcon(b.icon), row.firstChild);
                row.onclick = function () { select(b.id); };
                row.querySelector('.trash').onclick = function (e) { e.stopPropagation(); removeButton(b.id); };
                list.appendChild(row);
            });
        });
        renderDock();
    }

    // ---------- TRPL Online Script 목록 ----------
    function onlineButton(path) {
        for (var i = 0; i < config.buttons.length; i++) {
            var b = config.buttons[i];
            if (b.source === 'online' && b.onlinePath === path) return b;
        }
        return null;
    }

    function timeText(ms) {
        var d = new Date(ms), p = function (n) { return (n < 10 ? '0' : '') + n; };
        return p(d.getHours()) + ':' + p(d.getMinutes());
    }

    function renderOnlineList(list, q) {
        var cache = Online.cached();
        var note = document.createElement('div');
        note.className = 'online-note' + (online.error ? ' error' : '');
        note.textContent = online.loading ? '목록을 불러오는 중입니다...'
            : online.error ? online.error + (cache ? ' (마지막 목록 표시)' : '')
            : cache ? '마지막 갱신 ' + timeText(cache.fetchedAt)
            : '목록이 없습니다. ⟳ 버튼을 눌러 불러오세요.';

        // Github 머리 (새로고침 + 갱신 상태) 아래 Script / Expression 하위 목록
        var head = document.createElement('div');
        head.className = 'cat' + (collapsed[GITHUB] ? ' closed' : '');
        head.innerHTML = '<span class="arrow"></span><span class="t">Github</span>' +
            '<span class="add refresh' + (online.loading ? ' spin' : '') + '" title="목록 새로고침">⟳</span>';
        head.onclick = function () { collapsed[GITHUB] = !collapsed[GITHUB]; renderList(); };
        head.querySelector('.refresh').onclick = function (e) { e.stopPropagation(); refreshOnline(true); };
        list.appendChild(head);
        if (collapsed[GITHUB]) return;
        list.appendChild(note);

        ONLINE_GROUPS.forEach(function (g) {
            var items = cache ? cache.items.filter(function (it) { return it.kind === g.kind; }) : [];
            // GitHub에서 삭제됐지만 패널에 남아있는 버튼도 목록에 표시 (편집·제거용)
            var paths = {};
            items.forEach(function (it) { paths[it.path] = true; });
            config.buttons.forEach(function (b) {
                var kind = b.type === 'expression' ? 'expression' : 'script';
                if (b.source === 'online' && kind === g.kind && !paths[b.onlinePath]) {
                    items.push({ path: b.onlinePath, name: b.name, kind: kind, sha: b.onlineSha, deleted: true });
                }
            });
            items = items.filter(function (it) { return !q || it.name.toLowerCase().indexOf(q) >= 0; });
            var sub = document.createElement('div');
            sub.className = 'cat sub' + (collapsed[g.key] ? ' closed' : '');
            sub.innerHTML = '<span class="arrow"></span><span class="t"></span><span class="count"></span>';
            sub.querySelector('.t').textContent = g.title;
            sub.querySelector('.count').textContent = items.length;
            sub.onclick = function () { collapsed[g.key] = !collapsed[g.key]; renderList(); };
            list.appendChild(sub);
            if (!collapsed[g.key]) items.forEach(function (it) { list.appendChild(onlineRow(it)); });
        });
    }

    function onlineRow(it) {
        var b = onlineButton(it.path);
        var row = document.createElement('div');
        row.className = 'item online' + (b ? ' added' : '') + (b && b.id === selectedId ? ' selected' : '');
        row.innerHTML = '<span class="t"></span>' +
            (it.deleted ? '<span class="gone" title="GitHub 저장소에서 삭제된 파일입니다. 내려받은 사본으로 계속 실행됩니다.">삭제됨</span>' : '') +
            (b && !it.deleted && b.onlineSha !== it.sha ? '<span class="update" title="GitHub에 새 버전이 있습니다">업데이트</span>' : '') +
            '<span class="check" title="' + (b ? '패널에서 제거' : '패널에 추가') + '">' +
            (online.busy[it.path] ? '…' : b ? '✓' : '') + '</span>';
        row.querySelector('.t').textContent = b ? (b.name || it.name) : it.name;
        row.title = it.path;
        row.insertBefore(makeListIcon(b && b.icon), row.firstChild);

        row.onclick = function () { if (b) select(b.id); };
        row.querySelector('.check').onclick = function (e) {
            e.stopPropagation();
            b ? removeButton(b.id) : addOnline(it);
        };
        var up = row.querySelector('.update');
        if (up) up.onclick = function (e) { e.stopPropagation(); updateOnline(it); };
        return row;
    }

    function refreshOnline(force) {
        online.loading = true;
        renderList();
        Online.refresh(force, function (err) {
            online.loading = false;
            online.error = err ? err.message : '';
            renderList();
        });
    }

    // GitHub에서 받아 버튼 추가 (스크립트 = Link file, 익스프레션 = Expression)
    function addOnline(it) {
        if (online.busy[it.path]) return;
        online.busy[it.path] = true;
        renderList();
        Online.download(it, function (err, res) {
            delete online.busy[it.path];
            if (err) { online.error = err.message; renderList(); return; }
            config = Store.load();
            var isExpr = it.kind === 'expression';
            var nb = {
                id: 'b_' + Date.now().toString(36),
                source: 'online', onlinePath: it.path, onlineSha: it.sha,
                type: isExpr ? 'expression' : 'file',
                displayName: it.name, name: it.name,
                filePath: res.filePath || '', code: res.code || '',
                icon: '', description: '', helptip: '',
                bgColor: Store.DEFAULT_BG, btnColor: '', secondaryColor: '#ffffff'
            };
            // 예전에 뺐던 버튼이면 그때 설정, 아니면 배포 기본값의 이름·아이콘·색·설명을 그대로 복원
            var keep = (config.removedOnline || {})[it.path] || Store.defaultButton(it.path);
            if (keep) KEEP_FIELDS.forEach(function (k) { if (keep[k] !== undefined) nb[k] = keep[k]; });
            if (config.removedOnline) delete config.removedOnline[it.path];
            config.buttons.push(nb);
            online.error = '';
            saveAndNotify();
            renderList();
        });
    }

    // 코드만 새 버전으로 교체 (이름·아이콘·컬러·크기 유지)
    function updateOnline(it) {
        if (online.busy[it.path]) return;
        online.busy[it.path] = true;
        renderList();
        Online.download(it, function (err, res) {
            delete online.busy[it.path];
            if (err) { online.error = err.message; renderList(); return; }
            config = Store.load();
            var b = onlineButton(it.path);
            if (b) {
                if (res.filePath) b.filePath = res.filePath;
                if (res.code != null) b.code = res.code;
                b.onlineSha = it.sha;
                saveAndNotify();
                if (b.id === selectedId) fillForm();
            }
            online.error = '';
            renderList();
        });
    }

    // ---------- 오른쪽 폼 ----------
    function select(id) {
        selectedId = id;
        var b = find(id);
        if (b && b.source === 'online') { delete collapsed[GITHUB]; delete collapsed['online:' + (b.type === 'expression' ? 'expression' : 'script')]; }
        if (b && b.source !== 'online') delete collapsed[b.type === 'expression' ? 'mine:expression' : 'mine:script'];
        renderList();
        fillForm();
    }

    function fillForm() {
        var isPanel = selectedId === PANEL;
        $('panelView').hidden = !isPanel;
        if (isPanel) { $('empty').hidden = $('form').hidden = true; $('detail').classList.remove('insp'); fillPanelView(); return; }

        var b = find(selectedId);
        $('empty').hidden = !!b;
        $('form').hidden = !b;
        $('detail').classList.toggle('insp', !!b);
        if (!b) return;
        filling = true;
        markDirty(false);
        $('hTitle').textContent = b.displayName || b.name || '';
        var tags = [b.source === 'online' ? 'Online' : '내 스크립트', b.type === 'expression' ? 'Expression' : b.type === 'file' ? '파일 연결' : 'Script'];
        $('hTags').innerHTML = '';
        tags.forEach(function (t) {
            var tg = document.createElement('span');
            tg.className = 'tag' + (t === 'Expression' ? ' expr' : '');
            tg.textContent = t;
            $('hTags').appendChild(tg);
        });

        var isExpr = b.type === 'expression';
        $('fDisplay').value = b.displayName || '';
        $('fName').value = b.name || '';
        $('fCode').value = b.code || '';
        $('fDesc').value = b.description || '';
        $('fHelp').value = b.helptip || '';
        $('fLink').checked = b.type === 'file';
        draftPath = b.filePath || '';

        $('lName').textContent = isExpr ? '익스프레션 이름' : '스크립트 이름';
        $('lCode').textContent = isExpr ? '익스프레션' : '스크립트';
        $('linkRow').hidden = isExpr;
        updateLinkUI();

        // Online Script: 코드·파일은 GitHub가 원본 → 읽기 전용
        var isOnline = b.source === 'online';
        $('onlineInfo').hidden = !isOnline;
        $('fCode').readOnly = isOnline;
        if (isOnline) {
            $('onlineInfo').textContent = 'GitHub 원본: ' + b.onlinePath + ' (코드는 GitHub에서 수정하세요. 이름·아이콘·컬러·크기는 변경할 수 있습니다.)';
            $('linkRow').hidden = true;
            $('codeBox').hidden = !isExpr;
        }

        draft = {
            icon: b.icon || '',
            bgColor: Store.bgOf(b.bgColor, b.type),
            btnColor: b.btnColor || '',
            secondaryColor: Store.fgOf(b.secondaryColor, b.type, '#ffffff'),
            iconScale: typeof b.iconScale === 'number' ? b.iconScale : null, // null = 공통값
            fontSize: typeof b.fontSize === 'number' ? b.fontSize : null
        };
        fillColors();
        fillSizes('button');
        renderPresets();
        renderPreview();
        filling = false;
    }

    // ---------- 크기 (슬라이더 + 숫자) ----------
    function sizeRows(scope) {
        return Array.prototype.slice.call(document.querySelectorAll('.size-row[data-scope="' + scope + '"]'));
    }

    function clamp(key, v) {
        var r = Store.RANGES[key];
        v = Math.round(+v);
        return isNaN(v) ? null : Math.min(r.max, Math.max(r.min, v));
    }

    // 화면 값 채우기. panel: config.settings / button: draft (null이면 공통값 표시 + 비활성)
    function fillSizes(scope) {
        sizeRows(scope).forEach(function (row) {
            var key = row.getAttribute('data-key');
            var common = config.settings[key];
            var own = scope === 'button' ? draft[key] : common;
            var useCommon = scope === 'button' && own === null;
            var v = useCommon ? common : own;
            row.querySelector('input[type=range]').value = v;
            row.querySelector('.num').value = v;
            if (scope === 'button') {
                row.querySelector('.common').checked = useCommon;
                row.querySelector('input[type=range]').disabled = useCommon;
                row.querySelector('.num').disabled = useCommon;
            }
        });
    }

    function onSizeChange(scope, key, v) {
        if (scope === 'button') {
            draft[key] = v;
            renderPreview();
            return;
        }
        config = Store.load(); // 다른 쪽 변경 덮어쓰기 방지
        config.settings[key] = v;
        saveAndNotify(); // 패널 즉시 반영
        renderPanelPreview();
    }

    ['panel', 'button'].forEach(function (scope) {
        sizeRows(scope).forEach(function (row) {
            var key = row.getAttribute('data-key');
            var r = Store.RANGES[key];
            var range = row.querySelector('input[type=range]');
            var num = row.querySelector('.num');
            range.min = num.min = r.min;
            range.max = num.max = r.max;
            row.querySelector('.unit').textContent = r.unit;

            range.oninput = function () {
                num.value = range.value;
                onSizeChange(scope, key, +range.value);
            };
            num.onchange = function () {
                var v = clamp(key, num.value);
                if (v === null) { num.value = range.value; return; }
                num.value = range.value = v;
                onSizeChange(scope, key, v);
            };
            var common = row.querySelector('.common');
            if (common) common.onchange = function () {
                draft[key] = common.checked ? null : +range.value;
                fillSizes('button');
                renderPreview();
            };
        });
    });

    // ---------- Panel Settings 화면 ----------
    function fillPanelView() {
        fillSizes('panel');
        renderPanelPreview();
        if (document.activeElement !== $('fRepo')) $('fRepo').value = config.settings.repo;
        fillUpdateView();
    }

    // ---------- 업데이트 (확인·설치는 패널이 처리) ----------
    function fillUpdateView() {
        var u = Updater.info();
        var t = '현재 버전 v' + u.current;
        if (u.newer) t += ' · 새 버전 v' + u.latest + '이(가) 있습니다.';
        else if (u.latest) t += ' · 최신 버전입니다.';
        if (u.checkedAt) {
            var d = new Date(u.checkedAt);
            t += ' (마지막 확인 ' + (d.getMonth() + 1) + '/' + d.getDate() + ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) + ')';
        }
        $('updInfo').textContent = t;
        $('updMsg').textContent = u.error;
        $('fAutoUpd').checked = config.settings.autoUpdate !== false;
        $('btnUpdCheck').textContent = u.newer ? '지금 업데이트' : '지금 확인';
        $('btnUpdCheck').dataset.install = u.newer ? '1' : '';
    }

    $('fAutoUpd').onchange = function () {
        config = Store.load();
        config.settings.autoUpdate = $('fAutoUpd').checked;
        saveAndNotify();
    };

    $('btnUpdCheck').onclick = function () {
        $('updMsg').textContent = $('btnUpdCheck').dataset.install ? '패널에서 설치하는 중입니다...' : '확인 중입니다...';
        Events.send(Events.TYPES.UPDATE, { install: !!$('btnUpdCheck').dataset.install });
    };

    // 관리자 PC 판별: 저장 폴더에 admin 또는 admin.txt 파일이 있으면 관리자용 기능 표시
    function isAdmin() {
        return window.cep.fs.stat(Store.dir + '/admin').err === 0 ||
            window.cep.fs.stat(Store.dir + '/admin.txt').err === 0;
    }
    $('adminBox').hidden = !isAdmin();

    // 현재 구성을 확장 폴더/defaults 로 내보내기
    $('btnExportDefaults').onclick = function () {
        var r = Store.exportDefaults(Store.load());
        var box = $('exportMsg');
        box.hidden = false;
        box.className = 'export-msg' + (r.ok && !r.missing.length ? '' : ' warn');
        if (!r.ok) { box.textContent = '기본값을 저장하지 못했습니다. 확장 폴더의 쓰기 권한을 확인하세요.'; return; }
        box.textContent = '저장되었습니다. Online Script 버튼 ' + r.buttons + '개 · 아이콘 ' + r.icons + '개\n' +
            '위치: ' + r.dir +
            (r.excluded.length ? '\n제외된 버튼(직접 작성·로컬 연결): ' + r.excluded.join(', ') : '') +
            (r.missing.length ? '\n내려받은 파일이 없는 버튼: ' + r.missing.join(', ') + ' (패널에서 제거 후 다시 추가하세요)' : '');
    };

    // TRPL Online Script 저장소 (owner/repo 형식)
    $('btnRepoSave').onclick = function () {
        var v = $('fRepo').value.trim()
            .replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$/i, '').replace(/\/+$/, '');
        if (!/^[\w.-]+\/[\w.-]+$/.test(v)) {
            $('repoMsg').textContent = '저장소는 "사용자명/저장소명" 형식으로 입력하세요.';
            $('repoMsg').className = 'error';
            return;
        }
        config = Store.load();
        config.settings.repo = v;
        saveAndNotify();
        $('fRepo').value = v;
        $('repoMsg').textContent = '저장되었습니다. 목록을 다시 불러옵니다.';
        $('repoMsg').className = '';
        refreshOnline(true);
    };

    // 실제 버튼 최대 4개를 공통 크기로 미리보기
    function renderPanelPreview() {
        var box = $('panelPreview');
        box.innerHTML = '';
        var samples = config.buttons.slice(0, 4);
        if (!samples.length) samples = [{ displayName: 'BTN' }];
        samples.forEach(function (b) {
            box.appendChild(makeBtnEl(b, Store.sizeOf(config, b)));
        });
    }

    $('btnPanelDefault').onclick = function () {
        config = Store.load();
        Object.keys(Store.DEFAULT_SETTINGS).forEach(function (k) { config.settings[k] = Store.DEFAULT_SETTINGS[k]; });
        saveAndNotify();
        fillPanelView();
        $('panelMsg').textContent = '기본값으로 복원했습니다.';
        setTimeout(function () { $('panelMsg').textContent = ''; }, 2000);
    };

    // ---------- 컬러 ----------
    // key: draft 키, transparentValue: 체크박스 켰을 때 값 ('transparent' 또는 '' = 기본)
    var COLOR_ROWS = [
        { key: 'bgColor', swatch: 'cBg', hex: 'hBg', check: 'tBg', off: 'transparent' },
        { key: 'btnColor', swatch: 'cBtn', hex: 'hBtn', check: 'tBtn', off: '' },
        { key: 'secondaryColor', swatch: 'cSec', hex: 'hSec' }
    ];

    function isHex(v) { return /^#[0-9a-f]{6}$/i.test(v); }

    function fillColors() {
        COLOR_ROWS.forEach(function (r) {
            var v = draft[r.key];
            var isOff = r.check && v === r.off;
            var shown = isOff ? (r.key === 'btnColor' ? DEFAULT_BORDER : Store.DEFAULT_BG) : v;
            if (r.check) $(r.check).checked = isOff;
            $(r.swatch).value = isHex(shown) ? shown : '#000000';
            $(r.hex).value = isOff ? '' : v;
            $(r.swatch).disabled = $(r.hex).disabled = isOff;
        });
    }

    COLOR_ROWS.forEach(function (r) {
        $(r.swatch).oninput = function () {
            draft[r.key] = $(r.swatch).value;
            $(r.hex).value = draft[r.key];
            renderPreview();
        };
        $(r.hex).oninput = function () {
            var v = $(r.hex).value.trim();
            if (v && v[0] !== '#') v = '#' + v;
            if (!isHex(v)) return;
            draft[r.key] = v.toLowerCase();
            $(r.swatch).value = draft[r.key];
            renderPreview();
        };
        if (r.check) $(r.check).onchange = function () {
            draft[r.key] = $(r.check).checked ? r.off : $(r.swatch).value;
            fillColors();
            renderPreview();
        };
    });

    // ---------- 아이콘 + 미리보기 ----------
    // 패널과 같은 모양의 버튼 요소 (b: 버튼 데이터, size: Store.sizeOf 결과)
    function makeBtnEl(b, size, el) {
        el = el || document.createElement('div');
        el.innerHTML = '';
        el.className = 'dock-btn';
        el.style.background = Store.bgOf(b.bgColor, b.type);
        el.style.borderColor = b.btnColor || 'transparent';
        el.style.color = Store.fgOf(b.secondaryColor, b.type, '#ffffff');
        el.style.setProperty('--btn-size', size.buttonSize + 'px');
        el.style.setProperty('--icon-scale', size.iconScale + '%');
        el.style.setProperty('--font-size', size.fontSize + 'px');

        var label = document.createElement('div');
        label.className = 'label';
        if (!Store.renderIcon(label, b.icon)) {
            label.textContent = b.displayName || '?';
            el.classList.add('text');
        }
        el.appendChild(label);
        return el;
    }

    function renderPreview() {
        var cur = find(selectedId);
        var b = {
            type: cur ? cur.type : '',
            icon: draft.icon, bgColor: draft.bgColor, btnColor: draft.btnColor, secondaryColor: draft.secondaryColor,
            displayName: $('fDisplay').value, iconScale: draft.iconScale, fontSize: draft.fontSize
        };
        makeBtnEl(b, Store.sizeOf(config, b), $('preview'));

        // 아이콘 행의 작은 미리보기
        var thumb = $('iconThumb');
        thumb.innerHTML = '';
        if (!Store.renderIcon(thumb, draft.icon)) thumb.textContent = '없음';
        $('btnIconClear').disabled = !draft.icon;
        $('iconName').textContent = draft.icon ? draft.icon.replace(/^.*[\\/]/, '').replace(/\.(svg|png)$/i, '') : '';

        $('hTitle').textContent = $('fDisplay').value || $('fName').value;
        renderPresets();
        scheduleSave();
    }

    // 색 프리셋 (한 번 클릭으로 적용)
    var PRESETS = {
        bgColor: ['#2e2e2e', '#3a3a3a', '#4a3b2a', '#2a4a3a', '#2a3a4a', '#3d2a40', '#4a2a2e', '#45401f', '#1f3f45'],
        secondaryColor: ['#ffffff', '#c8c8c8', '#9cc8ff', '#ffd27a', '#9fe870', '#ff9b8a']
    };
    function renderPresets() {
        Array.prototype.forEach.call(document.querySelectorAll('.presets'), function (box) {
            var key = box.getAttribute('data-key');
            box.innerHTML = '';
            PRESETS[key].forEach(function (c) {
                var sw = document.createElement('button');
                sw.type = 'button';
                sw.className = 'sw' + ((draft[key] || '').toLowerCase() === c ? ' on' : '');
                sw.style.background = c;
                sw.title = c;
                sw.onclick = function () {
                    draft[key] = c;
                    fillColors();
                    renderPresets();
                    renderPreview();
                };
                box.appendChild(sw);
            });
        });
    }

    $('fDisplay').oninput = renderPreview;
    ['fName', 'fHelp', 'fDesc', 'fCode'].forEach(function (id) { $(id).oninput = renderPreview; });

    $('btnIconFile').onclick = function () {
        var btn = $('btnIconFile');
        btn.disabled = true;
        pickFileModern({
            title: '아이콘 파일 선택',
            filter: 'Icons (*.svg;*.png)|*.svg;*.png',
            initialPath: ''
        }, function (path, error) {
            btn.disabled = false;
            if (error) return flash('파일을 선택하지 못했습니다: ' + error, true);
            if (!path) return;
            var copied = Store.copyIcon(path);
            if (!copied) return flash('아이콘을 복사하지 못했습니다.', true);
            draft.icon = copied;
            renderPreview();
        });
    };

    $('btnIconClear').onclick = function () {
        draft.icon = '';
        renderPreview();
    };

    function updateLinkUI() {
        var linked = $('fLink').checked && !$('linkRow').hidden;
        $('btnPick').disabled = !linked;
        $('fPath').textContent = linked ? (draftPath || '파일을 선택하세요.') : '';
        $('codeBox').hidden = linked;
        scheduleSave();
    }

    $('fLink').onchange = updateLinkUI;

    // 신형 Windows 파일 선택창: Node.js → PowerShell → .NET OpenFileDialog
    // opts: { title, filter, initialPath }
    // CEP Node: 메인 프레임은 require, 분리 컨텍스트·하위 프레임은 cep_node.require
    function nodeRequire() {
        if (typeof require === 'function') return require;
        if (window.cep_node && typeof window.cep_node.require === 'function') return window.cep_node.require;
        return null;
    }

    function pickFileModern(opts, callback) {
        var req = nodeRequire();
        if (!req) return callback(null, 'Node.js를 사용할 수 없습니다. After Effects를 다시 시작해 주세요.');

        var q = function (s) { return String(s).replace(/'/g, "''"); }; // PowerShell 문자열 이스케이프
        var dir = q((opts.initialPath || '').replace(/[\\/][^\\/]*$/, ''));
        var ps = [
            '[Console]::OutputEncoding = [System.Text.Encoding]::UTF8',
            'Add-Type -AssemblyName System.Windows.Forms',
            '[System.Windows.Forms.Application]::EnableVisualStyles()',
            '$d = New-Object System.Windows.Forms.OpenFileDialog',
            "$d.Title = '" + q(opts.title) + "'",
            "$d.Filter = '" + q(opts.filter) + "|All files (*.*)|*.*'",
            "if ('" + dir + "' -ne '') { $d.InitialDirectory = '" + dir + "' }",
            '$owner = New-Object System.Windows.Forms.Form',
            '$owner.TopMost = $true', // 설정 창 뒤로 숨지 않게
            'if ($d.ShowDialog($owner) -eq [System.Windows.Forms.DialogResult]::OK) { [Console]::Out.Write($d.FileName) }',
            '$owner.Dispose()'
        ].join('\n');

        // 따옴표·한글 문제 없게 UTF-16LE Base64로 전달
        var encoded = req('buffer').Buffer.from(ps, 'utf16le').toString('base64');
        req('child_process').execFile(
            'powershell.exe',
            ['-NoProfile', '-NonInteractive', '-STA', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encoded],
            { windowsHide: true, encoding: 'utf8' },
            function (err, stdout) {
                if (err) return callback(null, err.message);
                callback(stdout.trim());
            }
        );
    }

    $('btnPick').onclick = function () {
        var btn = $('btnPick');
        btn.disabled = true;
        pickFileModern({
            title: '스크립트 파일 선택',
            filter: 'Scripts (*.jsx;*.jsxbin;*.js)|*.jsx;*.jsxbin;*.js',
            initialPath: draftPath
        }, function (path, error) {
            btn.disabled = false;
            if (error) return flash('파일을 선택하지 못했습니다: ' + error, true);
            if (path) {
                draftPath = path;
                updateLinkUI();
            }
        });
    };

    // 폼 값 → 버튼에 저장 (바꾸면 자동 저장)
    function saveForm() {
        config = Store.load(); // 패널에서 바뀐 내용(순서 등) 덮어쓰기 방지
        var b = find(selectedId);
        if (!b) return;
        b.displayName = $('fDisplay').value.trim();
        b.name = $('fName').value.trim();
        if (b.source !== 'online') b.code = $('fCode').value;
        b.description = $('fDesc').value;
        b.helptip = $('fHelp').value;
        if (b.type !== 'expression' && b.source !== 'online') {
            b.type = $('fLink').checked ? 'file' : 'script';
            b.filePath = draftPath;
        }
        b.icon = draft.icon;
        b.bgColor = draft.bgColor;
        b.btnColor = draft.btnColor;
        b.secondaryColor = draft.secondaryColor;
        b.iconScale = draft.iconScale;
        b.fontSize = draft.fontSize;
        saveAndNotify();
        renderList();
        markDirty(false);
        flash('저장되었습니다.');
    }
    $('btnUpdate').onclick = saveForm;

    // 저장하지 않은 변경이 있으면 머리에 표시
    var filling = false;   // fillForm 중에는 변경 표시 안 함
    function markDirty(on) {
        $('saveState').textContent = on ? '저장하지 않은 변경 있음' : '';
        $('btnUpdate').classList.toggle('dirty', !!on);
    }
    function scheduleSave() {
        if (filling || selectedId === PANEL || !find(selectedId)) return;
        markDirty(true);
    }

    // 되돌리기: 마지막으로 저장한 상태로 폼을 다시 채움
    $('btnReset').onclick = function () { fillForm(); flash('변경 사항을 취소했습니다.'); };
    $('btnRemove').onclick = function () { removeButton(selectedId); };

    // 코드 입력란에서 Tab 키 → 들여쓰기
    $('fCode').onkeydown = function (e) {
        if (e.key !== 'Tab') return;
        e.preventDefault();
        var t = e.target, s = t.selectionStart;
        t.value = t.value.slice(0, s) + '    ' + t.value.slice(t.selectionEnd);
        t.selectionStart = t.selectionEnd = s + 4;
        renderPreview();
    };

    // ---------- 추가 / 삭제 ----------
    function nextNumber(prefix) {
        var max = 0, re = new RegExp('^' + prefix + '(\\d+)$');
        config.buttons.forEach(function (b) {
            var m = re.exec(b.displayName || '');
            if (m) max = Math.max(max, +m[1]);
        });
        return max + 1;
    }

    function addButton(type) {
        config = Store.load();
        var isExpr = type === 'expression';
        var n = nextNumber(isExpr ? 'EXP' : 'SCR');
        var b = {
            id: 'b_' + Date.now().toString(36),
            type: type,
            displayName: (isExpr ? 'EXP' : 'SCR') + n,
            name: (isExpr ? 'new expression ' : 'new script ') + n,
            filePath: '', code: '', icon: '', description: '', helptip: '',
            bgColor: Store.DEFAULT_BG, btnColor: '', secondaryColor: '#ffffff'
        };
        config.buttons.push(b);
        saveAndNotify();
        delete collapsed[isExpr ? 'mine:expression' : 'mine:script'];
        select(b.id);
        $('fDisplay').focus();
    }

    // Online 버튼을 뺐다가 다시 넣을 때 복원할 항목
    var KEEP_FIELDS = ['displayName', 'icon', 'description', 'helptip', 'bgColor', 'btnColor', 'secondaryColor', 'iconScale', 'fontSize'];

    function removeButton(id) {
        config = Store.load();
        var gone = find(id);
        if (gone && gone.source === 'online') {
            Online.removeLocal(gone); // 내려받은 파일 정리
            // 다시 추가할 때 쓰도록 꾸민 설정은 남겨둠
            var kept = {};
            KEEP_FIELDS.forEach(function (k) { if (gone[k] !== undefined) kept[k] = gone[k]; });
            config.removedOnline = config.removedOnline || {};
            config.removedOnline[gone.onlinePath] = kept;
        }
        config.buttons =config.buttons.filter(function (b) { return b.id !== id; });
        if (selectedId === id) selectedId = null;
        saveAndNotify();
        renderList();
        fillForm();
    }

    // ---------- 타입 선택 창 ----------
    function showChooser() { $('chooser').hidden = false; }
    function hideChooser() { $('chooser').hidden = true; }

    Array.prototype.forEach.call(document.querySelectorAll('#chooser [data-type]'), function (btn) {
        btn.onclick = function () { hideChooser(); addButton(btn.getAttribute('data-type')); };
    });
    $('chooserCancel').onclick = hideChooser;

    // ---------- Iconify 검색 창 ----------
    var iconSearch = { query: '', start: 0 };

    Iconify.SETS.forEach(function (s) {
        var o = document.createElement('option');
        o.value = s.prefixes;
        o.textContent = s.label;
        $('icSet').appendChild(o);
    });

    function openIconSearch() {
        $('iconPicker').hidden = false;
        $('icQuery').focus();
        $('icQuery').select();
    }
    function closeIconSearch() { $('iconPicker').hidden = true; }

    function setSearchBusy(busy) {
        iconSearch.busy = busy;
        $('icGo').disabled = busy;
        $('icMore').disabled = busy;
    }

    function runIconSearch(more) {
        if (iconSearch.busy) return; // 연타 방지
        if (!more) {
            iconSearch.query = $('icQuery').value.trim();
            iconSearch.start = 0;
            $('icResults').innerHTML = '';
        }
        if (!iconSearch.query) return;
        $('icStatus').textContent = '검색 중입니다...';
        $('icMore').hidden = true;
        setSearchBusy(true);

        var fail = function (label, err) {
            setSearchBusy(false);
            $('icStatus').textContent = label + ': ' + err.message;
        };

        Iconify.search(iconSearch.query, $('icSet').value, iconSearch.start, function (err, res) {
            if (err) return fail('검색에 실패했습니다', err);
            // 썸네일용 아이콘 데이터를 세트별 묶음으로 받기
            Iconify.loadData(res.icons, function (err2) {
                if (err2) return fail('아이콘을 불러오지 못했습니다', err2);
                res.icons.forEach(function (id) {
                    if (!Iconify.has(id)) return; // 데이터 없는 아이콘은 생략
                    var cell = document.createElement('button');
                    cell.type = 'button';
                    cell.className = 'ic-cell';
                    cell.title = id;
                    cell.innerHTML = Iconify.toSvg(id);
                    cell.onclick = function () { pickIcon(id); };
                    $('icResults').appendChild(cell);
                });
                iconSearch.start += res.icons.length;
                setSearchBusy(false);
                $('icStatus').textContent = iconSearch.start ? $('icResults').children.length + '개의 아이콘이 표시되었습니다.' : '검색 결과가 없습니다.';
                $('icMore').hidden = !res.hasMore;
            });
        });
    }

    function pickIcon(id) {
        var path = Iconify.save(id); // 네트워크 요청 없음
        if (!path) { $('icStatus').textContent = '아이콘을 저장하지 못했습니다.'; return; }
        draft.icon = path;
        renderPreview();
        closeIconSearch();
    }

    $('btnIconSearch').onclick = openIconSearch;
    $('icClose').onclick = closeIconSearch;
    $('icGo').onclick = function () { runIconSearch(false); };
    $('icMore').onclick = function () { runIconSearch(true); };
    $('icSet').onchange = function () { runIconSearch(false); };
    $('icQuery').onkeydown = function (e) {
        if (e.key === 'Enter') { e.preventDefault(); runIconSearch(false); }
        if (e.key === 'Escape') closeIconSearch();
    };

    // ---------- 가운데: 패널 미리보기 (클릭 = 선택, 드래그 = 순서 변경) ----------
    var dragId = null;
    function renderDock() {
        var box = $('dockPreview');
        box.innerHTML = '';
        box.style.setProperty('--btn-size', config.settings.buttonSize + 'px');
        config.buttons.forEach(function (b) {
            var el = makeBtnEl(b, Store.sizeOf(config, b));
            if (b.id === selectedId) el.classList.add('selected');
            el.title = b.name || b.displayName || '';
            el.draggable = true;
            el.onclick = function () { select(b.id); };
            el.ondragstart = function (e) {
                dragId = b.id;
                el.classList.add('dragging');
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', b.id);
            };
            el.ondragend = function () { dragId = null; renderDock(); };
            el.ondragover = function (e) {
                if (!dragId || dragId === b.id) return;
                e.preventDefault();
                var r = el.getBoundingClientRect();
                var after = e.clientX > r.left + r.width / 2;
                el.classList.toggle('drop-after', after);
                el.classList.toggle('drop-before', !after);
            };
            el.ondragleave = function () { el.classList.remove('drop-before', 'drop-after'); };
            el.ondrop = function (e) {
                e.preventDefault();
                var after = el.classList.contains('drop-after');
                moveButton(dragId, b.id, after);
            };
            box.appendChild(el);
        });
    }

    // from 버튼을 to 버튼 앞(after=false) 또는 뒤에 놓기
    function moveButton(fromId, toId, after) {
        if (!fromId || fromId === toId) return;
        config = Store.load(); // 패널 쪽 변경 덮어쓰기 방지
        var from = -1;
        for (var i = 0; i < config.buttons.length; i++) if (config.buttons[i].id === fromId) from = i;
        if (from < 0) return;
        var moved = config.buttons.splice(from, 1)[0];
        var to = -1;
        for (var j = 0; j < config.buttons.length; j++) if (config.buttons[j].id === toId) to = j;
        if (to < 0) return;
        config.buttons.splice(after ? to + 1 : to, 0, moved);
        saveAndNotify();
        renderList();
    }

    // ---------- 열 폭·창 크기 기억 (%APPDATA%/TRPL_Sticker/ui.json, 배포 기본값과 무관) ----------
    var UI_FILE = Store.dir + '/ui.json';
    var COL_MIN = { side: 180, dockCol: 200 };
    var DETAIL_MIN = 360;
    var ui = (function () {
        try { return JSON.parse(Store.readText(UI_FILE) || '{}') || {}; } catch (e) { return {}; }
    })();
    function saveUi() {
        window.cep.fs.makedir(Store.dir);
        window.cep.fs.writeFile(UI_FILE, JSON.stringify(ui, null, 2));
    }
    // 오른쪽 설정 영역이 최소 폭을 지키도록 가운데 → 왼쪽 순으로 줄임
    function applyCols() {
        var side = $('side'), dock = $('dockCol');
        var sw = Math.max(COL_MIN.side, ui.side || 260);
        var dw = Math.max(COL_MIN.dockCol, ui.dockCol || 264);
        var room = window.innerWidth - DETAIL_MIN - 10;
        if (sw + dw > room) dw = Math.max(COL_MIN.dockCol, room - sw);
        if (sw + dw > room) sw = Math.max(COL_MIN.side, room - dw);
        side.style.width = sw + 'px';
        dock.style.width = dw + 'px';
    }
    Array.prototype.forEach.call(document.querySelectorAll('.divider'), function (dv) {
        dv.onmousedown = function (e) {
            e.preventDefault();
            var key = dv.getAttribute('data-target');
            var col = $(key);
            var startX = e.clientX, startW = col.getBoundingClientRect().width;
            var other = key === 'side' ? $('dockCol') : $('side');
            dv.classList.add('drag');
            document.body.classList.add('resizing');
            function onMove(ev) {
                var max = window.innerWidth - DETAIL_MIN - 10 - other.getBoundingClientRect().width;
                var w = Math.min(max, Math.max(COL_MIN[key], startW + ev.clientX - startX));
                col.style.width = w + 'px';
            }
            function onUp() {
                document.removeEventListener('mousemove', onMove);
                document.removeEventListener('mouseup', onUp);
                dv.classList.remove('drag');
                document.body.classList.remove('resizing');
                ui[key] = Math.round(col.getBoundingClientRect().width);
                saveUi();
            }
            document.addEventListener('mousemove', onMove);
            document.addEventListener('mouseup', onUp);
        };
    });
    // 창 크기: 마지막 크기로 복원 (manifest의 최소·최대 크기 안에서)
    if (ui.winW && ui.winH && window.CSInterface) {
        try { new CSInterface().resizeContent(ui.winW, ui.winH); } catch (e) {}
    }
    var resizeTimer;
    window.addEventListener('resize', function () {
        applyCols();
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function () {
            ui.winW = window.innerWidth; ui.winH = window.innerHeight;
            saveUi();
        }, 500);
    });
    applyCols();

    // ---------- 이벤트 ----------
    Events.on(Events.TYPES.COMMAND, function (cmd) {
        if (!cmd) return;
        config = Store.load();
        if (cmd.action === 'add') { renderList(); showChooser(); }
        if (cmd.action === 'edit') { hideChooser(); select(cmd.id); }
        if (cmd.action === 'panelSettings') { hideChooser(); select(PANEL); }
        if (cmd.action === 'open') { hideChooser(); renderList(); }
    });

    // 패널에서 순서 변경·삭제 시 목록만 갱신 (작성 중인 폼은 유지)
    Events.on(Events.TYPES.CHANGED, function () {
        config = Store.load();
        if (selectedId && selectedId !== PANEL && !find(selectedId)) { selectedId = null; fillForm(); }
        if (selectedId === PANEL) fillPanelView();
        renderList();
    });

    // 패널이 새 버전을 설치하면 설정 창도 새로 불러옴
    Events.on(Events.TYPES.RELOAD, function () { location.reload(); });

    $('search').oninput = renderList;

    renderList();
    fillForm();
    Events.send(Events.TYPES.READY);
    refreshOnline(false); // 최근 10분 내 갱신했으면 캐시 사용
})();
