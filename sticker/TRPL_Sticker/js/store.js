// config.json 불러오기/저장
// 저장 위치: %APPDATA%\TRPL_Sticker\config.json

var Store = (function () {
    var cs = new CSInterface();
    var dir = cs.getSystemPath(SystemPath.USER_DATA) + '/TRPL_Sticker';
    var file = dir + '/config.json';

    function defaultConfig() {
        var extPath = cs.getSystemPath(SystemPath.EXTENSION);
        return {
            buttons: [
                {
                    id: 'b_001', type: 'script',
                    displayName: 'SCR1', name: 'sample script',
                    filePath: '', code: 'alert("TRPL Sticker: Script 버튼이 정상적으로 동작합니다.");',
                    icon: '', description: '', helptip: '샘플 Script 버튼',
                    bgColor: '#2e2e2e', btnColor: '', secondaryColor: '#ffffff'
                },
                {
                    id: 'b_002', type: 'expression',
                    displayName: 'EXP1', name: 'sample expression',
                    filePath: '', code: 'wiggle(2, 20)',
                    icon: '', description: '', helptip: '선택한 속성에 wiggle(2, 20) 적용',
                    bgColor: '#2e2e2e', btnColor: '', secondaryColor: '#ffffff'
                },
                {
                    id: 'b_003', type: 'file',
                    displayName: 'FILE1', name: 'sample file',
                    filePath: extPath + '/samples/hello.jsx', code: '',
                    icon: '', description: '', helptip: '샘플 Link file 버튼',
                    bgColor: '#2e2e2e', btnColor: '', secondaryColor: '#ffffff'
                }
            ]
        };
    }

    // 버튼 배경 기본값. 예전 기본값(#1e1e1e, #30302e)이 저장된 버튼도 새 기본값으로 표시
    // Expression 버튼은 기본값일 때 파란 톤으로 구분 (사용자가 직접 지정한 색은 그대로)
    var DEFAULT_BG = '#2e2e2e';
    var EXPR_BG = '#2a3340', EXPR_FG = '#9cc8ff';
    var BG_DEFAULTS = ['#1e1e1e', '#30302e', DEFAULT_BG, EXPR_BG];
    function bgOf(c, type) {
        var l = c ? c.toLowerCase() : '';
        var isDefault = !l;
        for (var i = 0; i < BG_DEFAULTS.length; i++) if (l === BG_DEFAULTS[i]) isDefault = true;
        if (!isDefault) return c;
        return type === 'expression' ? EXPR_BG : DEFAULT_BG;
    }
    // 아이콘·글자색: Expression 버튼이 기본값(비어 있음/흰색)이면 파란 글자. fallback = 그 외 기본값
    function fgOf(c, type, fallback) {
        var l = c ? c.toLowerCase() : '';
        if (type === 'expression' && (!l || l === '#ffffff' || l === EXPR_FG)) return EXPR_FG;
        return c || fallback;
    }

    // 패널 공통 크기 (버튼별 iconScale / fontSize 가 null·없으면 이 값 사용)
    var DEFAULT_SETTINGS = { buttonSize: 64, iconScale: 60, fontSize: 15 };
    var RANGES = {
        buttonSize: { min: 32, max: 128, unit: 'px' },
        iconScale: { min: 30, max: 90, unit: '%' },
        fontSize: { min: 8, max: 28, unit: 'px' }
    };

    var DEFAULT_REPO = 'ovcos-dev/trpl-sticker-library'; // TRPL Online Script 저장소

    // 기존 config.json에 settings가 없거나 빠진 값이 있으면 기본값으로 채움
    function withDefaults(cfg) {
        cfg.settings = cfg.settings || {};
        Object.keys(DEFAULT_SETTINGS).forEach(function (k) {
            if (typeof cfg.settings[k] !== 'number') cfg.settings[k] = DEFAULT_SETTINGS[k];
        });
        if (typeof cfg.settings.repo !== 'string' || !cfg.settings.repo) cfg.settings.repo = DEFAULT_REPO;
        if (typeof cfg.settings.autoUpdate !== 'boolean') cfg.settings.autoUpdate = true; // 자동 업데이트 기본 켜기
        return cfg;
    }

    // 버튼에 실제 적용할 크기 (버튼별 값 우선, 없으면 공통값)
    function sizeOf(cfg, btn) {
        var s = cfg.settings;
        return {
            buttonSize: s.buttonSize,
            iconScale: typeof btn.iconScale === 'number' ? btn.iconScale : s.iconScale,
            fontSize: typeof btn.fontSize === 'number' ? btn.fontSize : s.fontSize
        };
    }

    function load() {
        var res = window.cep.fs.readFile(file);
        if (res.err === 0) {
            try { return withDefaults(JSON.parse(res.data)); } catch (e) { /* 파싱 실패 시 기본값 */ }
        }
        // 첫 실행: 확장 폴더에 배포 기본값(defaults)이 있으면 그 구성으로 시작, 없으면 샘플 버튼
        var cfg = importDefaults() || defaultConfig();
        cfg = withDefaults(cfg);
        save(cfg);
        return cfg;
    }

    // ---------- 파일 복사 공통 (CEP 파일 API, Node 불필요) ----------
    function makedirs(path) {
        var parts = path.replace(/\\/g, '/').split('/'), cur = parts.shift();
        parts.forEach(function (p) { if (p) { cur += '/' + p; window.cep.fs.makedir(cur); } });
    }

    function copyFile(src, dest) {
        var r = window.cep.fs.readFile(src, cep.encoding.Base64);
        if (r.err !== 0) return false;
        makedirs(dest.replace(/\/[^\/]+$/, ''));
        return window.cep.fs.writeFile(dest, r.data, cep.encoding.Base64).err === 0;
    }

    // 폴더 안 모든 파일의 상대 경로 목록
    function listFiles(root, sub) {
        var out = [], base = sub ? root + '/' + sub : root;
        var r = window.cep.fs.readdir(base);
        if (r.err !== 0) return out;
        r.data.forEach(function (name) {
            var rel = sub ? sub + '/' + name : name;
            if (window.cep.fs.stat(root + '/' + rel).data.isDirectory()) out = out.concat(listFiles(root, rel));
            else out.push(rel);
        });
        return out;
    }

    // ---------- 배포 기본값 (확장 폴더/defaults) ----------
    var defaultsDir = cs.getSystemPath(SystemPath.EXTENSION) + '/defaults';

    // defaults 폴더 전체를 저장 폴더로 복사하고 config 반환 (없으면 null)
    function importDefaults() {
        var r = window.cep.fs.readFile(defaultsDir + '/config.json');
        if (r.err !== 0) return null;
        var cfg;
        try { cfg = JSON.parse(r.data); } catch (e) { return null; }
        listFiles(defaultsDir).forEach(function (rel) {
            if (rel !== 'config.json') copyFile(defaultsDir + '/' + rel, dir + '/' + rel);
        });
        return cfg;
    }

    // 배포 기본값에 있는 같은 Online 버튼 (없으면 null). 아이콘 파일이 없으면 기본값에서 복사
    var defaultsCache = null; // 배포 기본값은 실행 중 바뀌지 않으므로 한 번만 읽음
    function defaultButton(onlinePath) {
        if (!defaultsCache) {
            var r = window.cep.fs.readFile(defaultsDir + '/config.json');
            if (r.err !== 0) return null;
            try { defaultsCache = JSON.parse(r.data); } catch (e) { return null; }
        }
        var cfg = defaultsCache;
        for (var i = 0; i < cfg.buttons.length; i++) {
            var b = cfg.buttons[i];
            if (b.source !== 'online' || b.onlinePath !== onlinePath) continue;
            if (b.icon && !isAbsolute(b.icon) && !exists(dir + '/' + b.icon) && exists(defaultsDir + '/' + b.icon)) {
                copyFile(defaultsDir + '/' + b.icon, dir + '/' + b.icon);
            }
            return b;
        }
        return null;
    }

    // 현재 구성을 defaults 폴더로 내보내기
    // - 포함: TRPL Online Script 버튼(내려받은 파일 포함), 그 아이콘, 패널 설정
    // - 제외: 내 PC에 연결한 스크립트(Link file), 직접 입력한 Script / Expression 버튼
    // 결과: { buttons, icons, scripts, excluded: [버튼 이름], missing: [버튼 이름] }
    function exportDefaults(cfg) {
        listFiles(defaultsDir).forEach(function (rel) { window.cep.fs.deleteFile(defaultsDir + '/' + rel); });

        var out = JSON.parse(JSON.stringify(cfg));
        delete out.removedOnline; // 개인 기록은 배포하지 않음
        var excluded = out.buttons.filter(function (b) { return b.source !== 'online'; });
        out.buttons = out.buttons.filter(function (b) { return b.source === 'online'; });
        var report = {
            buttons: out.buttons.length, icons: 0, scripts: 0, missing: [],
            excluded: excluded.map(function (b) { return b.name || b.displayName; })
        };
        var used = {};
        var copied = {}; // 원본 경로 → 복사된 상대 경로 (같은 파일을 여러 버튼이 쓰면 한 번만 복사)
        function copyOnce(src, folder, fixedRel) {
            var key = src.replace(/\\/g, '/').toLowerCase();
            if (copied[key]) return copied[key];
            var rel = fixedRel || folder + '/' + uniqueName(folder, src.replace(/^.*[\\/]/, ''));
            if (!copyFile(src, defaultsDir + '/' + rel)) return null;
            return (copied[key] = rel);
        }
        function uniqueName(folder, name) {
            var stem = name.replace(/\.[^.]+$/, ''), ext = (name.match(/\.[^.]+$/) || [''])[0], n = 1, cand = name;
            while (used[folder + '/' + cand.toLowerCase()]) cand = stem + '_' + (++n) + ext;
            used[folder + '/' + cand.toLowerCase()] = true;
            return cand;
        }

        out.buttons.forEach(function (b) {
            // 아이콘
            if (b.icon) {
                var iconSrc = resolveIcon(b.icon);
                var iconRel = iconSrc && exists(iconSrc) && copyOnce(iconSrc, 'icons');
                b.icon = iconRel || '';
            }
            // Online 스크립트 파일 (익스프레션은 코드가 config 안에 있어 파일 없음)
            if (b.type !== 'file') return;
            var src = absPath(b.filePath);
            if (!(src && exists(src) && copyOnce(src, 'online', b.filePath))) report.missing.push(b.name || b.displayName);
        });

        Object.keys(copied).forEach(function (k) {
            if (/^icons\//.test(copied[k])) report.icons++; else report.scripts++;
        });

        makedirs(defaultsDir);
        var ok = window.cep.fs.writeFile(defaultsDir + '/config.json', JSON.stringify(out, null, 2)).err === 0;
        report.ok = ok;
        report.dir = defaultsDir;
        return report;
    }

    function save(cfg) {
        window.cep.fs.makedir(dir);
        return window.cep.fs.writeFile(file, JSON.stringify(cfg, null, 2)).err === 0;
    }

    function readText(path) {
        var res = window.cep.fs.readFile(path);
        return res.err === 0 ? res.data : null;
    }

    // ---------- 아이콘 ----------
    var iconDir = dir + '/icons';

    function exists(p) { return window.cep.fs.stat(p).err === 0; }

    function isAbsolute(p) { return /^[a-z]:[\\/]/i.test(p) || /^[\\/]/.test(p); }

    // 상대 경로(저장 폴더 기준)면 전체 경로로 변환 — Online 스크립트 실행용
    function absPath(p) { return !p || isAbsolute(p) ? p : dir + '/' + p; }

    // config에 저장된 아이콘 경로 → 실제 파일 경로 (없으면 null)
    // - 'icons/xxx.svg' 같은 상대 경로: 저장 폴더 기준
    // - 예전 전체 경로가 없으면 파일명으로 현재 icons 폴더에서 다시 찾음 (저장 폴더 이름이 바뀐 경우 대비)
    function resolveIcon(path) {
        if (!path) return null;
        if (!isAbsolute(path)) return dir + '/' + path;
        if (exists(path)) return path;
        var byName = iconDir + '/' + path.replace(/^.*[\\/]/, '');
        return exists(byName) ? byName : null;
    }

    // el 안에 아이콘을 그림. 성공하면 true (실패 시 호출한 쪽에서 텍스트 표시)
    function renderIcon(el, path) {
        path = resolveIcon(path);
        if (!path) return false;
        if (/\.svg$/i.test(path)) {
            var svg = readText(path);
            if (!svg) return false;
            el.innerHTML = svg;
            return true;
        }
        if (window.cep.fs.stat(path).err !== 0) return false;
        var img = document.createElement('img');
        img.src = 'file:///' + path.replace(/\\/g, '/');
        el.appendChild(img);
        return true;
    }

    // 아이콘 파일을 icons 폴더로 복사 → 상대 경로 'icons/...' 반환 (실패 시 null)
    function copyIcon(srcPath) {
        var res = window.cep.fs.readFile(srcPath, cep.encoding.Base64);
        if (res.err !== 0) return null;
        var ext = (srcPath.match(/\.[^.\\/]+$/) || [''])[0].toLowerCase();
        var base = srcPath.replace(/^.*[\\/]/, '').replace(/\.[^.]+$/, '').replace(/[^\w\-]/g, '_');
        var rel = 'icons/' + base + '_' + Date.now().toString(36) + ext;
        window.cep.fs.makedir(iconDir);
        return window.cep.fs.writeFile(dir + '/' + rel, res.data, cep.encoding.Base64).err === 0 ? rel : null;
    }

    // SVG 텍스트를 icons 폴더에 저장 → 상대 경로 'icons/...' 반환 (실패 시 null)
    function saveIconSvg(name, svgText) {
        var rel = 'icons/' + name.replace(/[^\w\-]/g, '_') + '.svg';
        window.cep.fs.makedir(iconDir);
        return window.cep.fs.writeFile(dir + '/' + rel, svgText).err === 0 ? rel : null;
    }

    return {
        load: load, save: save, readText: readText, dir: dir,
        DEFAULT_SETTINGS: DEFAULT_SETTINGS, RANGES: RANGES, sizeOf: sizeOf, DEFAULT_REPO: DEFAULT_REPO,
        renderIcon: renderIcon, copyIcon: copyIcon, saveIconSvg: saveIconSvg, absPath: absPath,
        exportDefaults: exportDefaults, defaultButton: defaultButton, DEFAULT_BG: DEFAULT_BG, bgOf: bgOf, fgOf: fgOf
    };
})();
