/*
  What moves on Rustle's pages: the mark while you hold "Hold to talk", the five
  bars that open the tools, and the dip of a button. Everything reads without it.
  It loads nothing, keeps nothing in the browser and never asks for a microphone.
*/
(function () {
  'use strict';
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------------------------------------------------------------- the dip when you press
  document.addEventListener('pointerdown', function (e) {
    var b = e.target.closest && e.target.closest('.press');
    if (!b) return;
    var since = performance.now();
    b.classList.add('down');
    function up() {
      removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      setTimeout(function () { b.classList.remove('down'); }, Math.max(0, 90 - (performance.now() - since)));
    }
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });

  // ---------------------------------------------------------------- the five bars
  var doors = document.querySelector('.doors');
  if (doors) {
    var all = [].slice.call(doors.querySelectorAll('.door'));
    var name = document.querySelector('.cap .name'), text = document.querySelector('.cap .text');
    var middle = function (i, how) {
      if (doors.scrollWidth <= doors.clientWidth + 4) return;
      // where it will stand once its neighbour has shut (sizes from style.css), not where it stands now
      var shut = 86, wide = Math.min(304, innerWidth * .78);
      doors.scrollTo({ left: 20 + i * (shut - 30) - (doors.clientWidth - wide) / 2, behavior: how });
    };
    var open = function (i) {
      if (all[i].classList.contains('open')) return;
      all.forEach(function (d, k) { d.classList.toggle('open', k === i); d.setAttribute('aria-pressed', k === i); });
      name.textContent = all[i].getAttribute('aria-label');
      text.textContent = all[i].getAttribute('data-says');
      middle(i, calm ? 'auto' : 'smooth');
    };
    all.forEach(function (d, i) {
      d.addEventListener('click', function () { open(i); });
      d.addEventListener('focus', function () { if (d.matches(':focus-visible')) open(i); });
      d.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') open(i); });
    });
    doors.addEventListener('keydown', function (e) {
      var at = all.indexOf(document.activeElement), to = at + (e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0);
      if (at < 0 || to === at || !all[to]) return;
      e.preventDefault(); all[to].focus(); open(to);
    });
    middle(2, 'auto');
  }

  // ---------------------------------------------------------------- hold to talk
  var demo = document.querySelector('.demo');
  if (!demo) return;

  // Each bar grows along its own lean, away from the cut. The shapes are read from
  // the page, so they are always the logo's.
  function read(p) { return p.getAttribute('d').slice(1, -1).split('L').map(function (q) { return q.split(' ').map(Number); }); }
  var marks = [].map.call(demo.querySelectorAll('.mark'), function (svg) {
    return [].map.call(svg.querySelectorAll('path'), function (p) { return { p: p, s: read(p) }; });
  });
  var size = [0, 0, 0, 0, 0], speed = [0, 0, 0, 0, 0], talking = false, frame = 0;
  // which corners of each of the eight pieces move, which way and how much
  var moves = [[-1, -1, .5, .5], [-1, -1, 0, 0], [-1, -1, 0, 0], [-1, -1, 0, 0], [0, 1, 1, 0], [0, 1, 1, 0], [0, 1, 1, 0], [-.5, -.5, 1, 1]];
  function draw() {
    marks.forEach(function (m) {
      m.forEach(function (piece, k) {
        var e = size[k < 4 ? k : k - 3];
        piece.p.setAttribute('d', 'M' + piece.s.map(function (c, n) {
          var by = e * moves[k][n];
          return (c[0] - .22 * by).toFixed(3) + ' ' + (c[1] + by).toFixed(3);
        }).join('L') + 'Z');
      });
    });
  }
  function beat(t) {
    var busy = talking;
    for (var i = 0; i < 5; i++) {
      var goal = talking ? -.9 + 3.6 * Math.abs(Math.sin(t / 170 + i * 1.35) * Math.sin(t / 410 + i * .8)) : 0;
      speed[i] = (speed[i] + (goal - size[i]) * .09) * .74;
      size[i] += speed[i];
      if (Math.abs(speed[i]) > .002 || Math.abs(goal - size[i]) > .004) busy = true;
      else size[i] = goal;
    }
    draw();
    frame = busy ? requestAnimationFrame(beat) : 0;
  }
  function wake() { if (!frame && !calm) frame = requestAnimationFrame(beat); }

  var lines = [
    { where: 'An email', said: 'Thanks for sending that over. The second version is the one to go with.' },
    { where: 'A command', said: 'Set a ten minute timer.', did: 'Timer started, 10:00' },
    { where: 'A chat', said: 'Running ten minutes late, start without me.' },
    { where: 'A command', said: 'Open my downloads.', did: 'Downloads opened' }
  ];
  var at = 0, heard = 0, timer = 0;
  var say = demo.querySelector('.say'), field = demo.querySelector('.field p'), where = demo.querySelector('.where'),
      did = demo.querySelector('.did'), hold = demo.querySelector('.hold');

  function start() {
    if (talking) return;
    talking = true; heard = 0; wake();
    var words = lines[at].said.split(' ');
    where.textContent = lines[at].where; did.textContent = ''; field.textContent = ''; say.textContent = '';
    words.forEach(function (w, i) {
      var s = document.createElement('i');
      s.textContent = w;
      if (i) say.appendChild(document.createTextNode(' '));
      say.appendChild(s);
    });
    hold.textContent = 'Let go to finish';
    timer = setInterval(function () { if (heard < words.length) say.querySelectorAll('i')[heard++].classList.add('on'); }, 175);
  }
  function stop() {
    if (!talking) return;
    talking = false; wake(); clearInterval(timer);
    hold.textContent = 'Hold to talk';
    var line = lines[at], words = line.said.split(' ');
    if (heard < 2) { say.textContent = 'Keep holding while you talk, then let go.'; return; }
    say.textContent = '';
    field.textContent = words.slice(0, heard).join(' ');
    did.textContent = line.did && heard === words.length ? line.did : '';
    at = (at + 1) % lines.length;
  }
  hold.addEventListener('pointerdown', function (e) { if (e.button) return; hold.setPointerCapture(e.pointerId); start(); });
  ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'].forEach(function (n) { hold.addEventListener(n, stop); });
  hold.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  function isPress(e) { return e.key === ' ' || e.key === 'Enter'; }
  hold.addEventListener('keydown', function (e) { if (isPress(e)) { e.preventDefault(); start(); } });
  hold.addEventListener('keyup', function (e) { if (isPress(e)) { e.preventDefault(); stop(); } });

  hold.hidden = false;
  field.textContent = '';
  // The bars grow in once, but only if nobody has seen them standing still already.
  if (!calm && !performance.getEntriesByType('paint').length) { size = [-2.6, -3, -3, -3, -2.6]; draw(); wake(); }
})();
