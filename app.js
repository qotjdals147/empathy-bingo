/* 5×5 공감 빙고 — 보드 엔진 (앱팩 스낵 시리즈) */
(function () {
  'use strict';

  var S = window.BINGO;
  if (!S || !S.themes || !S.themes.length) return;

  var KEY = S.storageKey || 'ap_empathy_bingo_v1';
  var THEMES = S.themes;
  var BY_KEY = {};
  THEMES.forEach(function (t) { BY_KEY[t.key] = t; });

  var state = { theme: THEMES[0].key, checked: {} };
  THEMES.forEach(function (t) { state.checked[t.key] = {}; });

  /* 빙고 줄 12개: 가로 5, 세로 5, 대각선 2 */
  var LINES = [];
  (function () {
    var r, c;
    for (r = 0; r < 5; r++) {
      var row = [];
      for (c = 0; c < 5; c++) row.push(r * 5 + c);
      LINES.push(row);
    }
    for (c = 0; c < 5; c++) {
      var col = [];
      for (r = 0; r < 5; r++) col.push(r * 5 + c);
      LINES.push(col);
    }
    var d1 = [], d2 = [];
    for (var i = 0; i < 5; i++) { d1.push(i * 5 + i); d2.push(i * 5 + (4 - i)); }
    LINES.push(d1); LINES.push(d2);
  })();

  function load() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) {}
    if (!raw) return;
    try {
      var p = JSON.parse(raw);
      if (!p || p.v !== 1) return;
      if (BY_KEY[p.theme]) state.theme = p.theme;
      if (p.checked && typeof p.checked === 'object') {
        THEMES.forEach(function (t) {
          var src = p.checked[t.key];
          state.checked[t.key] = {};
          if (src && typeof src === 'object') {
            Object.keys(src).forEach(function (k) {
              var n = +k;
              if (n >= 0 && n < 25 && src[k]) state.checked[t.key][n] = 1;
            });
          }
        });
      }
    } catch (e) {}
  }
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ v: 1, theme: state.theme, checked: state.checked }));
    } catch (e) {}
  }

  var $ = function (id) { return document.getElementById(id); };
  var themesBox = $('themes'), grid = $('grid'), gradeEl = $('grade');
  var bingoCountEl = $('bingoCount'), cellCountEl = $('cellCount');
  var themeNameEl = $('themeName'), themeSubEl = $('themeSub');

  function theme() { return BY_KEY[state.theme] || THEMES[0]; }
  function isOn(i) { return !!state.checked[state.theme][i]; }
  function onCount() { return Object.keys(state.checked[state.theme]).length; }
  function bingos() { return LINES.filter(function (line) { return line.every(isOn); }); }
  function lineCells(lines) {
    var m = {};
    lines.forEach(function (line) { line.forEach(function (i) { m[i] = 1; }); });
    return m;
  }
  function gradeFor(n) {
    var g = theme().grades || [];
    var pick = g.length ? g[0][1] : '';
    g.forEach(function (pair) { if (n >= pair[0]) pick = pair[1]; });
    return pick;
  }

  function applyTheme() {
    var t = theme();
    var root = document.documentElement;
    root.style.setProperty('--accent', t.color);
    root.style.setProperty('--accent-soft', 'color-mix(in srgb, ' + t.color + ' 18%, var(--paper))');
    themeNameEl.textContent = t.label;
    themeSubEl.textContent = '누른 칸이 빙고가 됩니다';
    Array.prototype.forEach.call(themesBox.children, function (b) {
      b.setAttribute('aria-selected', b.dataset.key === state.theme ? 'true' : 'false');
    });
  }

  function render() {
    applyTheme();
    var lines = bingos();
    var inLine = lineCells(lines);
    var cells = grid.children;

    for (var i = 0; i < 25; i++) {
      var b = cells[i];
      b.setAttribute('aria-pressed', isOn(i) ? 'true' : 'false');
      b.classList.toggle('in-line', !!inLine[i]);
    }

    var n = lines.length, m = onCount();
    bingoCountEl.textContent = n;
    cellCountEl.textContent = m;
    var g = gradeFor(n);
    gradeEl.textContent = m === 0 ? '아직 아무 칸도 누르지 않았어요. 문장을 읽고 해당하는 칸을 눌러 보세요.' : g;
    gradeEl.classList.toggle('on', m > 0);
  }

  function buildTabs() {
    themesBox.innerHTML = '';
    THEMES.forEach(function (t) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'theme-tab'; b.dataset.key = t.key;
      b.setAttribute('role', 'tab'); b.style.setProperty('--tcolor', t.color);
      var dot = document.createElement('i'); dot.setAttribute('aria-hidden', 'true');
      b.appendChild(dot);
      b.appendChild(document.createTextNode(t.label));
      b.addEventListener('click', function () {
        if (state.theme === t.key) return;
        state.theme = t.key;
        save(); render();
      });
      themesBox.appendChild(b);
    });
  }

  function buildGrid() {
    grid.innerHTML = '';
    var cells = theme().cells;
    for (var i = 0; i < 25; i++) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'cell';
      b.textContent = cells[i] || '';
      (function (idx) {
        b.addEventListener('click', function () {
          var set = state.checked[state.theme];
          if (set[idx]) delete set[idx]; else set[idx] = 1;
          save(); render();
          if (set[idx]) {
            var now = bingos().length;
            if (now > lastBingo) {
              if (navigator.vibrate) { try { navigator.vibrate(30); } catch (e) {} }
              toast('빙고 ' + now + '줄!');
            }
            lastBingo = now;
          } else {
            lastBingo = bingos().length;
          }
        });
      })(i);
      grid.appendChild(b);
    }
  }

  /* ── 공유 ─────────────────────────────── */
  var toastEl = null, toastTimer = null;
  var lastBingo = 0;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement('div'); toastEl.className = 'toast';
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2200);
  }

  function summary() {
    var t = theme(), n = bingos().length, m = onCount();
    var text = t.label + ' · 빙고 ' + n + '줄 · ' + m + '/25칸';
    if (m > 0) text += '\n' + gradeFor(n);
    text += '\n앱팩 5×5 공감 빙고 ' + location.origin + '/';
    return text;
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.left = '-9999px';
      document.body.appendChild(ta); ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  function wrapLines(g, text, maxW, maxLines) {
    var lines = [], line = '';
    for (var i = 0; i < text.length; i++) {
      var test = line + text[i];
      if (g.measureText(test).width > maxW && line) {
        lines.push(line); line = text[i];
        if (lines.length === maxLines) break;
      } else { line = test; }
    }
    if (lines.length < maxLines && line) lines.push(line);
    return lines;
  }

  function makeCard() {
    var t = theme(), n = bingos().length, m = onCount();
    var W = 1080, H = 1350;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var g = cv.getContext('2d');
    var fontBlack = '"Black Han Sans", "Gothic A1", sans-serif';
    /* 카드의 한글은 시스템 폰트로 그린다. 웹폰트는 유니코드 서브셋이라
       캔버스에서 처음 쓰는 음절이 두부(□)로 나올 수 있다. */
    var fontBody = '"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR","Gothic A1",sans-serif';

    var bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#FFFDF7');
    bg.addColorStop(1, '#FDF1DC');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);

    g.fillStyle = t.color; g.fillRect(0, 0, W, 22);

    g.fillStyle = '#7C6A5A';
    g.font = '800 30px ' + fontBody;
    g.fillText('앱팩 스낵 · 5×5 공감 빙고', 80, 96);

    g.fillStyle = '#221A12';
    g.font = '800 58px ' + fontBody;
    g.fillText(t.label, 80, 180);

    /* 빙고 수 */
    g.fillStyle = t.color;
    g.font = '400 230px ' + fontBlack;
    g.fillText(String(n), 70, 396);

    g.fillStyle = '#221A12';
    g.font = '800 56px ' + fontBody;
    g.fillText('줄 빙고', 84, 472);

    g.fillStyle = '#7C6A5A';
    g.font = '700 34px ' + fontBody;
    g.fillText('25칸 중 ' + m + '칸 완성', 84, 534);

    /* 등급 */
    g.fillStyle = '#3F3129';
    g.font = '800 38px ' + fontBody;
    var grade = m ? gradeFor(n) : '문장을 읽고 해당하는 칸을 눌러 보세요';
    var lines = wrapLines(g, grade, W - 168, 2);
    lines.forEach(function (ln, i) { g.fillText(ln, 84, 604 + i * 48); });

    /* 미니 보드 */
    var size = 92, gap = 10, left = (W - (size * 5 + gap * 4)) / 2, top = 724;
    for (var r = 0; r < 5; r++) {
      for (var c = 0; c < 5; c++) {
        var idx = r * 5 + c;
        var x = left + c * (size + gap), y = top + r * (size + gap);
        if (isOn(idx)) {
          g.fillStyle = t.color;
          roundRect(g, x, y, size, size, 12); g.fill();
          g.fillStyle = '#FFFFFF';
          g.font = '400 46px ' + fontBody;
          g.textAlign = 'center';
          g.fillText('✓', x + size / 2, y + size / 2 + 16);
          g.textAlign = 'left';
        } else {
          g.fillStyle = '#FFFFFF';
          roundRect(g, x, y, size, size, 12); g.fill();
          g.strokeStyle = '#E4D6C3'; g.lineWidth = 3;
          roundRect(g, x, y, size, size, 12); g.stroke();
        }
      }
    }

    g.fillStyle = '#221A12';
    g.fillRect(0, H - 120, W, 120);
    g.fillStyle = '#FDF1DC';
    g.font = '800 30px ' + fontBody;
    g.fillText('empathy-bingo.pages.dev', 80, H - 62);
    g.textAlign = 'right';
    g.fillStyle = '#E8C892';
    g.font = '700 28px ' + fontBody;
    g.fillText('오늘 밤 공감 한 판', W - 80, H - 62);
    g.textAlign = 'left';

    return cv;
  }

  function canvasBlob(cv) {
    return new Promise(function (resolve) {
      if (cv.toBlob) cv.toBlob(function (b) { resolve(b); }, 'image/png');
      else {
        var url = cv.toDataURL('image/png');
        var bin = atob(url.split(',')[1]);
        var arr = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        resolve(new Blob([arr], { type: 'image/png' }));
      }
    });
  }

  function downloadBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
  }

  /* 파일 공유 시트는 손가락으로 쓰는 기기에서만 쓴다.
     PC 브라우저는 canShare가 true여도 공유 창이 뜨지 않고 멈추는 경우가 있어 다운로드로 보낸다. */
  function canShareFiles(file) {
    if (!navigator.canShare || !navigator.share) return false;
    try {
      if (!navigator.canShare({ files: [file] })) return false;
    } catch (e) { return false; }
    return !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  }

  function shareCard() {
    var fonts = [];
    var sample = '가나다라마바사아자차카타파하 술버릇 연애 흑역사 직장인 생존 빙고 0123456789';
    try {
      fonts.push(document.fonts.load('400 100px "Black Han Sans"', sample));
      fonts.push(document.fonts.load('800 40px "Gothic A1"', sample));
      fonts.push(document.fonts.load('400 40px "Gothic A1"', sample));
    } catch (e) {}
    Promise.all(fonts).catch(function () {}).then(function () {
      return canvasBlob(makeCard());
    }).then(function (blob) {
      if (!blob) { toast('카드 이미지를 만들지 못했어요'); return; }
      var t = theme();
      var file = new File([blob], 'bingo-' + t.key.toLowerCase() + '.png', { type: 'image/png' });
      var text = summary();
      if (canShareFiles(file)) {
        return navigator.share({ files: [file], title: '5×5 공감 빙고', text: text }).then(function () {
          toast('공유 창을 열었어요');
        }).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          downloadBlob(blob, file.name);
          return copyText(text).then(function (ok) {
            toast(ok ? '이미지를 저장하고 결과 문구를 복사했어요' : '이미지를 다운로드 폴더에 저장했어요');
          });
        });
      }
      downloadBlob(blob, file.name);
      return copyText(text).then(function (ok) {
        toast(ok ? '이미지를 저장하고 결과 문구를 복사했어요' : '이미지를 다운로드 폴더에 저장했어요');
      });
    }).catch(function () { toast('카드 만들기에 실패했어요'); });
  }

  /* ── 이벤트 ───────────────────────────── */
  $('shareCard').addEventListener('click', shareCard);
  $('copyResult').addEventListener('click', function () {
    copyText(summary()).then(function (ok) { toast(ok ? '결과 문구를 복사했어요' : '복사에 실패했어요'); });
  });

  var resetArm = 0;
  $('resetBoard').addEventListener('click', function () {
    var btn = this;
    var now = Date.now();
    if (now - resetArm > 3500) {
      resetArm = now;
      btn.textContent = '한 번 더 누르면 지워요';
      setTimeout(function () { if (Date.now() - resetArm >= 3400) btn.textContent = '이 테마 초기화'; }, 3600);
      return;
    }
    resetArm = 0;
    btn.textContent = '이 테마 초기화';
    state.checked[state.theme] = {};
    lastBingo = 0;
    save(); render();
    toast('이 테마의 칸을 모두 지웠어요');
  });

  /* ── 시작 ─────────────────────────────── */
  load();
  buildTabs();
  buildGrid();
  lastBingo = bingos().length;
  render();
})();
