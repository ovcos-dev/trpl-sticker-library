// TRPL Online Script: GitHub 공개 저장소의 scripts/, expressions/ 폴더를 목록화하고 내려받기
// - 목록: GitHub Contents API (폴더당 1회, 비로그인 IP당 시간당 60회 제한)
// - 파일: raw.githubusercontent.com (API 횟수 미포함). 캐시로 예전 내용이 오면 API(blob)로 다시 받음
// 문서: https://docs.github.com/en/rest/repos/contents

var Online = (function () {
    // CEP Node: 메인 프레임의 require가 없으면(분리 컨텍스트) cep_node의 것을 사용
    var require = typeof window.require === 'function' ? window.require
        : (window.cep_node && typeof window.cep_node.require === 'function' ? window.cep_node.require : undefined);
    var Buffer = window.Buffer || (window.cep_node && window.cep_node.Buffer);
    var BRANCH = 'main';
    var FOLDERS = [
        { name: 'scripts', kind: 'script', ext: /\.(jsx|jsxbin)$/i },
        { name: 'expressions', kind: 'expression', ext: /\.(js|txt)$/i }
    ];
    var MIN_INTERVAL = 10 * 60 * 1000; // 자동 갱신 최소 간격 (요청 제한 절약)

    var baseDir = Store.dir + '/online';
    var listFile = baseDir + '/list.json';

    function repo() { return Store.load().settings.repo; }

    function makedirs(path) {
        // 상위 폴더부터 차례로 생성 (makedir의 중간 폴더 생성 여부가 문서에 없어서)
        var parts = path.split('/'), cur = parts.shift();
        parts.forEach(function (p) { cur += '/' + p; window.cep.fs.makedir(cur); });
    }

    function httpError(status) {
        if (status === 403 || status === 429) return new Error('GitHub 요청 한도에 도달했습니다. 잠시 후 다시 시도하세요.');
        if (status === 404) return new Error('저장소 또는 폴더를 찾을 수 없습니다. 저장소 주소를 확인하세요.');
        return new Error('HTTP ' + status);
    }

    // 브라우저 fetch 먼저, 네트워크/CORS 실패일 때만 Node https로 재시도 (HTTP 오류는 재시도 안 함)
    // as: 'text' | 'bytes'(Uint8Array)
    function get(url, as, cb) {
        fetch(url, { headers: { Accept: 'application/vnd.github+json' } }).then(function (r) {
            if (!r.ok) { cb(httpError(r.status), null, r.status); return; }
            return (as === 'bytes' ? r.arrayBuffer().then(function (b) { return new Uint8Array(b); }) : r.text())
                .then(function (d) { cb(null, d); });
        }, function (netErr) {
            var req = typeof require === 'function' ? require : null;
            if (!req) return cb(new Error('네트워크에 연결할 수 없습니다.'));
            req('https').get(url, { headers: { 'User-Agent': 'TRPL-Sticker', Accept: 'application/vnd.github+json' } }, function (res) {
                var chunks = [];
                res.on('data', function (c) { chunks.push(c); });
                res.on('end', function () {
                    if (res.statusCode !== 200) return cb(httpError(res.statusCode), null, res.statusCode);
                    var buf = Buffer.concat(chunks);
                    cb(null, as === 'bytes' ? new Uint8Array(buf) : buf.toString('utf8'));
                });
            }).on('error', function () { cb(new Error('네트워크에 연결할 수 없습니다.')); });
        });
    }

    function encodePath(path) { return path.split('/').map(encodeURIComponent).join('/'); }

    // ---------- 목록 ----------
    // 캐시: { repo, fetchedAt, items: [{ path, name, kind, sha }] }
    function cached() {
        var t = Store.readText(listFile);
        try { var c = t && JSON.parse(t); if (c && c.repo === repo()) return c; } catch (e) { }
        return null;
    }

    function saveCache(c) {
        makedirs(baseDir);
        window.cep.fs.writeFile(listFile, JSON.stringify(c, null, 2));
    }

    // force=false면 최근 갱신 후 MIN_INTERVAL 안에는 요청하지 않고 캐시 반환
    // cb(err, cache) — 실패해도 캐시가 있으면 함께 전달
    function refresh(force, cb) {
        var c = cached();
        if (!force && c && Date.now() - c.fetchedAt < MIN_INTERVAL) return cb(null, c);

        var r = repo(), items = [], i = 0;
        (function next() {
            if (i >= FOLDERS.length) {
                var fresh = { repo: r, fetchedAt: Date.now(), items: items };
                saveCache(fresh);
                return cb(null, fresh);
            }
            var f = FOLDERS[i++];
            var url = 'https://api.github.com/repos/' + r + '/contents/' + f.name + '?ref=' + BRANCH;
            get(url, 'text', function (err, text, status) {
                if (err && status === 404) return next(); // 폴더가 없으면 빈 목록
                if (err) return cb(err, c);
                try {
                    JSON.parse(text).forEach(function (e) {
                        if (e.type !== 'file' || !f.ext.test(e.name)) return;
                        items.push({ path: e.path, name: e.name.replace(/\.[^.]+$/, ''), kind: f.kind, sha: e.sha });
                    });
                } catch (ex) { return cb(new Error('목록을 해석하지 못했습니다.'), c); }
                next();
            });
        })();
    }

    // ---------- 다운로드 ----------
    // git blob sha = sha1("blob <크기>\0" + 내용). Node(설정 창)에서만 검증, 없으면 검증 생략
    function blobSha(bytes) {
        if (typeof require !== 'function') return null;
        var crypto = require('crypto');
        var h = crypto.createHash('sha1');
        h.update('blob ' + bytes.length + '\0');
        h.update(Buffer.from(bytes));
        return h.digest('hex');
    }

    function utf8(bytes) { return new TextDecoder('utf-8').decode(bytes); }

    function fetchExact(item, cb) {
        var raw = 'https://raw.githubusercontent.com/' + repo() + '/' + BRANCH + '/' + encodePath(item.path);
        get(raw, 'bytes', function (err, bytes) {
            var sha = !err && blobSha(bytes);
            if (!err && (sha === null || sha === item.sha)) return cb(null, bytes);
            // raw 캐시가 예전 내용이면 sha로 정확한 버전 받기 (API 1회)
            var api = 'https://api.github.com/repos/' + repo() + '/git/blobs/' + item.sha;
            get(api, 'text', function (err2, text) {
                if (err2) return cb(err2);
                try {
                    var bin = atob(JSON.parse(text).content.replace(/\n/g, ''));
                    var out = new Uint8Array(bin.length);
                    for (var k = 0; k < bin.length; k++) out[k] = bin.charCodeAt(k);
                    cb(null, out);
                } catch (ex) { cb(new Error('파일을 해석하지 못했습니다.')); }
            });
        });
    }

    // 결과 cb(err, { filePath } | { code })
    // 스크립트: 저장 폴더 기준 상대 경로 'online/scripts/xxx.jsx' 로 저장 (한글 깨짐 방지로 .jsx에 BOM 보정)
    function download(item, cb) {
        fetchExact(item, function (err, bytes) {
            if (err) return cb(err);
            var text = utf8(bytes).replace(/^﻿/, '');
            if (item.kind === 'expression') return cb(null, { code: text });

            var rel = 'online/' + item.path;
            makedirs(Store.dir + '/' + rel.replace(/\/[^\/]+$/, ''));
            var isBin = /\.jsxbin$/i.test(item.path);
            var res = window.cep.fs.writeFile(Store.dir + '/' + rel, (isBin ? '' : '﻿') + text);
            res.err === 0 ? cb(null, { filePath: rel }) : cb(new Error('파일을 저장하지 못했습니다.'));
        });
    }

    function removeLocal(btn) {
        if (btn.type === 'file' && btn.filePath) window.cep.fs.deleteFile(Store.dir + '/' + btn.filePath);
    }

    return { refresh: refresh, cached: cached, download: download, removeLocal: removeLocal };
})();
