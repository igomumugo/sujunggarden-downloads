'use strict';
// 인증키 메일의 단추가 여는 쪽. 메일 앱은 메일 안에서 복사를 해 주지 않아 여기서 함
// 인증키는 주소의 # 뒤에 붙어 옴. 이 부분은 브라우저가 서버로 보내지 않고, 읽은 뒤에는 주소에서도 지움
(() => {
  const $ = (id) => document.getElementById(id), en = document.documentElement.lang === 'en', key = $('key'), told = $('told');
  const show = () => {
    const text = location.hash.slice(1).toUpperCase(); if (!/^GARDEN(-[0-9A-HJKMNP-TV-Z]{1,6}){10,40}$/.test(text)) return; // 이 앱의 인증키 모양이 아니면 아무것도 보이지 않음
    history.replaceState(null, '', location.pathname);
    key.replaceChildren(...text.split('-').flatMap((t, i) => (i ? ['-', document.createElement('wbr'), t] : [t]))); key.dataset.key = text; // 줄은 묶음 사이에서만 바뀜
    told.textContent = ''; $('have').hidden = false; $('none').hidden = true;
  };
  const pick = () => { const r = document.createRange(), s = getSelection(); r.selectNodeContents(key); s.removeAllRanges(); s.addRange(r); };
  $('copy').addEventListener('click', async () => {
    let ok = false;
    try { await navigator.clipboard.writeText(key.dataset.key); ok = true; } catch (e) { pick(); try { ok = document.execCommand('copy'); } catch (e2) { ok = false; } } // 메일 앱의 창은 앞의 방법을 막기도 함
    if (!ok) pick();
    told.textContent = ''; // 다시 눌러도 화면 읽기가 또 읽게 함
    setTimeout(() => { told.textContent = ok ? (en ? 'Copied. In the app, click 프로 인증키 (Pro key) and paste it into the second field.' : '복사했습니다. 앱 위쪽의 ‘프로 인증키’를 누르고 인증키 칸에 붙여 넣으세요.') : (en ? 'Your browser did not allow copying, so the key is selected for you. Press and hold, or right-click, to copy it.' : '저절로 복사되지 않아 인증키를 골라 두었습니다. 길게 누르거나 마우스 오른쪽 단추를 눌러 복사하세요.'); }, 60);
  });
  addEventListener('hashchange', show); show(); // 열려 있는 쪽에서 다른 메일의 단추를 눌렀을 때도
})();
