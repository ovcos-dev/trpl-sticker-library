/*
 * SRT to Lyrics v1.0
 * SRT 자막 파일을 읽어 활성 컴프에 줄별 텍스트 레이어를 만들고 페이드 인/아웃을 적용
 * 사용법: 대상 컴프를 활성화한 뒤 실행 → SRT 파일 선택
 */
(function () {
    var FONT_SIZE = 64;
    var POS = [960, 900];
    var FADE = 0.3; // 초

    var comp = app.project.activeItem;
    if (!(comp instanceof CompItem)) {
        alert("컴포지션을 먼저 활성화해 주세요.");
        return;
    }

    var f = File.openDialog("SRT 파일을 선택하세요", "SRT:*.srt,All:*.*");
    if (!f) return;

    f.encoding = "UTF-8";
    if (!f.open("r")) {
        alert("파일을 열 수 없습니다.");
        return;
    }
    var s = f.read();
    f.close();

    s = s.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
    // 채팅 붙여넣기 시 생기는 [00:00:12](https://...) 형태 정리
    s = s.replace(/\[(\d+:\d+:\d+)\]\([^)]*\)/g, "$1");

    var re = /(\d+):(\d+):(\d+)[,.](\d+)\s*-->\s*(\d+):(\d+):(\d+)[,.](\d+)/;
    function tsec(h, m, sec, ms) {
        return parseInt(h, 10) * 3600 + parseInt(m, 10) * 60 + parseInt(sec, 10) + parseInt(ms, 10) / 1000;
    }

    var lines = s.split("\n");
    var subs = [];
    for (var i = 0; i < lines.length; i++) {
        var m = lines[i].match(re);
        if (!m) continue;
        var st = tsec(m[1], m[2], m[3], m[4]);
        var en = tsec(m[5], m[6], m[7], m[8]);
        var txt = [];
        var j = i + 1;
        while (j < lines.length) {
            var ln = lines[j];
            if (ln.replace(/\s/g, "") === "") break;
            if (re.test(ln)) break;
            if (/^\s*\d+\s*$/.test(ln) && j + 1 < lines.length && re.test(lines[j + 1])) break;
            txt.push(ln.replace(/^\s+|\s+$/g, ""));
            j++;
        }
        if (txt.length && en > st) subs.push({ st: st, en: en, t: txt.join("\r") });
        i = j - 1;
    }

    if (!subs.length) {
        alert("SRT에서 자막을 찾지 못했습니다. 파일 형식/인코딩(UTF-8)을 확인해 주세요.");
        return;
    }

    app.beginUndoGroup("SRT to Lyrics");
    try {
        for (var k = 0; k < subs.length; k++) {
            var sb = subs[k];
            var L = comp.layers.addText(sb.t);

            var stp = L.property("ADBE Text Properties").property("ADBE Text Document");
            var td = stp.value;
            td.fontSize = FONT_SIZE;
            td.applyFill = true;
            td.fillColor = [1, 1, 1];
            td.applyStroke = false;
            td.justification = ParagraphJustification.CENTER_JUSTIFY;
            stp.setValue(td);

            var tr = L.property("ADBE Transform Group");
            tr.property("ADBE Position").setValue(POS);

            L.inPoint = sb.st;
            L.outPoint = sb.en;

            var fd = Math.min(FADE, (sb.en - sb.st) / 2);
            var op = tr.property("ADBE Opacity");
            op.setValueAtTime(sb.st, 0);
            op.setValueAtTime(sb.st + fd, 100);
            op.setValueAtTime(sb.en - fd, 100);
            op.setValueAtTime(sb.en, 0);
        }
    } finally {
        app.endUndoGroup();
    }
})();
