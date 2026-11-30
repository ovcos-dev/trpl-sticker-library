// TRPL Sticker - AE 쪽(ExtendScript) 함수 모음
// 반환 형식: "OK|메시지" 또는 "ERR|메시지"

// 0단계: 패널 ↔ AE 연결 확인용
function trpl_ping() {
    return "AE " + app.version;
}

// Link file: .jsx 파일 실행
function trpl_runFile(encPath, undoName) {
    var path = decodeURIComponent(encPath);
    var f = new File(path);
    if (!f.exists) return "ERR|파일을 찾을 수 없습니다: " + path;
    // Undo 그룹은 각 스크립트가 직접 관리 (독 그룹과 겹치면 Undo group mismatch 발생)
    try {
        $.evalFile(f);
        return "OK|실행이 완료되었습니다.";
    } catch (e) {
        return "ERR|" + e.toString() + " (line " + e.line + ")";
    }
}

// Script: 입력한 코드 실행
function trpl_runScript(encCode, undoName) {
    var code = decodeURIComponent(encCode);
    app.beginUndoGroup(decodeURIComponent(undoName));
    try {
        eval(code);
        return "OK|실행이 완료되었습니다.";
    } catch (e) {
        return "ERR|" + e.toString() + " (line " + e.line + ")";
    } finally {
        app.endUndoGroup();
    }
}

// Expression: 선택된 속성에 익스프레션 적용 (기존 익스프레션 덮어쓰기)
function trpl_applyExpression(encExpr, undoName) {
    var expr = decodeURIComponent(encExpr);
    var comp = app.project.activeItem;
    if (!(comp instanceof CompItem)) return "ERR|컴포지션을 열고 속성을 선택하세요.";

    var props = comp.selectedProperties;
    if (props.length === 0) return "ERR|선택된 속성이 없습니다.";

    app.beginUndoGroup(decodeURIComponent(undoName));
    var count = 0;
    try {
        for (var i = 0; i < props.length; i++) {
            var p = props[i];
            if (p.propertyType === PropertyType.PROPERTY && p.canSetExpression) {
                p.expression = expr;
                count++;
            }
        }
    } catch (e) {
        return "ERR|" + e.toString();
    } finally {
        app.endUndoGroup();
    }
    if (count === 0) return "ERR|익스프레션을 적용할 수 있는 속성이 없습니다.";
    return "OK|" + count + "개 속성에 적용되었습니다.";
}
