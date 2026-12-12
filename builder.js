/* Build Your Stay: concept room builder.
 * CONCEPT ONLY. Nothing is booked, sent, stored or charged.
 * Every add-on is PROPOSED: the hotel has not agreed to offer any of them.
 * No prices are shown. To add a price later, add  price: 'Proposed $X'  to an item.
 * To add, remove or reword an add-on, edit ADDONS below. No other change needed.
 */
(function () {
  'use strict';

  var ROOMS = [
    { key: 'king', name: 'The King Room', line: 'King bed plus a separate sitting area with a sofa bed.' },
    { key: 'double', name: 'The Double Full Room', line: 'Two full beds and a sofa bed.' }
  ];

  var ADDONS = [
    { group: 'Timing', items: [
      { key: 'early', name: 'Early check-in', desc: 'Request to arrive before standard check-in. Depends on what is free that day.' },
      { key: 'late', name: 'Late checkout', desc: 'Request a later departure. Depends on what is free that day.' }
    ] },
    { group: 'Welcome', items: [
      { key: 'basket', name: 'Welcome basket', desc: 'Packaged snacks and drinks waiting in the room. No alcohol.' },
      { key: 'coffee', name: 'Local coffee kit', desc: 'Coffee from a local roaster for the in-room coffee maker.' },
      { key: 'celebrate', name: 'Celebration setup', desc: 'Banner, balloons and a card in the room.',
        choice: { label: 'Occasion', options: ['Birthday', 'Anniversary', 'Other'] } }
    ] },
    { group: 'Comfort', items: [
      { key: 'pillow', name: 'Pillow choice', desc: 'Pick the pillows you sleep best on.',
        choice: { label: 'Pillows', options: ['Firm', 'Soft', 'Extra pillows'] } },
      { key: 'blanket', name: 'Extra blanket', desc: 'An extra blanket in the room on arrival.' },
      { key: 'noise', name: 'White-noise machine', desc: 'For light sleepers.' }
    ] },
    { group: 'Kits', items: [
      { key: 'work', name: 'Work-trip kit', desc: 'Desk lamp, charging cables, power strip and a notepad.' },
      { key: 'family', name: 'Family kit', desc: 'Crib that meets federal hotel crib safety rules, kids’ games and coloring, and a night light.' },
      { key: 'pet', name: 'Pet kit', desc: 'Bowls, a mat and waste bags.', caveat: 'Only if the hotel allows pets. Pet policy: UNCONFIRMED.' }
    ] },
    { group: 'Accessibility', items: [
      { key: 'access', name: 'Accessibility setup', desc: 'Set up before you arrive. Pick what you need.',
        multi: ['Shower chair', 'Raised toilet seat', 'Reacher / grabber', 'Items moved to lower shelves', 'Room near the entrance or elevator'] }
    ] },
    { group: 'Explore', items: [
      { key: 'guide', name: 'Local guide', desc: 'Kings Island and the area, printed in the room or sent as a link. Guide only; no tickets.' }
    ] }
  ];

  var root = document.getElementById('builder');
  if (!root) return;

  var state = { room: 'king', version: 'Standard', picks: {}, choice: {}, multi: {}, note: '' };

  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'class') n.className = attrs[k];
      else n.setAttribute(k, attrs[k]);
    });
    if (text) n.textContent = text;
    return n;
  }

  /* ---------- Step 1: room ---------- */
  var roomSet = document.getElementById('bRooms');
  ROOMS.forEach(function (r, i) {
    var id = 'bRoom-' + r.key;
    var lab = el('label', { class: 'b-card b-room', for: id });
    var input = el('input', { type: 'radio', name: 'bRoom', id: id, value: r.key });
    if (i === 0) input.checked = true;
    lab.appendChild(input);
    var body = el('span', { class: 'b-card__body' });
    body.appendChild(el('span', { class: 'b-card__name' }, r.name));
    body.appendChild(el('span', { class: 'b-card__desc' }, r.line));
    lab.appendChild(body);
    roomSet.appendChild(lab);
  });

  /* ---------- Step 2: add-ons ---------- */
  var addWrap = document.getElementById('bAddons');
  ADDONS.forEach(function (g) {
    var fs = el('fieldset', { class: 'b-group' });
    fs.appendChild(el('legend', { class: 'b-group__title' }, g.group));
    var grid = el('div', { class: 'b-grid' });
    g.items.forEach(function (a) {
      var id = 'bAdd-' + a.key;
      var card = el('div', { class: 'b-card b-addon' });
      var head = el('label', { class: 'b-addon__head', for: id });
      var cb = el('input', { type: 'checkbox', id: id, value: a.key, 'data-addon': a.key });
      head.appendChild(cb);
      var body = el('span', { class: 'b-card__body' });
      var nameRow = el('span', { class: 'b-card__name' }, a.name);
      body.appendChild(nameRow);
      body.appendChild(el('span', { class: 'b-tag' }, a.price || 'Proposed'));
      body.appendChild(el('span', { class: 'b-card__desc' }, a.desc));
      if (a.caveat) body.appendChild(el('span', { class: 'b-card__caveat' }, a.caveat));
      head.appendChild(body);
      card.appendChild(head);

      if (a.choice) {
        var sid = id + '-choice';
        var sub = el('div', { class: 'b-sub', hidden: '' });
        sub.appendChild(el('label', { for: sid }, a.choice.label));
        var sel = el('select', { id: sid, 'data-choice': a.key });
        a.choice.options.forEach(function (o) { sel.appendChild(el('option', { value: o }, o)); });
        sub.appendChild(sel);
        card.appendChild(sub);
        state.choice[a.key] = a.choice.options[0];
      }
      if (a.multi) {
        var msub = el('fieldset', { class: 'b-sub b-multi', hidden: '' });
        msub.appendChild(el('legend', { class: 'sr-only' }, a.name + ' items'));
        state.multi[a.key] = {};
        a.multi.forEach(function (m, mi) {
          var mid = id + '-m' + mi;
          var ml = el('label', { for: mid, class: 'b-check' });
          var mc = el('input', { type: 'checkbox', id: mid, value: m, 'data-multi': a.key });
          ml.appendChild(mc);
          ml.appendChild(document.createTextNode(m));
          msub.appendChild(ml);
        });
        card.appendChild(msub);
      }
      grid.appendChild(card);
    });
    fs.appendChild(grid);
    addWrap.appendChild(fs);
  });

  function findAddon(key) {
    for (var i = 0; i < ADDONS.length; i++)
      for (var j = 0; j < ADDONS[i].items.length; j++)
        if (ADDONS[i].items[j].key === key) return ADDONS[i].items[j];
    return null;
  }

  /* ---------- Summary ---------- */
  var sumRoom = document.getElementById('bSumRoom');
  var sumList = document.getElementById('bSumList');
  var sumCount = document.getElementById('bSumCount');
  var mobileCount = document.getElementById('bMobileCount');
  var live = document.getElementById('bLive');
  var liveTimer;

  function render(announce) {
    var r = ROOMS.filter(function (x) { return x.key === state.room; })[0];
    sumRoom.textContent = r.name + ' · ' + state.version;
    while (sumList.firstChild) sumList.removeChild(sumList.firstChild);
    var n = 0;
    Object.keys(state.picks).forEach(function (k) {
      if (!state.picks[k]) return;
      var a = findAddon(k);
      var text = a.name;
      if (a.choice) text += ': ' + state.choice[k];
      if (a.multi) {
        var chosen = Object.keys(state.multi[k]).filter(function (m) { return state.multi[k][m]; });
        text += chosen.length ? ': ' + chosen.join(', ') : ' (pick items)';
      }
      var li = el('li', null, text);
      if (a.caveat) li.appendChild(el('span', { class: 'b-sum__caveat' }, ' (if pets allowed)'));
      sumList.appendChild(li);
      n++;
    });
    if (!n) sumList.appendChild(el('li', { class: 'b-sum__empty' }, 'No personal touches yet.'));
    var label = n + (n === 1 ? ' touch' : ' touches');
    sumCount.textContent = label;
    if (mobileCount) mobileCount.textContent = r.name.replace('The ', '') + ' · ' + label;
    if (announce) {
      clearTimeout(liveTimer);
      liveTimer = setTimeout(function () { live.textContent = 'Your stay: ' + r.name + ', ' + label + '.'; }, 400);
    }
  }

  root.addEventListener('change', function (e) {
    var t = e.target;
    if (t.name === 'bRoom') {
      state.room = t.value;
      var main = document.getElementById('r');
      if (main && main.value !== t.value) main.value = t.value;
    } else if (t.name === 'bVersion') {
      state.version = t.value;
    } else if (t.hasAttribute('data-addon')) {
      var k = t.getAttribute('data-addon');
      state.picks[k] = t.checked;
      var sub = t.closest('.b-addon').querySelector('.b-sub');
      if (sub) sub.hidden = !t.checked;
      t.closest('.b-addon').classList.toggle('is-on', t.checked);
    } else if (t.hasAttribute('data-choice')) {
      state.choice[t.getAttribute('data-choice')] = t.value;
    } else if (t.hasAttribute('data-multi')) {
      state.multi[t.getAttribute('data-multi')][t.value] = t.checked;
    } else if (t.id === 'bNote') {
      return;
    }
    render(true);
  });

  // Keep the builder in step with the main booking bar's room select.
  var mainRoom = document.getElementById('r');
  if (mainRoom) mainRoom.addEventListener('change', function () {
    var radio = document.getElementById('bRoom-' + mainRoom.value);
    if (radio && !radio.checked) { radio.checked = true; state.room = mainRoom.value; render(false); }
  });
  document.querySelectorAll('[data-select-room]').forEach(function (a) {
    a.addEventListener('click', function () {
      var radio = document.getElementById('bRoom-' + a.getAttribute('data-select-room'));
      if (radio) { radio.checked = true; state.room = radio.value; render(false); }
    });
  });

  document.getElementById('bReset').addEventListener('click', function () {
    root.querySelectorAll('input[type=checkbox]').forEach(function (c) { c.checked = false; });
    root.querySelectorAll('.b-sub').forEach(function (s) { s.hidden = true; });
    root.querySelectorAll('.b-addon').forEach(function (c) { c.classList.remove('is-on'); });
    document.getElementById('bRoom-king').checked = true;
    document.getElementById('bVer-std').checked = true;
    document.getElementById('bNote').value = '';
    state.room = 'king'; state.version = 'Standard'; state.picks = {};
    Object.keys(state.multi).forEach(function (k) { state.multi[k] = {}; });
    render(true);
    document.getElementById('buildTitle').focus();
  });

  document.getElementById('bRequest').addEventListener('click', function () {
    var msg = document.getElementById('bRequestNote');
    msg.hidden = false;
    msg.focus();
  });

  render(false);
})();
