// Iconify 공개 API: 아이콘 검색 + 아이콘 데이터(묶음) 요청
// 문서: https://iconify.design/docs/api/
// 요청 수 최소화: 썸네일은 세트별 JSON 묶음 요청, 저장은 받아둔 데이터로 SVG 조립 (추가 요청 없음)

var Iconify = (function () {
    var API = 'https://api.iconify.design';
    var PAGE = 64;
    var MAX_URL = 500; // 공식 컴포넌트 기준 URL 길이 제한
    var cache = {};    // 'prefix:name' → { body, left, top, width, height }

    var SETS = [
        { label: '전체', prefixes: '' },
        { label: 'Material Symbols', prefixes: 'material-symbols' },
        { label: 'Lucide', prefixes: 'lucide' },
        { label: 'Tabler', prefixes: 'tabler' },
        { label: 'Phosphor', prefixes: 'ph' },
        { label: 'Material Design Icons', prefixes: 'mdi' }
    ];

    function httpError(status) {
        return new Error(status === 429 ? '요청이 많아 일시적으로 제한되었습니다. 잠시 후 다시 시도하세요.' : 'HTTP ' + status);
    }

    // 브라우저 fetch 먼저. 네트워크/CORS 실패일 때만 Node https로 재시도 (HTTP 오류는 재시도 안 함)
    function getText(url, cb) {
        fetch(url).then(function (r) {
            if (!r.ok) { cb(httpError(r.status)); return; }
            return r.text().then(function (t) { cb(null, t); });
        }, function (netErr) {
            var req = typeof require === 'function' ? require : null;
            if (!req) return cb(netErr);
            req('https').get(url, function (res) {
                var chunks = [];
                res.on('data', function (c) { chunks.push(c); });
                res.on('end', function () {
                    if (res.statusCode !== 200) return cb(httpError(res.statusCode));
                    cb(null, Buffer.concat(chunks).toString('utf8'));
                });
            }).on('error', cb);
        });
    }

    // 결과: { icons: ['prefix:name', ...], hasMore }
    // API는 'limit'개까지 검색한 뒤 'start'번째부터 잘라서 반환하며, start < limit 이어야 함 (아니면 HTTP 400)
    // → 다음 페이지는 limit을 늘리고 start를 이전 개수로 지정. limit 최대 999
    var MAX_LIMIT = 999;
    function search(query, prefixes, start, cb) {
        start = start || 0;
        var limit = Math.min(MAX_LIMIT, start + PAGE);
        if (start >= limit) return cb(null, { icons: [], hasMore: false });
        var url = API + '/search?query=' + encodeURIComponent(query) +
            '&limit=' + limit + '&start=' + start +
            (prefixes ? '&prefixes=' + encodeURIComponent(prefixes) : '');
        getText(url, function (err, text) {
            if (err) return cb(err);
            try {
                var data = JSON.parse(text);
                cb(null, { icons: data.icons || [], hasMore: data.total >= data.limit && data.limit < MAX_LIMIT });
            } catch (e) { cb(e); }
        });
    }

    // 아이콘 id 목록 → 세트별 URL 묶음 (URL 길이 제한 내로 분할)
    function buildUrls(ids) {
        var byPrefix = {};
        ids.forEach(function (id) {
            if (cache[id]) return;
            var p = id.split(':');
            (byPrefix[p[0]] = byPrefix[p[0]] || []).push(p[1]);
        });
        var urls = [];
        Object.keys(byPrefix).forEach(function (prefix) {
            var base = API + '/' + prefix + '.json?icons=';
            var names = byPrefix[prefix].sort(), cur = [];
            names.forEach(function (n) {
                if (cur.length && (base + cur.concat(n).join(',')).length > MAX_URL) {
                    urls.push(base + cur.join(','));
                    cur = [];
                }
                cur.push(n);
            });
            if (cur.length) urls.push(base + cur.join(','));
        });
        return urls;
    }

    function storeSet(data) {
        var dw = data.width || 16, dh = data.height || 16;
        var dl = data.left || 0, dt = data.top || 0;
        Object.keys(data.icons || {}).forEach(function (name) {
            var ic = data.icons[name];
            cache[data.prefix + ':' + name] = {
                body: ic.body,
                left: ic.left != null ? ic.left : dl, top: ic.top != null ? ic.top : dt,
                width: ic.width || dw, height: ic.height || dh
            };
        });
    }

    // 아이콘 데이터 받아서 캐시에 저장. 요청은 순차 실행 (동시 요청 폭주 방지)
    function loadData(ids, cb) {
        var urls = buildUrls(ids);
        (function next(i) {
            if (i >= urls.length) return cb(null);
            getText(urls[i], function (err, text) {
                if (err) return cb(err);
                try { storeSet(JSON.parse(text)); } catch (e) { return cb(e); }
                next(i + 1);
            });
        })(0);
    }

    function has(id) { return !!cache[id]; }

    function toSvg(id) {
        var d = cache[id];
        if (!d) return '';
        return '<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="' +
            d.left + ' ' + d.top + ' ' + d.width + ' ' + d.height + '">' + d.body + '</svg>';
    }

    // 받아둔 데이터로 SVG 파일 저장 → 경로 (실패 시 null). 네트워크 요청 없음
    function save(id) {
        var svg = toSvg(id);
        return svg ? Store.saveIconSvg(id.replace(':', '_'), svg) : null;
    }

    return { SETS: SETS, search: search, loadData: loadData, has: has, toSvg: toSvg, save: save };
})();
