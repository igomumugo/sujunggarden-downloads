'use strict';
// 프로 구매신청서. 적은 것을 확인해 접수처(form의 data-to, 구글 앱스 스크립트)로 보냄. 이벤트가 열려 있으면 같은 신청서가 이벤트 신청서로 바뀜
(() => {
  const $ = (id) => document.getElementById(id), form = $('form'); if (!form) return;
  const en = document.documentElement.lang === 'en', by = (ko, e) => (en ? e : ko), TO = form.dataset.to, APP = '수중 정원';
  const send = $('send'), status = $('status'), box = form.closest('.order'), won = (v) => (en ? `KRW ${v.toLocaleString('en-US')}` : `${v.toLocaleString('ko-KR')}원`);
  const picks = [...form.querySelectorAll('[name=device]')], field = { email: [form.email], email2: [form.email2], name: [form.elements.name], device: picks, agree: [form.agree] };
  form.hidden = false;

  // ---- 칸마다 확인하는 것. 이메일은 인증키를 만드는 규칙과 같게 영문, 숫자, 기호만 받음
  const RULES = {
    email: () => { const v = form.email.value.trim(); return !v ? by('이메일을 적어 주세요.', 'Please enter your email.') : !/^[\x21-\x7e]+$/.test(v) ? by('이메일은 영문, 숫자, 기호로만 적어 주세요.', 'Use only English letters, numbers and symbols in the email.') : !/^[^@]+@[^@]+\.[^@.]{2,}$/.test(v) ? by('이메일 주소가 맞는지 봐 주세요. name@example.com처럼 적습니다.', 'Please check the email address. It should look like name@example.com.') : ''; },
    email2: () => (form.email2.value.trim().toLowerCase() === form.email.value.trim().toLowerCase() ? '' : by('앞에 적은 이메일과 다릅니다.', 'This is different from the first email.')),
    name: () => (form.elements.name.value.trim() ? '' : party && !party.price ? by('이름을 적어 주세요.', 'Please enter your name.') : by('입금자 이름을 적어 주세요.', 'Please enter the payer name.')),
    device: () => (picks.some((d) => d.checked) ? '' : by('쓸 컴퓨터를 하나 이상 골라 주세요.', 'Please choose at least one computer.')),
    agree: () => (form.agree.checked ? '' : by('동의해 주셔야 신청을 받을 수 있습니다.', 'We need your agreement to take the order.')),
  };
  const tell = (k, text) => { $(k + '-error').textContent = text; for (const el of field[k]) { if (text) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid'); } return text; };
  const test = (k) => tell(k, RULES[k]());
  // 다 적고 나간 칸은 바로 알려 주고, 틀렸던 칸은 고치는 대로 지움
  for (const k of Object.keys(RULES)) for (const el of field[k]) {
    el.addEventListener('blur', () => { if (el.type !== 'checkbox' && el.value.trim()) test(k); });
    el.addEventListener(el.type === 'checkbox' ? 'change' : 'input', () => { if ($(k + '-error').textContent) test(k); });
  }
  form.email.addEventListener('input', () => { if (form.email2.value.trim()) test('email2'); });

  // ---- 이벤트. 열려 있는 동안만 값과 글이 바뀌고, 끝나면 처음으로 돌아옴
  let party = null, timer = 0, clock = null;
  const parts = [...box.querySelectorAll('[data-free], [data-sale]')], usual = new Map(parts.map((el) => [el, el.textContent])), first = { won: $('won').textContent, until: $('until').textContent };
  const until = (ms) => { // 이벤트의 시각은 한국 시각. 다른 나라에서 보면 그렇다고 적음
    const far = new Date(ms).getTimezoneOffset() !== -540, v = {}; for (const q of new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(ms)) v[q.type] = +q.value;
    return en ? `until ${new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(ms)}${far ? ' (Korea time)' : ''}` : `${far ? '한국 시각으로 ' : ''}${v.month}월 ${v.day}일 ${v.hour}시${v.minute ? ` ${v.minute}분` : ''}까지`;
  };
  const dress = () => {
    const kind = !party ? '' : party.price ? 'sale' : 'free';
    for (const el of parts) { const t = kind ? el.dataset[kind] : undefined; el.hidden = t === ''; el.textContent = t || usual.get(el); } // 빈 글은 그 이벤트에 필요 없는 줄
    $('party').hidden = !party; $('party').textContent = party ? by(party.name, party.en) : '';
    $('was').hidden = !party; $('won').textContent = !party ? first.won : party.price ? won(party.price) : by('무료', 'Free');
    const rule = party?.price ? by('한 이메일에 한 번 신청할 수 있습니다.', 'One request per email address.') :
      by('이 앱의 일반 무료·홍보 이벤트를 합쳐 이메일당 한 번, 컴퓨터당 한 번만 신청할 수 있습니다.', 'One application per computer and per email across all free events and promotions for this app.');
    $('until').textContent = !party ? first.until : by(`${until(party.end)} 신청을 받습니다. ${rule}`, `Open ${until(party.end)}. ${rule}`);
    const note = $('event-note'); if (note) { note.hidden = !party; note.firstElementChild.textContent = party ? by(`${party.name}: 프로 ${party.price ? won(party.price) : '무료'}, ${until(party.end)}`, `${party.en}: Pro ${party.price ? won(party.price) : 'free'} ${until(party.end)}`) : ''; }
  };
  const over = (why) => { clearTimeout(timer); if (!form.hidden) form.agree.checked = false; party = null; dress(); status.textContent = why; };
  const ENDED = by('이벤트가 끝나 원래 가격의 신청서로 바뀌었습니다.', 'The event has ended, so this is the regular order form again.');
  // 컴퓨터가 잠든 동안 performance.now가 멈추는 브라우저가 있어, 컴퓨터의 시계로 잰 것과 견주어 더 많이 지난 쪽을 씀
  const watch = () => { clearTimeout(timer); if (!party || !clock) return; const left = party.end - clock.now - Math.max(performance.now() - clock.born, Date.now() - clock.wall); if (left <= 0) over(form.hidden ? '' : ENDED); else timer = setTimeout(watch, Math.min(left, 3600000)); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) watch(); });
  let regular = null, loadingPrice = false, busy = false;
  send.disabled = true;
  const priceError = by('판매 가격을 확인하지 못했습니다. 잠시 뒤 새로고침해 주세요.', 'Unable to load the price. Please refresh the page in a moment.');
  const ask = async () => {
    if (loadingPrice) return;
    loadingPrice = true;
    const stop = new AbortController(), timeout = setTimeout(() => stop.abort(), 20000);
    try {
      const j = await (await fetch(TO + '?app=' + encodeURIComponent(APP), { cache: 'no-store', signal: stop.signal })).json();
      if (!j.ok || !Number.isInteger(j.price) || j.price < 1 || j.price > 999999999) throw Error();
      if (busy && regular) return;
      const was = regular;
      regular = j.price;
      first.won = won(regular);
      $('was').textContent = first.won;
      document.querySelectorAll('[data-regular]').forEach(el => { el.textContent = first.won; });
      if (status.textContent === priceError) status.textContent = '';
      if (was && was !== regular) status.textContent = by('판매 가격이 변경되었습니다. 새 금액을 확인한 뒤 다시 신청해 주세요.', 'The price changed. Check the new amount and submit again.');
      form.hidden = !j.ready || !$('done').hidden;
      $('shut').hidden = !!j.ready;
      choices.load(j);
    } catch (_) {
      if (!regular) {
        status.textContent = priceError;
        document.querySelectorAll('[data-won], [data-regular], #won').forEach(el => { el.textContent = by('확인 필요', 'Unavailable'); });
      }
    } finally { clearTimeout(timeout); loadingPrice = false; send.disabled = busy || !regular; }
  };

  // ---- 보내기
  const WHY = {
    'event-code': by('앱을 최신 버전으로 업데이트하고 이 페이지를 새로 연 다음 기기 확인 코드를 다시 복사해 주세요.', 'Update the app, reload this page and copy your device code again.'),
      'free-computer': by('이 컴퓨터로 이미 이 앱의 무료 이벤트에 신청하셨습니다. 이메일을 바꿔도 다시 신청할 수 없습니다.', 'This computer has already been used for a free event for this app. Changing the email address does not allow another entry.'),
      'free-email': by('이 이메일로 이 앱의 무료 이벤트에 이미 신청하셨습니다. 다른 무료 이벤트에는 중복으로 신청할 수 없습니다.', 'This email address has already been used for a free event for this app. Only one free application is allowed.'),
    'free-link': by('이 앱의 무료 이벤트에 이미 사용된 게시물 링크입니다. 다른 게시물의 링크를 입력해 주세요.', 'This post has already been used for a free event for this app. Please enter a link to a different post.'),
    proof: by('홍보 게시물 주소를 확인해 주세요.', 'Please check the link to your post.'),
    closed: by('아직 구매 신청을 받지 않습니다.', 'Orders are not open yet.'),
    over: ENDED, full: by('모집 인원이 모두 차서 신청이 마감되었습니다. 다른 신청을 하려면 행사와 금액을 다시 확인해 주세요.', 'All places have been filled. Check the offer and price before submitting another request.'),
    changed: by('이벤트 내용이 바뀌어 새로 불러왔습니다. 다시 확인하고 보내 주세요.', 'The event has changed and we loaded the new details. Please check them and send again.'),
    busy: by('지금 신청이 몰려 있습니다. 10분쯤 뒤에 다시 눌러 주세요.', 'Many orders are coming in right now. Please try again in about ten minutes.'),
    server: by('신청을 저장하지 못했습니다. 잠시 뒤에 다시 눌러 주세요.', 'We could not save your order. Please try again in a moment.'),
  };
  const done = (j, email) => {
    if (party) choices.received(j.seats);
    form.hidden = true; $('done').hidden = false; $('done-no').textContent = j.no || ''; $('done-no').hidden = !j.no;
    $('done-text').textContent = j.again ? by('이 이메일로 이미 신청하셨습니다. 먼저 받은 신청으로 처리해 드립니다.', 'You have already applied with this email. We will handle your first request.')
      : party && !party.price ? by(`신청을 확인한 뒤 ${email} 주소로 인증키를 보내 드립니다. 직접 확인하고 있어 시간이 조금 걸릴 수 있습니다.`, `We will check your request and send the key to ${email}. We do this by hand, so it may take a little while.`)
        : j.sent ? by(`금액과 계좌번호, 예금주 이름을 ${email} 주소로 보냈습니다. 입금이 확인되면 같은 주소로 인증키를 보내 드립니다.`, `We sent the amount, account number and account holder to ${email}. Once we confirm your payment, your key comes to the same address.`)
          : by(`입금 안내를 ${email} 주소로 보내 드립니다. 입금이 확인되면 같은 주소로 인증키를 보내 드립니다.`, `The payment details go to ${email}. Once we confirm your payment, your key comes to the same address.`);
    $('done').focus({ preventScroll: true }); $('done').scrollIntoView({ block: 'center' });
  };
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); if (send.disabled || form.hidden || !regular) return;
    status.textContent = ''; const bad = Object.keys(RULES).filter(test); if (bad.length) { field[bad[0]][0].focus(); return; }
    const email = form.email.value.trim(), body = { app: APP, email, name: form.elements.name.value.trim(), device: picks.filter((d) => d.checked).map((d) => ({ mac: '맥', win: '윈도우' })[d.value]), memo: form.memo.value.trim(), agree: true, website: form.website.value, lang: en ? 'en' : 'ko' };
    if (party) { if (!choices.attach(body, party)) return; body.event = true; body.price = party.price; } else body.price = regular;
    const label = send.textContent, stop = new AbortController(), limit = setTimeout(() => stop.abort(), 30000);
    choices.lock(true); busy = true; send.disabled = true; send.textContent = by('보내는 중', 'Sending');
    try {
      // 구글 앱스 스크립트는 사전 확인 요청(OPTIONS)에 답하지 않으므로 글자로 보냄
      const j = await (await fetch(TO, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), signal: stop.signal })).json();
      send.textContent = label;
      if (j.ok) done(j, email);
      else if (RULES[j.error]) { tell(j.error, RULES[j.error]() || by('이 칸을 다시 봐 주세요.', 'Please check this field again.')); field[j.error][0].focus(); }
      else if (j.error === 'over' || j.error === 'full') { over(WHY[j.error]); form.agree.checked = false; setTimeout(ask, 0); }
      else if (j.error === 'changed') {
        regular = null; await ask();
        if (regular) status.textContent = by('판매 가격이 변경되었습니다. 새 금액을 확인한 뒤 다시 신청해 주세요.', 'The price changed. Check the new amount and submit again.');
      } else status.textContent = WHY[j.error] || WHY.server;
    } catch (err) {
      send.textContent = label;
      status.textContent = by('신청이 갔는지 확인하지 못했습니다. 인터넷 연결을 보고 다시 눌러 주세요. 적은 내용은 그대로 있고, 두 번 눌러도 한 번만 접수됩니다.', 'We could not confirm that your order arrived. Please check your connection and try again. Your answers are still here, and pressing twice places only one order.');
    } finally { clearTimeout(limit); busy = false; choices.lock(form.hidden); send.disabled = !regular; }
  });
  // 고객이 선택한 행사만 접수한다. 행사가 바뀌면 동의를 다시 받고 게시물 주소는 홍보 신청에만 첨부한다.
  const offerPicker = (heading, closing, form, status, apply, refresh) => {
    const make = (tag, text = '') => { const el = document.createElement(tag); el.textContent = text; return el; };
    const box = make('div'), guide = make('div'), proof = make('div'), input = make('input'), error = make('p');
    const prompt = by('참여할 이벤트를 선택하세요', 'Choose an event');
    box.id = 'event-choices'; box.hidden = true; box.setAttribute('role', 'radiogroup'); box.setAttribute('aria-label', prompt);
    heading.before(box);
    guide.id = 'event-description'; guide.hidden = true; guide.setAttribute('aria-live','polite');
    guide.style.cssText = 'margin:1rem 0 1.4rem;padding: .3rem 0 .3rem 1rem;border-left:3px solid currentColor;white-space:pre-wrap;overflow-wrap:anywhere;font-size:1rem;line-height:1.7;text-align:left';
    closing.after(guide);
    const seats = make('div'), amount = make('div'), meter = make('progress');
    seats.id = 'event-seats'; seats.hidden = true;
    seats.style.cssText = 'margin:.8rem 0 1.2rem;font-size:.95rem;font-weight:600;line-height:1.6;font-variant-numeric:tabular-nums;word-break:keep-all';
    amount.setAttribute('aria-live','polite');
    meter.style.cssText = 'display:block;width:100%;height:.65rem;margin-top:.35rem;accent-color:currentColor';
    meter.setAttribute('aria-hidden','true');
    seats.append(amount,meter); closing.after(seats);
    const full = make('div');
    full.id = 'full-promotions'; full.hidden = true; full.setAttribute('role','status');
    full.style.cssText = 'margin:0 0 1.25rem;text-align:left;line-height:1.6;font-size:1rem;word-break:keep-all;overflow-wrap:anywhere';
    const showFull = (items, anchor) => {
      const messages = items.map(o => {
        const limit = o.limit.toLocaleString('en-US');
        const title = by(o.name, o.en || o.name);
        return by(`‘${title}’ · 정원 마감\n모집 인원 ${limit}명이 모두 차서 신청을 마감했습니다. 참여해 주셔서 감사합니다.`,
          `${title} · Applications closed\nAll ${limit} places have been filled. Thank you for your interest.`);
      });
      if (full.nextSibling !== anchor) anchor.before(full);
      if (full.textContent === messages.join('')) return;
      full.hidden = !messages.length;
      full.replaceChildren(...messages.map(text => {
        const notice = make('div'), [title, message] = text.split('\n');
        notice.style.cssText = 'margin:.6rem 0;padding:.9rem 1rem;border-left:4px solid #aa6319;border-radius:7px;background:#fff3db;color:#663907';
        notice.append(make('strong', title), make('br'), message);
        return notice;
      }));
    };
    const autoClose = make('div'), autoText = by('※ 모집 인원이 모두 차면 자동으로 마감됩니다.', '※ Applications close automatically when all places are filled.');
    autoClose.style.cssText = 'font-size:.94rem;margin-top:.35rem;font-weight:600';
    autoClose.hidden = true;
    seats.append(autoClose);
    const placesFor = ({ count, left, limit }) => {
      if (left == null) return by('인원 무제한', 'No participant limit');
      if (!Number.isInteger(count) || !Number.isInteger(limit)) return by(left + '명 남음', left + ' left');
      const n = value => value.toLocaleString('en-US');
      return by(`참여 ${n(count)}명 · 남은 자리 ${n(left)}명 · 정원 ${n(limit)}명`,
        `${n(count)} joined · ${n(left)} left · ${n(limit)} total`);
    };
    const showSeats = offer => {
      seats.hidden = offer?.left == null;
      autoClose.hidden = !(offer?.proof && offer.limit > 0 && offer.left > 0);
      autoClose.textContent = autoClose.hidden ? '' : autoText;
      amount.textContent = seats.hidden ? '' : placesFor(offer);
      meter.hidden = !offer?.limit;
      meter.style.display = meter.hidden ? 'none' : 'block';
      if (!meter.hidden) { meter.max = offer.limit; meter.value = offer.count; }
    };
    const label = make('label', by('홍보 게시물 링크 (필수)', 'Link to your public post (required)'));
    input.type = 'url'; input.id = 'proof-url'; input.name = 'proofUrl'; input.maxLength = 2048; input.placeholder = 'https://…';
    input.autocomplete = 'off'; label.htmlFor = input.id;
    const hint = make('p', by('앱을 소개한 공개 게시물 주소를 입력해 주세요. 이 앱의 무료 이벤트에 사용한 게시물은 다시 제출할 수 없습니다. 내용을 확인한 뒤 무료 인증키를 보내 드립니다.', 'Paste the public URL of your post about the app. Each post can be used only once across all free events for this app. We’ll email your free key after reviewing it.'));
    hint.className = 'hint'; hint.id = 'proof-hint'; error.className = 'error'; error.id = 'proof-error'; error.setAttribute('role','alert');
    const reviewKo = '글의 길이보다는 직접 사용해 보신 경험과 진솔한 소개를 중요하게 생각합니다. 단순한 링크 공유나 형식적인 게시물은 무료 인증키 발급 대상에서 제외될 수 있으니 양해 부탁드립니다.';
    const reviewEn = 'What matters most is your own experience with the app and an honest account of it, regardless of how much you write. Please note that simply sharing a link or posting a generic description may not qualify you for a free key.';
    const review = make('strong', '※ ' + by(reviewKo, reviewEn));
    review.id = 'proof-review';
    review.style.cssText = 'display:block;margin:.8rem 0 0;padding:.8rem 1rem;border-left:4px solid #b66a19;border-radius:6px;background:#fff3db;color:#683809;font-size:.95rem;font-weight:700;line-height:1.7;word-break:keep-all;overflow-wrap:anywhere;text-align:left';
    input.setAttribute('aria-describedby','proof-hint proof-review proof-error');
    proof.className = 'field wide'; proof.hidden = input.disabled = true;
    proof.append(label, input, hint, error, review); form.memo.closest('.field').before(proof);
    const clear = () => { error.textContent = ''; input.removeAttribute('aria-invalid'); };
    input.addEventListener('input', clear);
    const codeBox = make('div'), code = make('input'), codeError = make('p');
    codeBox.className = 'field wide'; codeBox.hidden = code.disabled = true;
    const codeLabel = make('label', by('기기 확인 코드 (필수)', 'Device code (required)'));
    code.id = codeLabel.htmlFor = 'event-code'; code.name = 'eventCode'; code.type = 'text';
    code.placeholder = by('앱에서 복사한 코드를 붙여 넣어 주세요', 'Paste the code from the app');
    code.autocomplete = 'off'; code.spellcheck = false; code.maxLength = 80;
    code.style.cssText = 'width:100%;min-width:0;box-sizing:border-box;font-size:1rem';
    const help = make('p', by(
      '신청할 컴퓨터에서 수중 정원 1.2 이상을 열고 설정 → ‘무료 이벤트 코드 복사’를 누르세요. 일반 무료·홍보 이벤트를 합쳐 앱별로 컴퓨터 한 대당 한 번만 신청할 수 있습니다. 원본 기기 번호는 전송하지 않습니다.',
      'On the computer you will use, open Sujung Garden 1.2 or later. In Settings, click “무료 이벤트 코드 복사” (Copy free event code). You can enter only once per computer across all free events for this app. The original hardware ID stays on your computer.'));
    help.id = 'event-code-hint'; help.className = 'hint'; help.style.overflowWrap = 'anywhere';
    codeError.className = 'error'; codeError.id = 'event-code-error'; codeError.setAttribute('role','alert');
    code.setAttribute('aria-describedby','event-code-hint event-code-error');
    codeBox.append(codeLabel,code,help,codeError); proof.before(codeBox);
    const clearCode = () => { codeError.textContent = ''; code.removeAttribute('aria-invalid'); };
    code.addEventListener('input',clearCode);
    const privacy = form.querySelector('dd[data-free]'), original = privacy?.dataset.free;
    let prior;
    let selected, alarm;
    const load = (j) => {
      if (form.hidden && j.ready) return;
      clearTimeout(alarm);
      const choices = j.ready ? (j.events || (j.event ? [j.event] : [])) : [];
      const closed = j.ready ? (j.fullPromotions || []) : [];
      showFull(closed, box);
      const wall = Date.now(), now = () => j.now + Math.max(0, Date.now() - wall);
      const pick = (next, manual) => {
        if (busy && regular) return;
        const changed = selected !== undefined && selected !== (next?.id ?? null);
        const justFilled = changed && prior?.proof && closed.some(o => o.name === prior.name && o.end === prior.end);
        prior = next;
        selected = next?.id ?? null;
        if (changed) { form.agree.checked = false; clear(); input.value = ''; }
        apply(next, now());
        showSeats(next);
        const needed = !!next?.proof;
        const detail = next ? by(next.detail, next.detailEn || next.detail) || '' : '';
        // 기본 설명에 있는 동일한 안내는 링크 아래에서 한 번만 보여 준다.
        guide.textContent = needed ? detail.split('\n').filter(line => {
          const text = line.trim().replace(/^※\s*/, '');
          return text !== reviewKo && text !== reviewEn;
        }).join('\n').trim() : detail;
        guide.hidden = !guide.textContent;
        proof.hidden = input.disabled = !needed; input.required = needed;
        const free = next?.price === 0;
        codeBox.hidden = code.disabled = !free; code.required = free;
        if (!free || changed) clearCode();
        if (!free) code.value = '';
        if (privacy && next && !next.price) privacy.textContent = original + (needed ? by(', 홍보 게시물 링크', ', link to your public post') : '');
        if (manual) status.textContent = '';
        else if (justFilled) status.textContent = by('선택한 무료 홍보 이벤트는 정원이 차서 마감되었습니다. 다른 신청을 하려면 행사와 금액을 다시 확인해 주세요.', 'The promotion you chose is full. Check the new offer and price before submitting another request.');
        else if (changed) status.textContent = by('신청 조건이 바뀌었습니다. 행사와 금액을 확인하고 다시 동의해 주세요.', 'The offer changed. Check the event and price and confirm your consent again.');
        for (const radio of box.querySelectorAll('input')) {
          const chosen = choices[Number(radio.value)] === next;
          radio.checked = chosen;
          radio.parentElement.style.background = chosen ? 'color-mix(in srgb, currentColor 8%, transparent)' : 'transparent';
          radio.parentElement.style.borderColor = chosen ? 'currentColor' : 'color-mix(in srgb, currentColor 28%, transparent)';
        }
      };
      box.hidden = choices.length < 2;
      box.replaceChildren();
      if (!box.hidden) {
        box.style.marginBottom = '1.5rem';
        box.append(make('strong', prompt));
        choices.forEach((offer, i) => {
          const card = make('label'), radio = make('input'), lines = make('span');
          radio.type = 'radio'; radio.name = 'chosen-event'; radio.value = String(i);
          radio.style.cssText = 'width:1.1rem;height:1.1rem;flex:none;margin:0;accent-color:var(--ink)';
          card.style.cssText = 'display:flex;cursor:pointer;align-items:center;gap:.8rem;border:1px solid;border-radius:12px;margin-top:.55rem;padding:.85rem;text-align:left;line-height:1.5;overflow-wrap:anywhere';
          const cost = offer.proof ? by('무료 · 홍보 인증','Free · post required') : !offer.price ? by('무료','Free') : by(offer.price.toLocaleString('ko-KR') + '원','KRW ' + offer.price.toLocaleString('en-US'));
          const places = placesFor(offer);
          const info = make('small', until(offer.end) + ' · ' + places);
          info.style.cssText = 'display:block;font-size:.88rem;line-height:1.5;margin-top:.25rem';
          lines.append(make('strong', by(offer.name,offer.en) + ' · ' + cost), info);
          card.append(radio, lines); box.append(card);
          radio.addEventListener('change', () => { if (!busy && radio.checked) pick(offer, true); });
        });
      }
      pick(choices.find(o => o.id === selected) || choices[0] || null, false);
      // 마감 안내도 원래 종료 시각이 지나면 거둔다.
      if (choices.length || closed.length) {
        const expire = () => {
          if (form.hidden) return;
          if (busy) { alarm = setTimeout(expire, 1000); return; }
          const at = now(), remaining = choices.filter(o => o.end > at), notices = closed.filter(o => o.end > at);
          if (remaining.length < choices.length || notices.length < closed.length) {
            load({ ...j, now: at, events: remaining, fullPromotions: notices });
            refresh();
          }
        };
        const delay = Math.min(...choices.concat(closed).map(o => o.end)) - now();
        if (delay < 2147483000) alarm = setTimeout(expire, Math.max(50, delay + 20));
      }
    };
    const attach = (body, event) => {
      body.eventId = event.id;
      if (event.price === 0) {
        const value = code.value.replace(/[-\s]/g,'').toUpperCase();
        if (!/^G1[0-9A-F]{32}$/.test(value)) {
          codeError.textContent = by('이 앱의 설정에서 ‘무료 이벤트 코드 복사’를 누른 뒤 붙여 넣어 주세요.', 'Paste the free event code from this app’s settings.');
          code.setAttribute('aria-invalid','true'); code.focus(); return false;
        }
        body.eventCode = value;
      }
      if (!event.proof) return true;
      const url = input.value.trim();
      if (!/^https?:\/\/(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}(?:[/?#].*)?$/i.test(url) ||
          /[\s\\<>"\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/.test(url) || url.length > 2048) {
        error.textContent = by('http:// 또는 https://로 시작하는 공개 게시물 주소를 확인해 주세요.', 'Please enter a public post URL starting with http:// or https://.');
        input.setAttribute('aria-invalid','true'); input.focus(); return false;
      }
      body.proofUrl = url; return true;
    };
    const received = seats => {
      code.value = ''; clearCode();
      box.hidden = true;
      if (seats) showSeats(seats);
      if (prior?.proof && seats?.left === 0) {
        clearTimeout(alarm);
        guide.hidden = closing.hidden = true;
        amount.textContent = by('신청이 접수되었습니다. 이번 신청으로 정원이 모두 찼습니다.', 'Your application was received and filled the last place.') + ' ' + placesFor(seats);
        clearTimeout(timer); clock = null;
        document.querySelectorAll('a.note[data-party], [data-count], #event-note').forEach(el => { el.hidden = true; });
      }
    };
    return { load, attach, received, lock: on => box.querySelectorAll('input').forEach(el => { el.disabled = on; }) };
  };


  const choices = offerPicker($('party'), $('until'), form, status, (event, now) => {
    party = event; clock = { now, born: performance.now(), wall: Date.now() }; dress(); watch();
  }, ask);
  ask();
  // 탭에 돌아오거나 페이지를 띄워 둔 동안 정가를 갱신한다. 전송 중에는 금액을 바꾸지 않는다.
  const recheck = () => { if (!document.hidden && !busy && !loadingPrice && $('done').hidden) ask(); };
  document.addEventListener('visibilitychange', recheck);
  window.addEventListener('pageshow', e => { if (e.persisted) recheck(); });
  setInterval(recheck, 120000);
})();
