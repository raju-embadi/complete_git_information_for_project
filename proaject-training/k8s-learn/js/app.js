(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  };
  let done = store.get('k8s.done', {});
  let cleanup = null;
  const LV = () => window.LEVELS;
  const all = () => (window.LESSONS || []).slice().sort((a, b) => a.order - b.order);
  const byId = id => all().find(l => l.id === id);
  const pct = () => { const a = all(); return a.length ? Math.round(a.filter(l => done[l.id]).length / a.length * 100) : 0; };

  function sidebar(active) {
    const ls = all();
    const lv = LV().map(v => {
      const items = ls.filter(l => l.level === v.id);
      if (!items.length) return '';
      const open = items.some(l => l.id === active) || (!active && v.id === 0);
      return '<details class="lvl"' + (open ? ' open' : '') + '><summary><span class="lvl-n" style="--c:' + v.color + '">' + v.id + '</span>' + esc(v.title) +
        '<em>' + items.filter(l => done[l.id]).length + '/' + items.length + '</em></summary><ul>' +
        items.map(l => '<li><a href="#/lesson/' + l.id + '" class="' + (l.id === active ? 'on' : '') + (done[l.id] ? ' done' : '') + '">' + esc(l.title) + '</a></li>').join('') + '</ul></details>';
    }).join('');
    $('#sidebar').innerHTML = '<a class="brand" href="#/"><span class="logo">☸</span><span>Kubernetes<small>from zero to hero</small></span></a>' +
      '<div class="prog"><div class="bar"><i style="width:' + pct() + '%"></i></div><span>' + pct() + '% complete</span></div><nav>' + lv + '</nav>' +
      '<nav class="extras"><a href="#/cheatsheet">📋 Cheat sheet</a><a href="#/glossary">📖 Glossary</a></nav>';
  }

  function home() {
    sidebar(null);
    const ls = all();
    const cards = LV().map(v => {
      const items = ls.filter(l => l.level === v.id);
      const first = items[0];
      const body = '<div class="em">' + v.emoji + '</div><h3>Level ' + v.id + ' · ' + esc(v.title) + '</h3><p>' + esc(v.blurb) + '</p><small>' +
        (items.length ? items.length + ' lessons · ' + items.filter(l => done[l.id]).length + ' done' : 'Coming soon') + '</small>';
      return first ? '<a class="lcard" style="--c:' + v.color + '" href="#/lesson/' + first.id + '">' + body + '</a>' : '<div class="lcard soon" style="--c:' + v.color + '">' + body + '</div>';
    }).join('');
    const start = ls.find(l => !done[l.id]) || ls[0];
    $('#view').innerHTML = '<section class="hero"><h1>Learn Kubernetes from absolute zero</h1><p>No prior knowledge needed. Each lesson gives you a plain-English idea, an animated diagram, a real example, and a safe sandbox where you type real <code style="background:rgba(255,255,255,.2)">kubectl</code> commands.</p>' +
      (start ? '<a class="btn" href="#/lesson/' + start.id + '">' + (pct() ? 'Continue learning →' : 'Start the course →') + '</a>' : '') + '</section>' +
      '<div class="how"><div><b>1 · Understand</b>An everyday analogy first, jargon second.</div><div><b>2 · See it</b>Animated flow diagrams show what happens.</div><div><b>3 · Try it</b>Run commands in a simulated cluster and watch it change.</div><div><b>4 · Check</b>A short quiz and the official docs link.</div></div>' +
      '<h2>The learning path</h2><section class="levels">' + cards + '</section>';
  }

  function exampleHtml(ex) {
    let h = '<section><h2>' + esc(ex.title || 'Real-world example') + '</h2>';
    if (ex.explain) h += '<div class="prose">' + ex.explain + '</div>';
    if (ex.yaml) h += '<div class="code"><span class="label">' + esc(ex.file || 'manifest.yaml') + '</span><button class="copy" type="button">Copy</button><pre><code>' + esc(ex.yaml) + '</code></pre></div>';
    if (ex.notes && ex.notes.length) h += '<div class="prose"><p><b>Reading the YAML:</b></p><ul>' + ex.notes.map(n => '<li>' + n + '</li>').join('') + '</ul></div>';
    (ex.commands || []).forEach(c => {
      h += '<div class="cmd"><pre><b>$ ' + esc(c.cmd) + '</b>' + (c.output ? '\n' + esc(c.output) : '') + '</pre>' + (c.note ? '<div class="prose"><p><i>' + c.note + '</i></p></div>' : '') + '</div>';
    });
    return h + '</section>';
  }

  function lesson(id) {
    const l = byId(id);
    sidebar(l ? l.id : null);
    if (!l) { $('#view').innerHTML = '<h1>Lesson not found</h1><p><a href="#/">Back to the course home</a></p>'; return; }
    const ls = all(), i = ls.indexOf(l), prev = ls[i - 1], next = ls[i + 1], lv = LV().find(v => v.id === l.level);
    let h = '<article class="lesson"><div class="crumbs"><span class="chip" style="--c:' + lv.color + '">Level ' + lv.id + ' · ' + esc(lv.title) + '</span><span>⏱ ' + (l.minutes || 8) + ' min</span></div><h1>' + esc(l.title) + '</h1>';
    if (l.analogy) h += '<div class="callout analogy"><b>💡 Think of it like this</b><p>' + l.analogy + '</p></div>';
    h += '<section><h2>The idea</h2><div class="prose">' + l.concept + '</div></section>';
    if (l.diagram) h += '<section><h2>How it flows</h2>' + (Array.isArray(l.diagram) ? l.diagram.join('') : l.diagram) + '</section>';
    if (l.example) h += exampleHtml(l.example);
    if (l.tryIt && l.tryIt.length) {
      h += '<section><h2>Try it yourself</h2><p>This is a safe, simulated cluster. Follow the steps and watch the cluster on the right change.</p><ol class="tasks">' +
        l.tryIt.map(t => '<li>' + esc(t.task) + ' <code>' + esc(t.cmd) + '</code></li>').join('') + '</ol><div class="try"><div id="term"></div><div id="viz"></div></div>' +
        (l.tryNote ? '<div class="callout tip"><b>On a real cluster</b><p>' + l.tryNote + '</p></div>' : '') + '</section>';
    }
    if (l.mistakes && l.mistakes.length) h += '<section><h2>Common mistakes</h2><ul class="mistakes">' + l.mistakes.map(m => '<li>' + m + '</li>').join('') + '</ul></section>';
    if (l.quiz && l.quiz.length) {
      h += '<section class="quiz"><h2>Quick check</h2>' + l.quiz.map((q, qi) => '<fieldset data-i="' + qi + '"><legend>' + esc(q.q) + '</legend>' +
        q.options.map((o, oi) => '<label><input type="radio" name="q' + qi + '" value="' + oi + '"> ' + esc(o) + '</label>').join('') + '<p class="why" hidden>' + esc(q.why || '') + '</p></fieldset>').join('') +
        '<button class="btn" id="check" type="button">Check answers</button><span class="score" id="score"></span></section>';
    }
    if (l.docs && l.docs.length) h += '<section><h2>Go deeper in the official docs</h2><div class="docs">' + l.docs.map(d => '<a href="' + esc(d.url) + '" target="_blank" rel="noopener">' + esc(d.label) + ' ↗</a>').join('') + '</div></section>';
    h += '<div class="lnav">' + (prev ? '<a class="btn ghost" href="#/lesson/' + prev.id + '">← ' + esc(prev.title) + '</a>' : '<span></span>') +
      '<button class="btn" id="complete" type="button">' + (done[l.id] ? '✓ Completed (undo)' : 'Mark complete') + '</button>' +
      (next ? '<a class="btn" href="#/lesson/' + next.id + '">' + esc(next.title) + ' →</a>' : '<span></span>') + '</div></article>';
    $('#view').innerHTML = h;

    if (l.tryIt && l.tryIt.length) {
      K8sTerm.mount($('#term'), { suggest: l.tryIt.map(t => t.cmd) });
      cleanup = K8sTerm.mountViz($('#viz'));
    }
    const chk = $('#check');
    if (chk) chk.addEventListener('click', () => {
      let ok = 0;
      $$('.quiz fieldset').forEach(fs => {
        const q = l.quiz[+fs.dataset.i], sel = fs.querySelector('input:checked');
        $$('label', fs).forEach(lb => lb.classList.remove('right', 'wrong'));
        const labels = $$('label', fs);
        labels[q.answer].classList.add('right');
        if (sel && +sel.value === q.answer) ok++; else if (sel) labels[+sel.value].classList.add('wrong');
        fs.querySelector('.why').hidden = false;
      });
      $('#score').textContent = ok + ' / ' + l.quiz.length + (ok === l.quiz.length ? ' 🎉' : '');
    });
    $('#complete').addEventListener('click', () => { done[l.id] = !done[l.id]; if (!done[l.id]) delete done[l.id]; store.set('k8s.done', done); lesson(l.id); });
  }

  const CHEAT = [
    ['Inspect', [['kubectl get pods -A', 'List pods in all namespaces'], ['kubectl get pods -o wide', 'Add node and pod IP'], ['kubectl describe pod NAME', 'Details and events (first stop when debugging)'], ['kubectl logs NAME', 'Container logs']]],
    ['Create & change', [['kubectl create deployment web --image=nginx', 'Create a Deployment'], ['kubectl apply -f file.yaml', 'Create or update from YAML (real cluster)'], ['kubectl scale deployment web --replicas=5', 'Change replica count'], ['kubectl set image deployment/web nginx=nginx:1.27', 'Rolling update']]],
    ['Rollouts', [['kubectl rollout status deployment/web', 'Watch a rollout'], ['kubectl rollout history deployment/web', 'List revisions'], ['kubectl rollout undo deployment/web', 'Roll back']]],
    ['Networking', [['kubectl expose deployment web --port=80', 'Create a Service'], ['kubectl get svc', 'List Services'], ['kubectl port-forward svc/web 8080:80', 'Reach a Service from your laptop (real cluster)']]],
    ['Clean up', [['kubectl delete pod NAME', 'Delete a pod (a Deployment recreates it)'], ['kubectl delete deployment web', 'Delete a Deployment and its pods']]]
  ];
  const GLOSS = [
    ['Cluster', 'A set of machines (nodes) running Kubernetes together.'], ['Node', 'One machine (physical or virtual) that runs your pods.'], ['Control plane', 'The brains of the cluster: API server, scheduler, controllers and etcd.'],
    ['Pod', 'The smallest deployable unit: one or more containers that share network and storage.'], ['ReplicaSet', 'Keeps a set number of identical pods running.'], ['Deployment', 'Manages ReplicaSets to give you rolling updates and rollbacks.'],
    ['Service', 'A stable address and load balancer in front of a changing set of pods.'], ['Ingress', 'HTTP/HTTPS routing from outside the cluster to Services.'], ['Namespace', 'A virtual partition of a cluster to separate teams or environments.'],
    ['Label', 'A key/value tag on an object, used to select and group objects.'], ['ConfigMap', 'Non-secret configuration, kept outside the container image.'], ['Secret', 'Sensitive data such as passwords, stored separately from the image.'],
    ['Volume', 'A directory that pods can use to store or share data.'], ['PersistentVolumeClaim', 'A pod\'s request for durable storage.'], ['StatefulSet', 'Like a Deployment, but pods keep a stable identity and storage.'],
    ['kubectl', 'The command-line tool for talking to a cluster.'], ['Manifest', 'A YAML file that describes the desired state of an object.'], ['Desired state', 'What you declared you want; Kubernetes works to make reality match it.']
  ];
  function cheat() {
    sidebar(null);
    $('#view').innerHTML = '<h1>kubectl cheat sheet</h1><div class="grid2">' + CHEAT.map(s => '<div class="card"><h3>' + s[0] + '</h3><dl>' + s[1].map(r => '<dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd>').join('') + '</dl></div>').join('') + '</div>';
  }
  function gloss() {
    sidebar(null);
    $('#view').innerHTML = '<h1>Glossary</h1><div class="card"><dl>' + GLOSS.map(g => '<dt>' + esc(g[0]) + '</dt><dd>' + esc(g[1]) + '</dd>').join('') + '</dl></div>';
  }

  function route() {
    if (cleanup) { cleanup(); cleanup = null; }
    const p = location.hash.replace(/^#\/?/, '').split('/');
    if (p[0] === 'lesson') lesson(p[1]); else if (p[0] === 'cheatsheet') cheat(); else if (p[0] === 'glossary') gloss(); else home();
    document.body.classList.remove('nav-open');
    window.scrollTo(0, 0);
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('.copy');
    if (b) { const t = b.parentElement.querySelector('pre').textContent; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => { b.textContent = 'Copied'; setTimeout(() => b.textContent = 'Copy', 1400); }, () => { b.textContent = 'Press Ctrl+C'; }); }
  });
  $('#menu').addEventListener('click', () => document.body.classList.toggle('nav-open'));
  $('#scrim').addEventListener('click', () => document.body.classList.remove('nav-open'));
  $('#theme').addEventListener('click', () => {
    const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = t; try { localStorage.setItem('k8s.theme', t); } catch (e) { }
  });
  window.addEventListener('hashchange', route);
  route();
})();
