/* Simulated kubectl sandbox + live cluster visualizer. Nothing here talks to a real cluster. */
window.K8sTerm = (function () {
  const rnd = (n) => Array.from({ length: n }, () => 'bcdfghjklmnpqrstvwxz2456789'[Math.floor(Math.random() * 27)]).join('');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fresh = () => ({
    nodes: ['node-1', 'node-2', 'node-3'], namespaces: ['default', 'kube-system'],
    deps: [], pods: [], svcs: [], jobs: [], hpas: [], roles: [], binds: [], sas: [{ name: 'default', ns: 'default', created: Date.now() }],
    cordoned: [], taints: {}, start: Date.now()
  });
  let S = fresh();
  const subs = new Set();
  const emit = () => subs.forEach(f => f(S));

  const age = t => { const s = Math.max(0, Math.floor((Date.now() - t) / 1000)); return s < 120 ? s + 's' : s < 7200 ? Math.floor(s / 60) + 'm' : Math.floor(s / 3600) + 'h'; };
  const podIp = () => '10.244.' + (1 + Math.floor(Math.random() * 3)) + '.' + (2 + Math.floor(Math.random() * 250));
  const clusterIp = () => '10.96.' + Math.floor(Math.random() * 200) + '.' + (2 + Math.floor(Math.random() * 250));
  const badImage = i => /(bad|broken|nonexistent|doesnotexist)/i.test(i || '');
  const crashImage = i => /crash/i.test(i || '');
  const schedulable = n => !S.cordoned.includes(n) && !(S.taints[n] || []).length;
  function pickNode() {
    const ok = S.nodes.filter(schedulable); if (!ok.length) return null;
    const c = {}; ok.forEach(n => c[n] = 0); S.pods.forEach(p => { if (c[p.node] != null) c[p.node]++; });
    return ok.sort((a, b) => c[a] - c[b])[0];
  }

  function startPod(p) {
    if (badImage(p.image)) {
      setTimeout(() => { if (S.pods.includes(p)) { p.status = 'ErrImagePull'; emit(); } }, 1200);
      setTimeout(() => { if (S.pods.includes(p)) { p.status = 'ImagePullBackOff'; emit(); } }, 3500);
      return;
    }
    setTimeout(() => {
      if (!S.pods.includes(p)) return;
      if (crashImage(p.image)) { p.status = 'CrashLoopBackOff'; p.restarts = 4; emit(); return; }
      p.status = 'Running'; emit();
      if (p.jobName) setTimeout(() => { if (S.pods.includes(p)) { p.status = 'Completed'; emit(); } }, 3000);
    }, 1400);
  }
  function addPod(o) {
    const node = pickNode();
    const p = Object.assign({ status: node ? 'ContainerCreating' : 'Pending', node, ip: node ? podIp() : '<none>', created: Date.now(), restarts: 0, owner: null, rs: null, jobName: null }, o);
    S.pods.push(p);
    if (node) startPod(p);
    return p;
  }
  function schedulePending() {
    S.pods.filter(p => !p.node).forEach(p => { const n = pickNode(); if (n) { p.node = n; p.ip = podIp(); p.status = 'ContainerCreating'; startPod(p); } });
  }
  const depPods = d => S.pods.filter(p => p.owner === d.name && p.ns === d.ns && p.rs === d.rs);
  function reconcile(d) {
    let cur = depPods(d);
    while (cur.length < d.replicas) { addPod({ name: `${d.name}-${d.rs}-${rnd(5)}`, ns: d.ns, image: d.image, owner: d.name, rs: d.rs }); cur = depPods(d); }
    while (cur.length > d.replicas) { const p = cur.pop(); S.pods.splice(S.pods.indexOf(p), 1); }
  }
  const getDep = (n, ns) => S.deps.find(d => d.name === n && d.ns === ns);
  const getPod = (n, ns) => S.pods.find(p => p.name === n && p.ns === ns);
  const getSvc = (n, ns) => S.svcs.find(s => s.name === n && s.ns === ns);
  const getJob = (n, ns) => S.jobs.find(j => j.name === n && j.ns === ns);

  function table(h, rows) {
    const all = [h].concat(rows);
    const w = h.map((_, i) => Math.max.apply(null, all.map(r => String(r[i]).length)));
    return all.map(r => r.map((c, i) => String(c).padEnd(w[i] + 3)).join('').trimEnd()).join('\n');
  }
  const ALIAS = {
    po: 'pod', pod: 'pod', pods: 'pod', deploy: 'deployment', deployment: 'deployment', deployments: 'deployment',
    svc: 'service', service: 'service', services: 'service', no: 'node', node: 'node', nodes: 'node', ns: 'namespace', namespace: 'namespace', namespaces: 'namespace',
    job: 'job', jobs: 'job', hpa: 'hpa', horizontalpodautoscaler: 'hpa', horizontalpodautoscalers: 'hpa',
    sa: 'sa', serviceaccount: 'sa', serviceaccounts: 'sa', role: 'role', roles: 'role', rolebinding: 'rolebinding', rolebindings: 'rolebinding', event: 'event', events: 'event', ev: 'event'
  };
  const PLURAL = { deployment: 'deployments.apps', job: 'jobs.batch', hpa: 'horizontalpodautoscalers.autoscaling', sa: 'serviceaccounts', rolebinding: 'rolebindings.rbac.authorization.k8s.io', role: 'roles.rbac.authorization.k8s.io' };
  function res(args) {
    if (!args.length) return null;
    let k = args[0], n = args[1];
    if (k.includes('/')) { const p = k.split('/'); k = p[0]; n = p[1]; }
    return { kind: ALIAS[k], raw: k, name: n };
  }
  const notFound = (kind, name) => `Error from server (NotFound): ${PLURAL[kind] || kind + 's'} "${name}" not found`;

  function podEvents(p) {
    const e = [];
    if (!p.node) { e.push(['Warning', 'FailedScheduling', '0/' + S.nodes.length + ' nodes are available: nodes are cordoned or have untolerated taints.']); return e; }
    e.push(['Normal', 'Scheduled', 'Successfully assigned ' + p.ns + '/' + p.name + ' to ' + p.node]);
    e.push(['Normal', 'Pulling', 'Pulling image "' + p.image + '"']);
    if (badImage(p.image)) {
      e.push(['Warning', 'Failed', 'Failed to pull image "' + p.image + '": rpc error: code = NotFound desc = failed to pull and unpack image: not found']);
      e.push(['Warning', 'BackOff', 'Back-off pulling image "' + p.image + '"']); return e;
    }
    e.push(['Normal', 'Pulled', 'Successfully pulled image "' + p.image + '"'], ['Normal', 'Created', 'Created container'], ['Normal', 'Started', 'Started container']);
    if (crashImage(p.image) && p.status === 'CrashLoopBackOff') e.push(['Warning', 'BackOff', 'Back-off restarting failed container']);
    return e;
  }

  const HELP = `Supported in this sandbox:
  kubectl get pods|deployments|services|nodes|namespaces|jobs|hpa|sa|roles|rolebindings|events [-n NS] [-A] [-o wide]
  kubectl describe pod|deployment|service|node NAME
  kubectl run NAME --image=IMAGE
  kubectl create deployment NAME --image=IMAGE [--replicas=N]
  kubectl create namespace NAME
  kubectl create job NAME --image=IMAGE
  kubectl create serviceaccount NAME
  kubectl create role NAME --verb=get,list --resource=pods
  kubectl create rolebinding NAME --role=ROLE --serviceaccount=NS:SA   (or --user=NAME)
  kubectl auth can-i VERB RESOURCE [--as=USER] [-n NS]
  kubectl expose deployment NAME --port=80 [--type=NodePort|LoadBalancer] [--name=SVC]
  kubectl scale deployment NAME --replicas=N
  kubectl autoscale deployment NAME --min=1 --max=5 --cpu-percent=70
  kubectl set image deployment/NAME CONTAINER=IMAGE
  kubectl rollout status|history|undo deployment/NAME
  kubectl cordon|uncordon|drain NODE        kubectl taint nodes NODE key=value:NoSchedule  (key- to remove)
  kubectl top pods|nodes     kubectl logs POD
  kubectl delete pod|deployment|service|namespace|job|hpa|sa|role|rolebinding NAME
  kubectl version      kubectl cluster-info
  Tip: images containing "bad" fail to pull; images containing "crash" crash-loop. Great for troubleshooting practice.
  clear   help`;

  function exec(line) {
    line = line.trim();
    if (!line) return '';
    if (line === 'clear') return '__clear__';
    if (line === 'help' || line === 'kubectl help' || line === 'kubectl --help') return HELP;
    const t = line.split(/\s+/);
    if (t[0] !== 'kubectl') return 'ERR:bash: ' + t[0] + ': command not found. This sandbox understands kubectl commands. Type help.';
    const f = { ns: 'default', pos: [] };
    for (let i = 1; i < t.length; i++) {
      const a = t[i];
      if (a === '-n' || a === '--namespace') f.ns = t[++i];
      else if (a.startsWith('--namespace=')) f.ns = a.split('=')[1];
      else if (a === '-o' || a === '--output') f.o = t[++i];
      else if (a.startsWith('--output=')) f.o = a.split('=')[1];
      else if (a === '-A' || a === '--all-namespaces') f.all = true;
      else if (a === '--force') f.force = true;
      else if (['--image', '--replicas', '--port', '--type'].includes(a)) f[a.slice(2)] = t[++i];
      else if (a.startsWith('--') && a.includes('=')) { const p = a.slice(2).split('='); f[p[0]] = p.slice(1).join('='); }
      else f.pos.push(a);
    }
    const verb = f.pos[0], rest = f.pos.slice(1), ns = f.ns;
    const wide = f.o === 'wide';
    const nsOk = ns === 'default' || S.namespaces.includes(ns);

    switch (verb) {
      case 'version': return 'Client Version: v1.30.0\nKustomize Version: v5.0.4\nServer Version: v1.30.0';
      case 'cluster-info': return 'Kubernetes control plane is running at https://127.0.0.1:6443\nCoreDNS is running at https://127.0.0.1:6443/api/v1/namespaces/kube-system/services/kube-dns:dns/proxy';

      case 'get': {
        const r = res(rest);
        if (!r || !r.kind) return 'ERR:error: the server doesn\'t have a resource type "' + (r ? r.raw : '') + '"';
        const want = r.name;
        const inNs = x => f.all || x.ns === ns;
        const none = () => 'No resources found in ' + ns + ' namespace.';
        const A = f.all ? ['NAMESPACE'] : [];
        if (r.kind === 'pod') {
          let ps = S.pods.filter(inNs); if (want) ps = ps.filter(p => p.name === want);
          if (want && !ps.length) return 'ERR:' + notFound('pod', want);
          if (!ps.length) return none();
          const h = A.concat(['NAME', 'READY', 'STATUS', 'RESTARTS', 'AGE'], wide ? ['IP', 'NODE'] : []);
          return table(h, ps.map(p => (f.all ? [p.ns] : []).concat([p.name, p.status === 'Running' ? '1/1' : '0/1', p.status, p.restarts, age(p.created)], wide ? [p.ip, p.node || '<none>'] : [])));
        }
        if (r.kind === 'deployment') {
          let ds = S.deps.filter(inNs); if (want) ds = ds.filter(d => d.name === want);
          if (want && !ds.length) return 'ERR:' + notFound('deployment', want);
          if (!ds.length) return none();
          return table(A.concat(['NAME', 'READY', 'UP-TO-DATE', 'AVAILABLE', 'AGE']), ds.map(d => { const run = depPods(d).filter(p => p.status === 'Running').length; return (f.all ? [d.ns] : []).concat([d.name, run + '/' + d.replicas, d.replicas, run, age(d.created)]); }));
        }
        if (r.kind === 'service') {
          const base = f.all || ns === 'default' ? [{ name: 'kubernetes', ns: 'default', type: 'ClusterIP', ip: '10.96.0.1', ext: '<none>', ports: '443/TCP', created: S.start }] : [];
          let ss = base.concat(S.svcs.filter(inNs)); if (want) ss = ss.filter(s => s.name === want);
          if (want && !ss.length) return 'ERR:' + notFound('service', want);
          return table(A.concat(['NAME', 'TYPE', 'CLUSTER-IP', 'EXTERNAL-IP', 'PORT(S)', 'AGE']), ss.map(s => (f.all ? [s.ns] : []).concat([s.name, s.type, s.ip, s.ext, s.ports, age(s.created)])));
        }
        if (r.kind === 'node') return table(['NAME', 'STATUS', 'ROLES', 'AGE', 'VERSION'], S.nodes.map((n, i) => [n, 'Ready' + (S.cordoned.includes(n) ? ',SchedulingDisabled' : ''), i === 0 ? 'control-plane' : '<none>', age(S.start), 'v1.30.0']));
        if (r.kind === 'namespace') return table(['NAME', 'STATUS', 'AGE'], S.namespaces.map(n => [n, 'Active', age(S.start)]));
        if (r.kind === 'job') {
          let js = S.jobs.filter(inNs); if (want) js = js.filter(j => j.name === want);
          if (want && !js.length) return 'ERR:' + notFound('job', want);
          if (!js.length) return none();
          return table(A.concat(['NAME', 'STATUS', 'COMPLETIONS', 'DURATION', 'AGE']), js.map(j => { const done = S.pods.some(p => p.jobName === j.name && p.ns === j.ns && p.status === 'Completed'); return (f.all ? [j.ns] : []).concat([j.name, done ? 'Complete' : 'Running', done ? '1/1' : '0/1', done ? '4s' : age(j.created), age(j.created)]); }));
        }
        if (r.kind === 'hpa') {
          let hs = S.hpas.filter(inNs); if (want) hs = hs.filter(h => h.name === want);
          if (want && !hs.length) return 'ERR:' + notFound('hpa', want);
          if (!hs.length) return none();
          return table(A.concat(['NAME', 'REFERENCE', 'TARGETS', 'MINPODS', 'MAXPODS', 'REPLICAS', 'AGE']), hs.map(h => { const d = getDep(h.target, h.ns); return (f.all ? [h.ns] : []).concat([h.name, 'Deployment/' + h.target, (6 + Math.floor(Math.random() * 20)) + '%/' + h.cpu + '%', h.min, h.max, d ? d.replicas : 0, age(h.created)]); }));
        }
        if (r.kind === 'sa') {
          const ss = S.sas.filter(inNs).concat(f.all ? [] : []);
          if (want && !ss.some(s => s.name === want)) return 'ERR:' + notFound('sa', want);
          return table(A.concat(['NAME', 'SECRETS', 'AGE']), ss.filter(s => !want || s.name === want).map(s => (f.all ? [s.ns] : []).concat([s.name, 0, age(s.created)])));
        }
        if (r.kind === 'role') {
          const rs = S.roles.filter(inNs); if (!rs.length) return none();
          return table(A.concat(['NAME', 'CREATED AT']), rs.map(x => (f.all ? [x.ns] : []).concat([x.name, age(x.created) + ' ago'])));
        }
        if (r.kind === 'rolebinding') {
          const bs = S.binds.filter(inNs); if (!bs.length) return none();
          return table(A.concat(['NAME', 'ROLE', 'AGE', 'SUBJECT']), bs.map(b => (f.all ? [b.ns] : []).concat([b.name, 'Role/' + b.role, age(b.created), b.subject])));
        }
        if (r.kind === 'event') {
          const rows = []; S.pods.filter(inNs).forEach(p => podEvents(p).forEach(e => rows.push((f.all ? [p.ns] : []).concat([age(p.created), e[0], e[1], 'pod/' + p.name, e[2]]))));
          return rows.length ? table(A.concat(['LAST SEEN', 'TYPE', 'REASON', 'OBJECT', 'MESSAGE']), rows) : none();
        }
        return '';
      }

      case 'describe': {
        const r = res(rest);
        if (!r || !r.kind || !r.name) return 'ERR:error: you must specify the type and name, e.g. kubectl describe pod NAME';
        if (r.kind === 'pod') {
          const p = getPod(r.name, ns); if (!p) return 'ERR:' + notFound('pod', r.name);
          const ctl = p.owner ? 'ReplicaSet/' + p.owner + '-' + p.rs : p.jobName ? 'Job/' + p.jobName : '<none> (a standalone pod)';
          const state = p.status === 'Running' ? 'Running' : p.status === 'Completed' ? 'Terminated (Completed)' : p.status === 'CrashLoopBackOff' ? 'Waiting (CrashLoopBackOff)' : p.status === 'ImagePullBackOff' || p.status === 'ErrImagePull' ? 'Waiting (' + p.status + ')' : p.status === 'Pending' ? 'Not started (unscheduled)' : 'Waiting (ContainerCreating)';
          return `Name:          ${p.name}\nNamespace:     ${p.ns}\nNode:          ${p.node || '<none>'}\nStatus:        ${p.status}\nIP:            ${p.ip}\nControlled By: ${ctl}\nContainers:\n  ${p.owner || p.name}:\n    Image:          ${p.image}\n    State:          ${state}\n    Restart Count:  ${p.restarts}\nEvents:\n` + table(['  Type', 'Reason', 'Message'], podEvents(p).map(e => ['  ' + e[0], e[1], e[2]]));
        }
        if (r.kind === 'deployment') {
          const d = getDep(r.name, ns); if (!d) return 'ERR:' + notFound('deployment', r.name);
          const run = depPods(d).filter(p => p.status === 'Running').length;
          return `Name:               ${d.name}\nNamespace:          ${d.ns}\nSelector:           app=${d.name}\nReplicas:           ${d.replicas} desired | ${d.replicas} updated | ${run} available\nStrategyType:       RollingUpdate\nPod Template:\n  Image:  ${d.image}\nRevision:           ${d.revision}`;
        }
        if (r.kind === 'service') {
          const s = getSvc(r.name, ns); if (!s) return 'ERR:' + notFound('service', r.name);
          const d = getDep(s.target, s.ns); const eps = d ? depPods(d).filter(p => p.status === 'Running').map(p => p.ip + ':' + s.targetPort).join(', ') : '';
          return `Name:              ${s.name}\nNamespace:         ${s.ns}\nSelector:          app=${s.target}\nType:              ${s.type}\nIP:                ${s.ip}\nPort:              ${s.ports}\nEndpoints:         ${eps || '<none>'}`;
        }
        if (r.kind === 'node') {
          if (!S.nodes.includes(r.name)) return 'ERR:' + notFound('node', r.name);
          const tn = (S.taints[r.name] || []).join(', ') || '<none>', ps = S.pods.filter(p => p.node === r.name);
          return `Name:               ${r.name}\nRoles:              ${r.name === 'node-1' ? 'control-plane' : '<none>'}\nTaints:             ${tn}\nUnschedulable:      ${S.cordoned.includes(r.name)}\nCapacity:           cpu: 4, memory: 16Gi, pods: 110\nNon-terminated Pods: (${ps.length} in total)\n` + (ps.length ? table(['  Namespace', 'Name'], ps.map(p => ['  ' + p.ns, p.name])) : '  (none)');
        }
        return 'ERR:describe is not supported for this resource in the sandbox';
      }

      case 'run': {
        const n = rest[0]; if (!n || !f.image) return 'ERR:error: usage: kubectl run NAME --image=IMAGE';
        if (getPod(n, ns)) return 'ERR:Error from server (AlreadyExists): pods "' + n + '" already exists';
        addPod({ name: n, ns, image: f.image }); emit(); return 'pod/' + n + ' created';
      }

      case 'create': {
        const r = res(rest);
        if (r && r.kind === 'namespace') {
          if (S.namespaces.includes(r.name)) return 'ERR:Error from server (AlreadyExists): namespaces "' + r.name + '" already exists';
          S.namespaces.push(r.name); S.sas.push({ name: 'default', ns: r.name, created: Date.now() }); emit(); return 'namespace/' + r.name + ' created';
        }
        if (r && r.kind === 'deployment') {
          if (!r.name || !f.image) return 'ERR:error: usage: kubectl create deployment NAME --image=IMAGE [--replicas=N]';
          if (getDep(r.name, ns)) return 'ERR:Error from server (AlreadyExists): deployments.apps "' + r.name + '" already exists';
          const d = { name: r.name, ns, image: f.image, replicas: parseInt(f.replicas || '1', 10), rs: rnd(9), revision: 1, history: [{ rev: 1, image: f.image }], created: Date.now() };
          S.deps.push(d); reconcile(d); emit(); return 'deployment.apps/' + r.name + ' created';
        }
        if (r && r.kind === 'job') {
          if (!r.name || !f.image) return 'ERR:error: usage: kubectl create job NAME --image=IMAGE';
          if (getJob(r.name, ns)) return 'ERR:Error from server (AlreadyExists): jobs.batch "' + r.name + '" already exists';
          S.jobs.push({ name: r.name, ns, image: f.image, created: Date.now() });
          addPod({ name: r.name + '-' + rnd(5), ns, image: f.image, jobName: r.name }); emit(); return 'job.batch/' + r.name + ' created';
        }
        if (r && r.kind === 'sa') {
          if (!r.name) return 'ERR:error: usage: kubectl create serviceaccount NAME';
          if (S.sas.some(s => s.name === r.name && s.ns === ns)) return 'ERR:Error from server (AlreadyExists): serviceaccounts "' + r.name + '" already exists';
          S.sas.push({ name: r.name, ns, created: Date.now() }); emit(); return 'serviceaccount/' + r.name + ' created';
        }
        if (r && r.kind === 'role') {
          if (!r.name || !f.verb || !f.resource) return 'ERR:error: usage: kubectl create role NAME --verb=get,list --resource=pods';
          if (S.roles.some(x => x.name === r.name && x.ns === ns)) return 'ERR:Error from server (AlreadyExists): roles.rbac.authorization.k8s.io "' + r.name + '" already exists';
          S.roles.push({ name: r.name, ns, verbs: f.verb.split(','), resources: f.resource.split(','), created: Date.now() }); emit(); return 'role.rbac.authorization.k8s.io/' + r.name + ' created';
        }
        if (r && r.kind === 'rolebinding') {
          if (!r.name || !f.role || !(f.serviceaccount || f.user)) return 'ERR:error: usage: kubectl create rolebinding NAME --role=ROLE --serviceaccount=NS:SA  (or --user=NAME)';
          if (!S.roles.some(x => x.name === f.role && x.ns === ns)) return 'ERR:Error from server (NotFound): roles.rbac.authorization.k8s.io "' + f.role + '" not found';
          const subj = f.serviceaccount ? 'ServiceAccount/' + f.serviceaccount.split(':')[1] + '/' + f.serviceaccount.split(':')[0] : 'User/' + f.user;
          S.binds.push({ name: r.name, ns, role: f.role, subject: subj, sub: f.serviceaccount ? 'system:serviceaccount:' + f.serviceaccount : f.user, created: Date.now() }); emit(); return 'rolebinding.rbac.authorization.k8s.io/' + r.name + ' created';
        }
        return 'ERR:error: in this sandbox you can create: deployment, namespace, job, serviceaccount, role, rolebinding';
      }

      case 'auth': {
        if (rest[0] !== 'can-i') return 'ERR:error: only "kubectl auth can-i VERB RESOURCE [--as=USER]" is supported';
        const v = rest[1], rsrc = (rest[2] || '').replace(/s$/, '');
        if (!v || !rsrc) return 'ERR:error: usage: kubectl auth can-i VERB RESOURCE [--as=USER] [-n NS]';
        if (!f.as) return 'yes';
        const ok = S.binds.some(b => b.ns === ns && b.sub === f.as && S.roles.some(x => x.name === b.role && x.ns === ns && (x.verbs.includes(v) || x.verbs.includes('*')) && (x.resources.some(y => y.replace(/s$/, '') === rsrc) || x.resources.includes('*'))));
        return ok ? 'yes' : 'no';
      }

      case 'expose': {
        const r = res(rest);
        if (!r || r.kind !== 'deployment' || !r.name) return 'ERR:error: usage: kubectl expose deployment NAME --port=80';
        const d = getDep(r.name, ns); if (!d) return 'ERR:' + notFound('deployment', r.name);
        const sname = f.name || r.name;
        if (getSvc(sname, ns)) return 'ERR:Error from server (AlreadyExists): services "' + sname + '" already exists';
        const port = f.port || '80', type = f.type || 'ClusterIP', np = 30000 + Math.floor(Math.random() * 2767);
        S.svcs.push({ name: sname, ns, type, ip: clusterIp(), ext: type === 'LoadBalancer' ? '203.0.113.' + (10 + Math.floor(Math.random() * 200)) : '<none>', ports: type === 'NodePort' || type === 'LoadBalancer' ? port + ':' + np + '/TCP' : port + '/TCP', targetPort: f['target-port'] || port, target: r.name, created: Date.now() });
        emit(); return 'service/' + sname + ' exposed';
      }

      case 'scale': {
        const r = res(rest);
        if (!r || r.kind !== 'deployment' || !r.name || f.replicas == null) return 'ERR:error: usage: kubectl scale deployment NAME --replicas=N';
        const d = getDep(r.name, ns); if (!d) return 'ERR:' + notFound('deployment', r.name);
        d.replicas = Math.max(0, parseInt(f.replicas, 10) || 0); reconcile(d); emit(); return 'deployment.apps/' + d.name + ' scaled';
      }

      case 'autoscale': {
        const r = res(rest);
        if (!r || r.kind !== 'deployment' || !r.name || !f.max) return 'ERR:error: usage: kubectl autoscale deployment NAME --min=1 --max=5 --cpu-percent=70';
        const d = getDep(r.name, ns); if (!d) return 'ERR:' + notFound('deployment', r.name);
        if (S.hpas.some(h => h.name === r.name && h.ns === ns)) return 'ERR:Error from server (AlreadyExists): horizontalpodautoscalers.autoscaling "' + r.name + '" already exists';
        S.hpas.push({ name: r.name, ns, target: r.name, min: parseInt(f.min || '1', 10), max: parseInt(f.max, 10), cpu: f['cpu-percent'] || '80', created: Date.now() }); emit();
        return 'horizontalpodautoscaler.autoscaling/' + r.name + ' autoscaled';
      }

      case 'set': {
        if (rest[0] !== 'image') return 'ERR:error: in this sandbox only "kubectl set image" is supported';
        const r = res(rest.slice(1, 3)); const kv = (rest[rest.length - 1] || '').split('=');
        if (!r || r.kind !== 'deployment' || kv.length < 2) return 'ERR:error: usage: kubectl set image deployment/NAME CONTAINER=IMAGE';
        const d = getDep(r.name, ns); if (!d) return 'ERR:' + notFound('deployment', r.name);
        d.image = kv[1]; d.revision++; d.history.push({ rev: d.revision, image: d.image }); d.rs = rnd(9);
        S.pods = S.pods.filter(p => !(p.owner === d.name && p.ns === d.ns));
        reconcile(d); emit(); return 'deployment.apps/' + d.name + ' image updated';
      }

      case 'rollout': {
        const r = res(rest.slice(1)); const sub = rest[0];
        if (!r || r.kind !== 'deployment') return 'ERR:error: usage: kubectl rollout status|history|undo deployment/NAME';
        const d = getDep(r.name, ns); if (!d) return 'ERR:' + notFound('deployment', r.name);
        if (sub === 'status') { const run = depPods(d).filter(p => p.status === 'Running').length; return run >= d.replicas ? 'deployment "' + d.name + '" successfully rolled out' : 'Waiting for deployment "' + d.name + '" rollout to finish: ' + run + ' of ' + d.replicas + ' updated replicas are available...'; }
        if (sub === 'history') return 'deployment.apps/' + d.name + '\n' + table(['REVISION', 'CHANGE-CAUSE'], d.history.map(h => [h.rev, '<none>  (image: ' + h.image + ')']));
        if (sub === 'undo') {
          if (d.history.length < 2) return 'ERR:error: no previous revision to roll back to';
          const prev = d.history[d.history.length - 2]; d.image = prev.image; d.revision++; d.history.push({ rev: d.revision, image: d.image }); d.rs = rnd(9);
          S.pods = S.pods.filter(p => !(p.owner === d.name && p.ns === d.ns)); reconcile(d); emit(); return 'deployment.apps/' + d.name + ' rolled back';
        }
        return 'ERR:error: unknown rollout subcommand';
      }

      case 'cordon': case 'uncordon': {
        const n = rest[0]; if (!S.nodes.includes(n)) return 'ERR:' + notFound('node', n || '');
        if (verb === 'cordon') { if (!S.cordoned.includes(n)) S.cordoned.push(n); emit(); return 'node/' + n + ' cordoned'; }
        S.cordoned = S.cordoned.filter(x => x !== n); schedulePending(); emit(); return 'node/' + n + ' uncordoned';
      }
      case 'drain': {
        const n = rest[0]; if (!S.nodes.includes(n)) return 'ERR:' + notFound('node', n || '');
        if (!S.cordoned.includes(n)) S.cordoned.push(n);
        const out = ['node/' + n + ' cordoned'];
        const bare = S.pods.filter(p => p.node === n && !p.owner && !p.jobName);
        if (bare.length && !f.force) return 'ERR:node/' + n + ' cordoned\nerror: cannot delete Pods that declare no controller (use --force to override): ' + bare.map(p => p.ns + '/' + p.name).join(', ');
        S.pods.filter(p => p.node === n).forEach(p => {
          out.push('evicting pod ' + p.ns + '/' + p.name);
          S.pods.splice(S.pods.indexOf(p), 1);
          const d = p.owner && getDep(p.owner, p.ns); if (d) reconcile(d);
        });
        emit(); out.push('node/' + n + ' drained'); return out.join('\n');
      }
      case 'taint': {
        const n = rest[1]; if (rest[0] !== 'nodes' && rest[0] !== 'node') return 'ERR:error: usage: kubectl taint nodes NODE key=value:NoSchedule';
        if (!S.nodes.includes(n)) return 'ERR:' + notFound('node', n || '');
        const spec = rest[2] || ''; if (!spec) return 'ERR:error: usage: kubectl taint nodes NODE key=value:NoSchedule   (add - at the end of the key to remove)';
        if (spec.endsWith('-')) { const k = spec.slice(0, -1).split(/[=:]/)[0]; S.taints[n] = (S.taints[n] || []).filter(x => x.split(/[=:]/)[0] !== k); schedulePending(); emit(); return 'node/' + n + ' untainted'; }
        if (!/:(NoSchedule|PreferNoSchedule|NoExecute)$/.test(spec)) return 'ERR:error: invalid taint effect. Use key=value:NoSchedule';
        (S.taints[n] = S.taints[n] || []).push(spec); emit(); return 'node/' + n + ' tainted';
      }

      case 'top': {
        const r = res(rest); if (!r || !['pod', 'node'].includes(r.kind)) return 'ERR:error: usage: kubectl top pods|nodes';
        if (r.kind === 'node') return table(['NAME', 'CPU(cores)', 'CPU%', 'MEMORY(bytes)', 'MEMORY%'], S.nodes.map(n => { const c = 120 + S.pods.filter(p => p.node === n).length * 40; return [n, c + 'm', Math.round(c / 40) + '%', (900 + c) + 'Mi', Math.round((900 + c) / 160) + '%']; }));
        const ps = S.pods.filter(p => (f.all || p.ns === ns) && p.status === 'Running'); if (!ps.length) return 'ERR:No resources found in ' + ns + ' namespace.';
        return table(['NAME', 'CPU(cores)', 'MEMORY(bytes)'], ps.map(p => [p.name, (2 + Math.floor(Math.random() * 18)) + 'm', (8 + Math.floor(Math.random() * 40)) + 'Mi']));
      }

      case 'delete': {
        const r = res(rest);
        if (!r || !r.kind || !r.name) return 'ERR:error: usage: kubectl delete pod|deployment|service|namespace|job|hpa|sa|role|rolebinding NAME';
        if (r.kind === 'pod') {
          const p = getPod(r.name, ns); if (!p) return 'ERR:' + notFound('pod', r.name);
          S.pods.splice(S.pods.indexOf(p), 1);
          const d = p.owner && getDep(p.owner, ns); if (d) reconcile(d);
          emit(); return 'pod "' + r.name + '" deleted';
        }
        if (r.kind === 'deployment') {
          const d = getDep(r.name, ns); if (!d) return 'ERR:' + notFound('deployment', r.name);
          S.deps.splice(S.deps.indexOf(d), 1); S.pods = S.pods.filter(p => !(p.owner === d.name && p.ns === d.ns)); S.hpas = S.hpas.filter(h => !(h.target === d.name && h.ns === d.ns)); emit();
          return 'deployment.apps "' + r.name + '" deleted';
        }
        if (r.kind === 'service') {
          const s = getSvc(r.name, ns); if (!s) return 'ERR:' + notFound('service', r.name);
          S.svcs.splice(S.svcs.indexOf(s), 1); emit(); return 'service "' + r.name + '" deleted';
        }
        if (r.kind === 'job') {
          const j = getJob(r.name, ns); if (!j) return 'ERR:' + notFound('job', r.name);
          S.jobs.splice(S.jobs.indexOf(j), 1); S.pods = S.pods.filter(p => !(p.jobName === j.name && p.ns === j.ns)); emit(); return 'job.batch "' + r.name + '" deleted';
        }
        const coll = { hpa: ['hpas', 'horizontalpodautoscaler.autoscaling'], sa: ['sas', 'serviceaccount'], role: ['roles', 'role.rbac.authorization.k8s.io'], rolebinding: ['binds', 'rolebinding.rbac.authorization.k8s.io'] }[r.kind];
        if (coll) {
          const i = S[coll[0]].findIndex(x => x.name === r.name && x.ns === ns); if (i < 0) return 'ERR:' + notFound(r.kind, r.name);
          S[coll[0]].splice(i, 1); emit(); return coll[1] + ' "' + r.name + '" deleted';
        }
        if (r.kind === 'namespace') {
          if (!S.namespaces.includes(r.name) || ['default', 'kube-system'].includes(r.name)) return 'ERR:Error: namespace "' + r.name + '" cannot be deleted here';
          S.namespaces = S.namespaces.filter(n => n !== r.name);
          ['pods', 'deps', 'svcs', 'jobs', 'hpas', 'roles', 'binds', 'sas'].forEach(k => { S[k] = S[k].filter(x => x.ns !== r.name); }); emit();
          return 'namespace "' + r.name + '" deleted';
        }
        return 'ERR:error: cannot delete this resource type here';
      }

      case 'logs': {
        const p = getPod(rest[0], ns); if (!p) return 'ERR:' + notFound('pod', rest[0] || '');
        if (badImage(p.image)) return 'ERR:Error from server (BadRequest): container "' + (p.owner || p.name) + '" in pod "' + p.name + '" is waiting to start: image can\'t be pulled';
        if (!p.node) return 'ERR:Error from server (BadRequest): pod ' + p.name + ' is not scheduled yet, so it has no logs';
        if (crashImage(p.image)) return 'Starting app...\nconnecting to database at db:5432 ...\nFATAL: connection refused (is the database running?)\nexit status 1';
        if (p.jobName) return 'Starting batch task...\nprocessed 1000 records\ndone';
        return '/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh\n/docker-entrypoint.sh: Configuration complete; ready for start up\n10.244.1.1 - - "GET / HTTP/1.1" 200 615 "-" "curl/8.4.0"';
      }

      case 'apply': return 'ERR:The sandbox cannot read files. On a real cluster you would run kubectl apply -f file.yaml. Here, try: kubectl create deployment web --image=nginx --replicas=3';
      default: return 'ERR:error: unknown command "' + (verb || '') + '". Type help to see what this sandbox supports.';
    }
  }

  function mount(el, opts) {
    opts = opts || {};
    el.classList.add('term');
    el.innerHTML = '<div class="term-bar"><span class="dots"><i></i><i></i><i></i></span><span>kubectl sandbox (simulated)</span><button class="term-reset" type="button">Reset cluster</button></div>' +
      '<div class="term-body" tabindex="0" aria-live="polite"></div>' +
      '<form class="term-form"><span class="ps1">$</span><input autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="kubectl command" placeholder="type a kubectl command, or click a suggestion"></form>' +
      '<div class="term-suggest"></div>';
    const body = el.querySelector('.term-body'), input = el.querySelector('input'), sug = el.querySelector('.term-suggest');
    const hist = []; let hp = 0;
    const print = (txt, cls) => { const p = document.createElement('pre'); if (cls) p.className = cls; p.textContent = txt; body.appendChild(p); body.scrollTop = body.scrollHeight; };
    print('Simulated cluster ready: 3 nodes. Type help to see supported commands.', 'note');
    function run(cmd) {
      print('$ ' + cmd, 'in'); hist.push(cmd); hp = hist.length;
      const out = exec(cmd);
      if (out === '__clear__') { body.innerHTML = ''; return; }
      if (out.startsWith('ERR:')) print(out.slice(4), 'err'); else if (out) print(out);
    }
    el.querySelector('form').addEventListener('submit', e => { e.preventDefault(); const v = input.value; input.value = ''; run(v); });
    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowUp' && hist.length) { hp = Math.max(0, hp - 1); input.value = hist[hp]; e.preventDefault(); }
      if (e.key === 'ArrowDown' && hist.length) { hp = Math.min(hist.length, hp + 1); input.value = hist[hp] || ''; e.preventDefault(); }
    });
    el.querySelector('.term-reset').addEventListener('click', () => { S = fresh(); emit(); body.innerHTML = ''; print('Cluster reset to a clean state.', 'note'); });
    (opts.suggest || []).forEach(c => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = c;
      b.addEventListener('click', () => { if (/[<>]/.test(c)) { input.value = c; input.focus(); } else run(c); });
      sug.appendChild(b);
    });
    return { run };
  }

  function mountViz(el) {
    el.classList.add('viz');
    const chip = p => {
      const cls = 'vpod ' + (p.status === 'Running' ? (p.owner ? '' : 'solo') : p.status) + (p.seen ? '' : ' pop'); p.seen = true;
      return '<span class="' + cls + '" title="' + esc(p.ns + '/' + p.name + ' (' + p.image + ') ' + p.status) + '">' + esc(p.name) + '</span>';
    };
    function draw(s) {
      const nodes = s.nodes.map(n => {
        const pods = s.pods.filter(p => p.node === n).map(chip).join('');
        const tags = (s.cordoned.includes(n) ? ' · cordoned' : '') + ((s.taints[n] || []).length ? ' · tainted' : '');
        return '<div class="vnode' + (s.cordoned.includes(n) || (s.taints[n] || []).length ? ' off' : '') + '"><h4>' + esc(n.toUpperCase()) + esc(tags) + '</h4><div class="vpods">' + (pods || '<small style="color:var(--muted)">no pods</small>') + '</div></div>';
      }).join('');
      const un = s.pods.filter(p => !p.node);
      const unHtml = un.length ? '<div class="vnode off"><h4>UNSCHEDULED (no node fits)</h4><div class="vpods">' + un.map(chip).join('') + '</div></div>' : '';
      const svcs = s.svcs.map(v => '<span>svc/' + esc(v.name) + ' ' + esc(v.type) + ' :' + esc(v.ports) + '</span>').join('');
      el.innerHTML = '<div class="viz-head">Live cluster <span>' + s.pods.length + ' pod' + (s.pods.length === 1 ? '' : 's') + '</span></div><div class="viz-nodes">' + nodes + unHtml + '</div>' + (svcs ? '<div class="vsvc">' + svcs + '</div>' : '') +
        '<div class="viz-legend">green = Running · blue = standalone · amber = starting/pending · red = failing · grey = completed job</div>';
    }
    subs.add(draw); draw(S);
    return () => subs.delete(draw);
  }

  return { mount, mountViz, exec, reset: () => { S = fresh(); emit(); } };
})();
