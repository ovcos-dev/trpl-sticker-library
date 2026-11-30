// TRPL Sticker 업데이트: GitHub Releases 최신 버전 확인 → TRPL_Sticker.zip 내려받아 확장 폴더에 덮어쓰기
// - 확인(check)·상태 표시는 패널/설정 창 공통, 설치(install)는 Node.js가 켜진 패널에서만
// - 상태 저장: %APPDATA%\TRPL_Sticker\update.json
// 문서: https://docs.github.com/en/rest/releases/releases#get-the-latest-release

var Updater = (function () {
    // CEP Node: 메인 프레임의 require가 없으면(분리 컨텍스트) cep_node의 것을 사용
    var require = typeof window.require === 'function' ? window.require
        : (window.cep_node && typeof window.cep_node.require === 'function' ? window.cep_node.require : undefined);
    var Buffer = window.Buffer || (window.cep_node && window.cep_node.Buffer);
    var cs = new CSInterface();
    var ASSET = 'TRPL_Sticker.zip';
    var INTERVAL = 6 * 60 * 60 * 1000; // 자동 확인 최소 간격 (GitHub 요청 제한 절약)
    var extDir = cs.getSystemPath(SystemPath.EXTENSION);
    var stateFile = Store.dir + '/update.json';

    // ---------- 상태 ----------
    function readState() {
        try { return JSON.parse(Store.readText(stateFile)) || {}; } catch (e) { return {}; }
    }
    function writeState(s) { window.cep.fs.writeFile(stateFile, JSON.stringify(s, null, 2)); }

    function versionOf(manifestText) {
        var m = /ExtensionBundleVersion="([^"]+)"/.exec(manifestText || '');
        return m ? m[1] : '0.0.0';
    }
    function currentVersion() { return versionOf(Store.readText(extDir + '/CSXS/manifest.xml')); }

    // a가 b보다 새 버전이면 양수
    function compare(a, b) {
        var x = String(a).replace(/^v/i, '').split('.'), y = String(b).replace(/^v/i, '').split('.');
        for (var i = 0; i < 3; i++) {
            var d = (parseInt(x[i], 10) || 0) - (parseInt(y[i], 10) || 0);
            if (d) return d;
        }
        return 0;
    }

    function info(st) {
        st = st || readState();
        var cur = currentVersion();
        return {
            current: cur, latest: st.latest || '', url: st.url || '',
            checkedAt: st.checkedAt || 0, error: st.error || '',
            newer: !!(st.latest && st.url && compare(st.latest, cur) > 0)
        };
    }

    // ---------- 확인 ----------
    // force=false면 최근 확인 후 INTERVAL 안에는 요청하지 않음. cb(err, info)
    function check(force, cb) {
        var st = readState();
        if (!force && st.checkedAt && Date.now() - st.checkedAt < INTERVAL) return cb(null, info(st));

        var url = 'https://api.github.com/repos/' + Store.load().settings.repo + '/releases/latest';
        fetch(url, { headers: { Accept: 'application/vnd.github+json' } }).then(function (r) {
            if (r.status === 403 || r.status === 429) throw new Error('GitHub 요청 한도에 도달했습니다. 잠시 후 다시 시도하세요.');
            if (r.status === 404) throw new Error('저장소에 릴리즈가 없습니다.');
            if (!r.ok) throw new Error('HTTP ' + r.status);
            return r.json();
        }).then(function (rel) {
            var asset = null;
            (rel.assets || []).forEach(function (a) { if (a.name === ASSET) asset = a; });
            st.checkedAt = Date.now();
            st.latest = String(rel.tag_name || '').replace(/^v/i, '');
            st.url = asset ? asset.browser_download_url : '';
            st.error = asset ? '' : '최신 릴리즈에 ' + ASSET + ' 파일이 없습니다.';
            writeState(st);
            cb(null, info(st));
        }).catch(function (e) {
            st.checkedAt = Date.now(); // 실패해도 간격 유지 (요청 반복 방지)
            st.error = (e && e.message) || '네트워크에 연결할 수 없습니다.';
            writeState(st);
            cb(new Error(st.error), info(st));
        });
    }

    // ---------- 설치 (Node.js 필요) ----------
    // GitHub 다운로드 주소는 다른 호스트로 리다이렉트되므로 직접 따라감
    function download(url, dest, cb, hops) {
        hops = hops || 0;
        require('https').get(url, { headers: { 'User-Agent': 'TRPL-Sticker', Accept: 'application/octet-stream' } }, function (res) {
            if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && hops < 5) {
                res.resume();
                return download(res.headers.location, dest, cb, hops + 1);
            }
            if (res.statusCode !== 200) { res.resume(); return cb(new Error('내려받지 못했습니다. (HTTP ' + res.statusCode + ')')); }
            var out = require('fs').createWriteStream(dest);
            res.pipe(out);
            out.on('finish', function () { out.close(function () { cb(null); }); });
            out.on('error', function (e) { cb(new Error('파일을 저장하지 못했습니다. (' + e.message + ')')); });
        }).on('error', function () { cb(new Error('네트워크에 연결할 수 없습니다.')); });
    }

    // 압축 해제: PowerShell Expand-Archive (설정 창의 파일 선택과 같은 방식으로 호출)
    function unzip(zip, dir, cb) {
        var q = function (s) { return String(s).replace(/'/g, "''"); };
        var ps = "$ErrorActionPreference = 'Stop'; Expand-Archive -LiteralPath '" + q(zip) + "' -DestinationPath '" + q(dir) + "' -Force";
        var encoded = require('buffer').Buffer.from(ps, 'utf16le').toString('base64');
        require('child_process').execFile(
            'powershell.exe',
            ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encoded],
            { windowsHide: true },
            function (err) { cb(err ? new Error('압축을 풀지 못했습니다. (PowerShell 실행이 제한되어 있는지 확인하세요)') : null); }
        );
    }

    function copyDir(src, dst) {
        var fs = require('fs'), path = require('path');
        if (!fs.existsSync(dst)) fs.mkdirSync(dst, { recursive: true });
        fs.readdirSync(src).forEach(function (n) {
            var s = path.join(src, n), d = path.join(dst, n);
            if (fs.statSync(s).isDirectory()) copyDir(s, d);
            else fs.copyFileSync(s, d);
        });
    }

    function removeDir(dir) {
        var fs = require('fs');
        try { if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true }); } catch (e) { }
    }

    // 버전 숫자만 다른 manifest는 재시작 불필요로 판단
    function stripVersions(t) {
        return t.replace(/(ExtensionBundleVersion=|<Extension Id="[^"]*" Version=)"[^"]*"/g, '$1""');
    }

    // cb(err, { restart: AE 재시작 필요 여부 })
    function install(url, latest, cb) {
        if (typeof require !== 'function') return cb(new Error('Node.js가 비활성화되어 있어 자동 설치할 수 없습니다.'));
        var fs = require('fs'), path = require('path'), os = require('os');
        var work = path.join(os.tmpdir(), 'trpl_sticker_update');
        removeDir(work);
        fs.mkdirSync(work, { recursive: true });
        var zip = path.join(work, ASSET), out = path.join(work, 'new');

        download(url, zip, function (err) {
            if (err) return cb(err);
            unzip(zip, out, function (err2) {
                if (err2) return cb(err2);
                var src = path.join(out, 'TRPL_Sticker');
                var mfNew = path.join(src, 'CSXS', 'manifest.xml');
                if (!fs.existsSync(mfNew)) return cb(new Error('릴리즈 파일 구조가 올바르지 않습니다. (TRPL_Sticker/CSXS/manifest.xml 없음)'));
                var newManifest = fs.readFileSync(mfNew, 'utf8');
                if (compare(versionOf(newManifest), latest) !== 0) return cb(new Error('릴리즈 태그(v' + latest + ')와 manifest 버전이 다릅니다.'));
                var oldManifest = fs.readFileSync(path.join(extDir, 'CSXS', 'manifest.xml'), 'utf8');

                // 덮어쓰기 전에 백업, 실패하면 되돌림
                var backup = path.join(work, 'backup');
                try {
                    copyDir(extDir, backup);
                    copyDir(src, extDir);
                } catch (e) {
                    try { copyDir(backup, extDir); } catch (e2) { }
                    return cb(new Error('파일을 덮어쓰지 못해 이전 버전으로 되돌렸습니다. (' + e.message + ')'));
                }
                removeDir(path.join(work, 'new'));
                cb(null, { restart: stripVersions(newManifest) !== stripVersions(oldManifest) });
            });
        });
    }

    // ---------- 설치 완료 안내 (패널 새로고침 후 1회) ----------
    function markInstalled(version, restart) {
        var st = readState();
        st.installed = { version: version, restart: !!restart };
        writeState(st);
    }
    function takeNotice() {
        var st = readState(), n = st.installed;
        if (!n) return null;
        delete st.installed;
        writeState(st);
        return n;
    }

    return {
        check: check, install: install, info: info, currentVersion: currentVersion,
        markInstalled: markInstalled, takeNotice: takeNotice
    };
})();
