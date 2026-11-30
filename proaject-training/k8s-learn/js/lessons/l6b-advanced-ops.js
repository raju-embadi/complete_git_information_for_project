/* Level 6 (Advanced), second half: troubleshooting, upgrades, GitOps, capstone. */

/* ---------- 605 Troubleshooting ---------- */
window.LESSONS.push({
  id: 'troubleshooting',
  level: 6,
  order: 605,
  title: 'The Troubleshooting Playbook',
  minutes: 18,
  analogy: 'A doctor does not guess. They follow the same routine every time: check the vital signs, ask where it hurts, read the chart, run a test. <b>Debugging Kubernetes works the same way.</b> You walk down a fixed ladder of commands, and each rung narrows the problem until the cause is obvious.',
  concept:
    '<p>Something is broken and the app is down. Panic leads to random commands. A <b>method</b> leads to an answer. Always go from the outside in:</p>' +
    '<ol><li><b>get</b>: what state is it in? <code>kubectl get pods</code> shows the <code>STATUS</code> column. That one word often names the problem.</li>' +
    '<li><b>describe</b>: why? <code>kubectl describe pod NAME</code> ends with an <b>Events</b> section, the cluster\'s own diary of what it tried and what failed.</li>' +
    '<li><b>events</b>: the wider view. <code>kubectl get events</code> shows recent events for many objects at once (add <code>--sort-by=.metadata.creationTimestamp</code> on a real cluster).</li>' +
    '<li><b>logs</b>: what did the app say? <code>kubectl logs NAME</code>. For a container that keeps crashing, add <code>--previous</code> to read the logs of the run <i>before</i> the latest restart.</li>' +
    '<li><b>exec / debug</b>: look inside. Open a shell in the container, or attach a temporary debug container.</li></ol>' +
    '<p>Most problems are found by rung 2. Rungs 4 and 5 are for when Kubernetes did its job but <i>your app</i> is unhappy.</p>' +
    '<h4>Symptom table</h4>' +
    '<table style="width:100%;border-collapse:collapse;font-size:.92em">' +
    '<tr><th style="text-align:left;border-bottom:1px solid var(--line);padding:6px">Symptom</th><th style="text-align:left;border-bottom:1px solid var(--line);padding:6px">Usual cause</th><th style="text-align:left;border-bottom:1px solid var(--line);padding:6px">Where to look / fix</th></tr>' +
    '<tr><td style="border-bottom:1px solid var(--line);padding:6px"><b>Pending</b></td><td style="border-bottom:1px solid var(--line);padding:6px">No node fits: not enough CPU/memory, taints the pod does not tolerate, cordoned nodes, unbound volume</td><td style="border-bottom:1px solid var(--line);padding:6px"><code>describe pod</code>, look for <code>FailedScheduling</code></td></tr>' +
    '<tr><td style="border-bottom:1px solid var(--line);padding:6px"><b>ErrImagePull / ImagePullBackOff</b></td><td style="border-bottom:1px solid var(--line);padding:6px">Wrong image name or tag, or a private registry without credentials (<code>imagePullSecrets</code>)</td><td style="border-bottom:1px solid var(--line);padding:6px">Events show the exact pull error; fix the image</td></tr>' +
    '<tr><td style="border-bottom:1px solid var(--line);padding:6px"><b>CrashLoopBackOff</b></td><td style="border-bottom:1px solid var(--line);padding:6px">The app starts and exits: bug, bad config, cannot reach a dependency</td><td style="border-bottom:1px solid var(--line);padding:6px"><code>logs --previous</code></td></tr>' +
    '<tr><td style="border-bottom:1px solid var(--line);padding:6px"><b>OOMKilled</b></td><td style="border-bottom:1px solid var(--line);padding:6px">The container used more memory than its limit and was killed</td><td style="border-bottom:1px solid var(--line);padding:6px"><code>describe pod</code>: Last State <code>Terminated, Reason: OOMKilled</code>. Raise the limit or fix the leak</td></tr>' +
    '<tr><td style="border-bottom:1px solid var(--line);padding:6px"><b>CreateContainerConfigError</b></td><td style="border-bottom:1px solid var(--line);padding:6px">The pod references a ConfigMap or Secret (or a key in it) that does not exist</td><td style="border-bottom:1px solid var(--line);padding:6px">Events name the missing object; create it</td></tr>' +
    '<tr><td style="border-bottom:1px solid var(--line);padding:6px"><b>Service has no endpoints</b></td><td style="border-bottom:1px solid var(--line);padding:6px">The Service <code>selector</code> does not match the pod labels, or pods are not Ready</td><td style="border-bottom:1px solid var(--line);padding:6px"><code>get endpoints NAME</code>, compare selector and labels</td></tr>' +
    '<tr><td style="border-bottom:1px solid var(--line);padding:6px"><b>Ingress 404 / 502</b></td><td style="border-bottom:1px solid var(--line);padding:6px">404: no rule matches the host/path. 502/503: the backend Service has no ready endpoints or wrong port</td><td style="border-bottom:1px solid var(--line);padding:6px"><code>describe ingress</code>, then check the Service as above</td></tr>' +
    '</table>' +
    '<div class="callout tip"><b>Work in order</b><p>A Service with no endpoints is often really a Pod problem, and an Ingress 502 is often really a Service problem. Fix the layer closest to the pod first, then move outward.</p></div>',
  diagram: [
    D.flow([
      { label: 'get pods', sub: 'read STATUS', kind: 'user', arrow: 'not clear?' },
      { label: 'describe', sub: 'read Events', kind: 'control', arrow: 'app issue?' },
      { label: 'logs', sub: 'add --previous', kind: 'pod', arrow: 'need inside?' },
      { label: 'exec / debug', sub: 'shell in pod', kind: 'node' }
    ], { caption: 'The ladder: stop at the first rung that explains the problem.' }),
    D.flow([
      { label: 'STATUS?', sub: 'from get pods', kind: 'user', arrow: 'Pending' },
      { label: 'Pending', sub: 'FailedScheduling', kind: 'control', arrow: 'ImagePull*' },
      { label: 'ImagePull*', sub: 'bad tag / auth', kind: 'store', arrow: 'CrashLoop*' },
      { label: 'CrashLoop*', sub: 'logs --previous', kind: 'pod', arrow: 'Running' },
      { label: 'Running', sub: 'check Service', kind: 'svc' }
    ], { caption: 'Decision tree: the STATUS word tells you which branch to follow. A Running pod that is still unreachable is a Service or Ingress problem.' })
  ],
  example: {
    title: 'Debugging the shop API, step by step',
    explain: '<p>The <code>api</code> pod is stuck. Here is the real-cluster ladder. The first four commands work in the sandbox below. The last three (<code>debug</code>, <code>exec</code>, <code>port-forward</code>) need a real cluster. Note: <code>exec</code> and <code>port-forward</code> need a <b>running</b> container, so they will not work on a pod in CrashLoopBackOff. For a crash-looping pod, make a debuggable copy with <code>kubectl debug --copy-to</code>; use <code>exec</code> and <code>port-forward</code> on a healthy pod.</p>',
    file: 'troubleshooting.sh',
    yaml:
`# A Service that selects pods with app=api.
# If the pods are labelled app=apii (a typo), the Service
# finds nothing and has no endpoints.
apiVersion: v1
kind: Service
metadata:
  name: api
spec:
  selector:
    app: api          # must match the pod labels exactly
  ports:
    - port: 8080
      targetPort: 8080  # must match the port the app listens on`,
    notes: [
      'A <b>selector mismatch</b> is silent: nothing errors, the Service simply has zero endpoints.',
      '<code>kubectl get endpoints api</code> prints <code>&lt;none&gt;</code> when that happens.',
      'Compare <code>kubectl get pods --show-labels</code> with the Service selector.'
    ],
    commands: [
      { cmd: 'kubectl get pods', output: 'NAME                   READY   STATUS             RESTARTS      AGE\napi-5c6d7b9f4-x2k8q    0/1     CrashLoopBackOff   5 (40s ago)   4m', note: 'Rung 1: STATUS names the problem.' },
      { cmd: 'kubectl describe pod api-5c6d7b9f4-x2k8q', output: '...\nEvents:\n  Type     Reason   Message\n  Warning  BackOff  Back-off restarting failed container', note: 'Rung 2: the Events diary.' },
      { cmd: 'kubectl logs api-5c6d7b9f4-x2k8q --previous', output: 'connecting to database at db:5432 ...\nFATAL: connection refused', note: 'Rung 4: --previous reads the crashed run, not the fresh restart.' },
      { cmd: 'kubectl get endpoints api', output: 'NAME   ENDPOINTS   AGE\napi    <none>       4m', note: 'No endpoints: selector mismatch or pods not Ready.' },
      { cmd: 'kubectl debug api-5c6d7b9f4-x2k8q -it --copy-to=api-debug --container=api -- sh', output: 'Defaulting debug container name to debugger-7xk2p.\nIf you don\'t see a command prompt, try pressing enter.\n/ #', note: 'Real cluster only. For a crash-looping pod: makes a copy named api-debug whose api container runs <code>sh</code> instead of the crashing app, so you can look around. Delete the copy afterwards.' },
      { cmd: 'kubectl exec -it web-7d9c6b8f5d-4xk2p -- sh', output: '/ # env | grep DB_\nDB_HOST=db', note: 'Real cluster only. Needs a shell inside the image and a running container, so use a healthy pod such as this web pod.' },
      { cmd: 'kubectl port-forward pod/web-7d9c6b8f5d-4xk2p 8080:80', output: 'Forwarding from 127.0.0.1:8080 -> 80\nForwarding from [::1]:8080 -> 80', note: 'Real cluster only. Needs a running pod. Test it from your laptop without an Ingress.' }
    ]
  },
  tryIt: [
    { task: 'Break it on purpose: deploy an image tag that does not exist:', cmd: 'kubectl create deployment web --image=nginx:badtag' },
    { task: 'Look at the status. Run it twice, a few seconds apart, and watch ErrImagePull turn into ImagePullBackOff:', cmd: 'kubectl get pods' },
    { task: 'Check again:', cmd: 'kubectl get pods' },
    { task: 'Rung 2: describe the pod and read the Events at the bottom:', cmd: 'kubectl describe pod <pod-name>' },
    { task: 'Fix it by setting a real tag (the container is named after the image, nginx):', cmd: 'kubectl set image deployment/web nginx=nginx:1.27' },
    { task: 'Confirm the new pods are healthy:', cmd: 'kubectl get pods' },
    { task: 'Clean up, then try a second failure: an app that crashes on start:', cmd: 'kubectl delete deployment web' },
    { task: 'Create the crashing app:', cmd: 'kubectl create deployment api --image=crashy:1' },
    { task: 'Wait a few seconds, then look at the status:', cmd: 'kubectl get pods' },
    { task: 'Read what the app said before dying:', cmd: 'kubectl logs <pod-name>' },
    { task: 'Clean up, then cause a Pending pod by cordoning every node:', cmd: 'kubectl delete deployment api' },
    { task: 'Cordon node-1:', cmd: 'kubectl cordon node-1' },
    { task: 'Cordon node-2:', cmd: 'kubectl cordon node-2' },
    { task: 'Cordon node-3:', cmd: 'kubectl cordon node-3' },
    { task: 'Ask for a pod. Nowhere can run it:', cmd: 'kubectl create deployment web --image=nginx' },
    { task: 'See STATUS Pending (and the UNSCHEDULED box in the live view):', cmd: 'kubectl get pods' },
    { task: 'Describe it and find the FailedScheduling event:', cmd: 'kubectl describe pod <pod-name>' },
    { task: 'Fix: make a node schedulable again, and the pod is placed:', cmd: 'kubectl uncordon node-1' },
    { task: 'Check that it is now starting or Running:', cmd: 'kubectl get pods' },
    { task: 'Put the other nodes back:', cmd: 'kubectl uncordon node-2' },
    { task: 'And the last one:', cmd: 'kubectl uncordon node-3' }
  ],
  tryNote: 'The sandbox simulates three failures: bad image tag, crash loop and Pending. (Do not run <code>kubectl logs</code> on the ImagePullBackOff pod: the container never started, so it only says it is waiting, which is itself the lesson. Logs are for pods that ran.) On a real cluster you would also use <code>kubectl logs --previous</code>, <code>kubectl get events --sort-by=.metadata.creationTimestamp</code>, <code>kubectl exec</code>, <code>kubectl debug</code> and <code>kubectl port-forward</code>. The sandbox has no OOMKilled, Secrets, Ingress or endpoints to practise on, so those rows of the table are reading only. Real error messages differ in wording between container runtimes.',
  mistakes: [
    'Jumping straight to <code>kubectl delete pod</code> to "try again". A Deployment just recreates the same broken pod. Read the Events first.',
    'Reading <code>kubectl logs</code> of a crash-looping pod without <code>--previous</code> and seeing an empty or fresh log. The useful lines are from the run that died.',
    'Forgetting the namespace. <code>kubectl get pods</code> only looks at the current context\'s namespace (usually <code>default</code>). Use <code>-n NAME</code> or <code>-A</code> before concluding "nothing is there".'
  ],
  quiz: [
    { q: 'A pod shows ImagePullBackOff. Which command shows the exact pull error?', options: ['kubectl logs NAME', 'kubectl describe pod NAME (the Events section)', 'kubectl scale deployment NAME --replicas=0', 'kubectl top pods'], answer: 1, why: 'The container never started, so there are no app logs. The Events section records the failed pull and the reason.' },
    { q: 'A container crashes every few seconds. How do you read the output of the run that crashed?', options: ['kubectl logs NAME --previous', 'kubectl get pods -o wide', 'kubectl cordon NAME', 'kubectl rollout undo NAME'], answer: 0, why: '--previous returns logs from the earlier terminated container instance, which holds the real error.' },
    { q: 'A Service exists but traffic never arrives and endpoints are empty. What is the most likely cause?', options: ['The cluster has too many nodes', 'The Service selector does not match the pod labels (or pods are not Ready)', 'The image is too large', 'kubectl is out of date'], answer: 1, why: 'A Service builds its endpoint list from pods whose labels match its selector and that are Ready. No match, no endpoints.' }
  ],
  docs: [
    { label: 'Debug Pods', url: 'https://kubernetes.io/docs/tasks/debug/debug-application/debug-pods/' },
    { label: 'Debug Services', url: 'https://kubernetes.io/docs/tasks/debug/debug-application/debug-service/' },
    { label: 'kubectl quick reference', url: 'https://kubernetes.io/docs/reference/kubectl/quick-reference/' }
  ]
});

/* ---------- 606 Upgrades ---------- */
window.LESSONS.push({
  id: 'upgrades',
  level: 6,
  order: 606,
  title: 'Upgrading Safely',
  minutes: 14,
  analogy: 'Renovating a busy hotel. You do not close the whole building. You empty one floor, repaint it, reopen it, then move to the next. Guests keep getting rooms the whole time. <b>A safe cluster upgrade works floor by floor.</b>',
  concept:
    '<p>Kubernetes ships a new <b>minor version</b> (for example 1.30 to 1.31) about three times a year, and each version gets security fixes for a limited time. Staying current is part of running a cluster. The goal is an upgrade your users never notice.</p>' +
    '<h4>The rules</h4>' +
    '<ul><li><b>Version skew policy.</b> Components may differ in version, but only within limits. The API server is the reference: the kubelet on nodes may be older than it by a few minors, never newer, and <code>kubectl</code> may be one minor newer or older. Check the exact numbers on the official skew page for your version.</li>' +
    '<li><b>Control plane first, then nodes.</b> Never upgrade a node ahead of the control plane.</li>' +
    '<li><b>One minor version at a time.</b> 1.29 to 1.30 to 1.31. Skipping minors is not supported.</li>' +
    '<li><b>Read before you act.</b> Release notes and the deprecation guide list removed APIs. If your manifests use a removed <code>apiVersion</code>, they will stop working after the upgrade.</li>' +
    '<li><b>Back up etcd</b> (the cluster database) on clusters you run yourself, and keep your manifests in Git.</li>' +
    '<li><b>Managed services</b> (EKS, AKS, GKE and similar) upgrade the control plane with a button or one command. <i>You</i> still upgrade the node pools and check your workloads. Look up your provider\'s docs for the exact steps.</li></ul>' +
    '<h4>Upgrading a node without downtime</h4>' +
    '<p>For each node: <b>cordon</b> (no new pods), <b>drain</b> (politely evict the running pods so they restart on other nodes), upgrade the node, <b>uncordon</b> (accept pods again). Repeat for the next node. Deployments recreate the evicted pods elsewhere, so the app stays up if you run more than one replica.</p>' +
    '<p>A <b>PodDisruptionBudget (PDB)</b> protects you during drains. It says "never let fewer than N pods of this app be available". If a drain would break that promise, it waits instead of evicting.</p>' +
    '<div class="callout warn"><b>One replica means downtime</b><p>Draining a node that holds the only copy of an app stops that app until it restarts elsewhere. Run at least 2 replicas of anything important, spread across nodes.</p></div>',
  diagram: [
    D.flow([
      { label: 'Cordon', sub: 'no new pods', kind: 'control', arrow: 'evict' },
      { label: 'Drain', sub: 'pods move away', kind: 'pod', arrow: 'patch' },
      { label: 'Upgrade node', sub: 'kubelet + OS', kind: 'node', arrow: 'ready' },
      { label: 'Uncordon', sub: 'accepts pods', kind: 'control', arrow: 'repeat' },
      { label: 'Next node', sub: 'same loop', kind: 'node' }
    ], { caption: 'The rolling node upgrade loop. Only one node is out of service at a time.' }),
    D.nest({
      title: 'Order of an upgrade',
      groups: [
        { title: '1. Control plane', kind: 'control', items: [
          { label: 'API server', sub: 'upgrade first', kind: 'control' },
          { label: 'etcd backup', sub: 'taken before', kind: 'store' }
        ] },
        { title: '2. Worker nodes', kind: 'node', items: [
          { label: 'node-1', sub: 'drain, upgrade', kind: 'node' },
          { label: 'node-2', sub: 'then this one', kind: 'node' },
          { label: 'node-3', sub: 'then this one', kind: 'node' }
        ] }
      ],
      caption: 'Control plane first, then the nodes one by one. Nodes never run a newer version than the API server.'
    })
  ],
  example: {
    title: 'A PodDisruptionBudget for the shop web tier',
    explain: '<p>This PDB says: while <code>web</code> pods are being evicted voluntarily (a drain, an upgrade), keep at least 2 available. With 3 replicas, only one may be down at a time.</p>',
    file: 'web-pdb.yaml',
    yaml:
`apiVersion: policy/v1        # the stable PDB API
kind: PodDisruptionBudget
metadata:
  name: web-pdb
spec:
  minAvailable: 2            # keep at least 2 pods up during drains
  selector:
    matchLabels:
      app: web               # which pods this budget protects`,
    notes: [
      '<code>minAvailable: 2</code> can also be written as a percentage, or you can use <code>maxUnavailable: 1</code> instead (use one or the other).',
      'A PDB only covers <b>voluntary</b> disruptions (drains, upgrades). A node that crashes is not stopped by it.',
      'A PDB that demands all pods stay up (<code>minAvailable</code> equal to replicas) can block a drain forever. Leave room for one pod to move.'
    ],
    commands: [
      { cmd: 'kubectl apply -f web-pdb.yaml', output: 'poddisruptionbudget.policy/web-pdb created' },
      { cmd: 'kubectl get pdb', output: 'NAME      MIN AVAILABLE   MAX UNAVAILABLE   ALLOWED DISRUPTIONS   AGE\nweb-pdb   2               N/A               1                     8s', note: 'ALLOWED DISRUPTIONS 1: one pod may be evicted right now.' },
      { cmd: 'kubectl drain node-2 --ignore-daemonsets --delete-emptydir-data', output: 'node/node-2 cordoned\nWarning: ignoring DaemonSet-managed Pods: kube-system/kube-proxy-9bq7d\nevicting pod default/web-7d9c6b8f5d-4xk2p\npod/web-7d9c6b8f5d-4xk2p evicted\nnode/node-2 drained', note: 'Real clusters usually need these two flags because of system DaemonSets and temporary volumes. The sandbox drain needs no flags.' },
      { cmd: 'kubectl uncordon node-2', output: 'node/node-2 uncordoned' }
    ]
  },
  tryIt: [
    { task: 'Run 3 copies of the web app:', cmd: 'kubectl create deployment web --image=nginx --replicas=3' },
    { task: 'See which node each pod landed on:', cmd: 'kubectl get pods -o wide' },
    { task: 'Step 1 of the loop: cordon node-2 (no new pods):', cmd: 'kubectl cordon node-2' },
    { task: 'Step 2: drain it. Its pods are evicted and recreated elsewhere:', cmd: 'kubectl drain node-2' },
    { task: 'Check the NODE column. All 3 pods are alive on other nodes:', cmd: 'kubectl get pods -o wide' },
    { task: 'Pretend the node is upgraded. Let it take pods again:', cmd: 'kubectl uncordon node-2' },
    { task: 'The node is Ready and schedulable again:', cmd: 'kubectl get nodes' }
  ],
  tryNote: 'The sandbox has no PodDisruptionBudgets and no real node upgrade, so it only simulates cordon, drain and uncordon. It also does not enforce a PDB or wait for the new pods, and a real drain may need flags such as <code>--ignore-daemonsets</code>. On a real cluster, follow your distribution\'s upgrade guide (for kubeadm clusters, <code>kubeadm upgrade plan</code> and <code>kubeadm upgrade apply</code> on the first control-plane node, and <code>kubeadm upgrade node</code> on the other nodes) and the official version skew page.',
  mistakes: [
    'Upgrading nodes before the control plane, or jumping over a minor version. Both break the skew rules.',
    'Skipping the deprecation guide. A removed API version in your manifests turns a quiet upgrade into a failed deploy.',
    'Draining with a single replica or a too-strict PDB. Either you cause downtime or the drain hangs. Run 2+ replicas and leave room in the budget.'
  ],
  quiz: [
    { q: 'In what order do you upgrade a self-managed cluster?', options: ['Worker nodes first, then the control plane', 'Control plane first, then worker nodes one at a time', 'All nodes at once', 'Any order works'], answer: 1, why: 'Nodes must never be newer than the API server, so the control plane goes first. Nodes follow one by one so the app keeps capacity.' },
    { q: 'What does a PodDisruptionBudget protect against?', options: ['Node hardware failure', 'Too many pods being voluntarily evicted at once, for example during a drain', 'Bad image tags', 'Memory leaks'], answer: 1, why: 'A PDB limits voluntary disruptions. If a drain would leave fewer pods than allowed, it waits.' },
    { q: 'Your cluster is on 1.29 and you want 1.31. What is the supported path?', options: ['Jump straight to 1.31', 'Upgrade to 1.30, then to 1.31', 'Reinstall the nodes only', 'Skip the control plane'], answer: 1, why: 'Kubernetes supports upgrading one minor version at a time. Read the release notes at each step.' }
  ],
  docs: [
    { label: 'Version skew policy', url: 'https://kubernetes.io/releases/version-skew-policy/' },
    { label: 'Safely drain a node', url: 'https://kubernetes.io/docs/tasks/administer-cluster/safely-drain-node/' },
    { label: 'Disruptions and PodDisruptionBudgets', url: 'https://kubernetes.io/docs/concepts/workloads/pods/disruptions/' }
  ]
});

/* ---------- 607 GitOps and CI/CD ---------- */
window.LESSONS.push({
  id: 'gitops-cicd',
  level: 6,
  order: 607,
  title: 'CI/CD and GitOps',
  minutes: 15,
  analogy: 'A restaurant with a master recipe book. Cooks never improvise at the stove. To change a dish, someone edits the recipe book, the change is reviewed, and a manager in the kitchen notices the new recipe and makes the kitchen match it. <b>Git is the recipe book. The in-cluster agent is the manager.</b>',
  concept:
    '<p>Typing <code>kubectl apply</code> on your laptop does not scale. Who changed production? What was running last Tuesday? Automation answers both.</p>' +
    '<ul><li><b>CI (Continuous Integration)</b>: on every change, automatically build the code, run tests, build a container image and push it to a registry.</li>' +
    '<li><b>CD (Continuous Delivery/Deployment)</b>: automatically roll that new image out to an environment.</li></ul>' +
    '<h4>Two ways to deploy</h4>' +
    '<ul><li><b>Push</b>: the CI pipeline runs <code>kubectl apply</code> against the cluster. Simple, but the pipeline needs powerful cluster credentials, and nobody notices if someone later changes the cluster by hand.</li>' +
    '<li><b>Pull (GitOps)</b>: <b>Git is the single source of truth</b> for what should run. An agent <i>inside</i> the cluster (such as <b>Argo CD</b> or <b>Flux</b>) watches a Git repo and keeps the cluster equal to it. Cluster credentials never leave the cluster.</li></ul>' +
    '<p>This is the same desired-state loop you met in lesson one, now with Git as the place you write the wish.</p>' +
    '<h4>What GitOps gives you</h4>' +
    '<ul><li><b>Audit trail</b>: every change is a commit and a reviewed pull request.</li>' +
    '<li><b>Drift detection</b>: if someone edits the cluster by hand, the agent notices the difference from Git and reports it or reverts it (self-heal).</li>' +
    '<li><b>Easy rollback</b>: revert the commit.</li>' +
    '<li><b>Promotion across environments</b>: dev, staging and production are folders or branches in a manifests repo. Promoting means merging a change (often just a new image tag) from one to the next.</li></ul>' +
    '<h4>Secrets in GitOps</h4>' +
    '<p>You must never commit plain Secrets to Git (base64 is not encryption). Two common answers: <b>sealed secrets</b> (commit an encrypted form only the cluster can decrypt) or an <b>external secrets</b> operator (Git holds a reference, the real value lives in a vault such as a cloud secret manager).</p>' +
    '<div class="callout tip"><b>Two repos is common</b><p>One repo for the app source code (CI builds from it) and one for the deployment manifests (the GitOps agent watches it). CI ends by updating the image tag in the manifests repo.</p></div>',
  diagram: [
    D.flow([
      { label: 'Developer', sub: 'opens a PR', kind: 'user', arrow: 'merge' },
      { label: 'CI', sub: 'build + test', kind: 'control', arrow: 'push image' },
      { label: 'Registry', sub: 'shop/web:1.4.2', kind: 'store', arrow: 'bump tag' },
      { label: 'Manifests repo', sub: 'desired state', kind: 'store', arrow: 'pulled by' },
      { label: 'Argo CD / Flux', sub: 'in the cluster', kind: 'node' }
    ], { caption: 'End to end: code change to running pods. The last arrow is a pull from inside the cluster, so CI never holds cluster credentials.' }),
    D.flow([
      { label: 'Git', sub: 'desired state', kind: 'store', arrow: 'compare' },
      { label: 'GitOps agent', sub: 'reconcile loop', kind: 'control', arrow: 'apply diff' },
      { label: 'Cluster', sub: 'actual state', kind: 'node', arrow: 'drift?' },
      { label: 'Agent', sub: 'reports or heals', kind: 'control' }
    ], { caption: 'The reconcile loop. Drift (a manual change) is found by comparing the cluster to Git.' })
  ],
  example: {
    title: 'An Argo CD Application and a minimal CI job',
    explain: '<p>First, an Argo CD <b>Application</b>: it says "keep the cluster\'s <code>shop</code> namespace equal to the <code>apps/shop</code> folder of this repo". Argo CD installs a custom resource type (a CRD) for this. Then a small GitHub Actions workflow that builds and pushes an image. Registry names and secrets are placeholders.</p>',
    file: 'shop-application.yaml',
    yaml:
`# 1) Argo CD Application (applied in the argocd namespace)
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: shop
  namespace: argocd
spec:
  project: default
  source:
    repoURL: https://git.example.com/shop/manifests.git   # placeholder repo
    targetRevision: main
    path: apps/shop                  # folder of manifests to deploy
  destination:
    server: https://kubernetes.default.svc   # this same cluster
    namespace: shop
  syncPolicy:
    automated:
      prune: true                    # delete what was removed from Git
      selfHeal: true                 # undo manual changes (drift)
    syncOptions:
      - CreateNamespace=true         # create the shop namespace if missing
---
# 2) .github/workflows/build.yaml  (CI: build and push the image)
name: build
on:
  push:
    branches: [main]
jobs:
  image:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Log in to the registry
        run: echo "\${{ secrets.REGISTRY_TOKEN }}" | docker login registry.example.com -u ci-bot --password-stdin
      - name: Build and push
        run: |
          docker build -t registry.example.com/shop/web:\${{ github.sha }} .
          docker push registry.example.com/shop/web:\${{ github.sha }}`,
    notes: [
      '<code>repoURL</code>, <code>path</code> and <code>targetRevision</code> tell Argo CD <i>where in Git</i> the desired state lives.',
      '<code>automated</code> sync makes Argo CD apply changes without a click. <code>selfHeal</code> reverts manual edits, <code>prune</code> removes deleted objects.',
      '<code>${{ secrets.REGISTRY_TOKEN }}</code> is a reference to a secret stored in the CI system. The token itself is never written in the file.',
      'Tagging with the commit SHA gives every image a unique, traceable tag. Avoid <code>latest</code> in deployments.'
    ],
    commands: [
      { cmd: 'kubectl apply -f shop-application.yaml', output: 'application.argoproj.io/shop created', note: 'Requires Argo CD installed in the cluster.' },
      { cmd: 'kubectl get applications -n argocd', output: 'NAME   SYNC STATUS   HEALTH STATUS\nshop   Synced        Healthy', note: 'Synced means the cluster matches Git. OutOfSync means drift or a new commit.' },
      { cmd: 'git revert HEAD && git push', output: '[main 4f2a1c9] Revert "web: bump image to 1.4.2"', note: 'Rollback in GitOps is a Git operation. The agent applies the old state.' }
    ]
  },
  tryIt: [
    { task: 'Commit 1 in "Git": the manifests say web, version 1.26, 2 replicas. The agent applies it:', cmd: 'kubectl create deployment web --image=nginx:1.26 --replicas=2' },
    { task: 'See the cluster match the wish:', cmd: 'kubectl get pods' },
    { task: 'Commit 2: someone changes replicas to 4 in Git. The agent reconciles:', cmd: 'kubectl scale deployment web --replicas=4' },
    { task: 'Commit 3: the manifests bump the image tag (container is named nginx):', cmd: 'kubectl set image deployment/web nginx=nginx:1.27' },
    { task: 'Watch the rollout settle:', cmd: 'kubectl rollout status deployment/web' },
    { task: 'Commit 4 is a mistake: a bad tag gets merged. The cluster dutifully applies it:', cmd: 'kubectl set image deployment/web nginx=nginx:badtag' },
    { task: 'The pods fail to pull. Your monitoring would alert here:', cmd: 'kubectl get pods' },
    { task: 'Revert the commit. In GitOps the agent re-applies the previous state; here we use rollout undo:', cmd: 'kubectl rollout undo deployment/web' },
    { task: 'See the revision history:', cmd: 'kubectl rollout history deployment/web' },
    { task: 'The pods are healthy again:', cmd: 'kubectl get pods' }
  ],
  tryNote: 'Honest limits: the sandbox has no Git, no Argo CD or Flux, and cannot read files. The kubectl commands above are <i>what the agent would do for you</i> each time the desired state changes. A real GitOps agent also runs on a timer or a webhook, and compares complete manifests, not just replicas and image. The sandbox cannot show drift detection or sealed secrets. Check the Argo CD or Flux docs for the install steps; their examples here are placeholders and must be adapted.',
  mistakes: [
    'Using GitOps but still hand-editing the cluster. With self-heal on, the change is reverted. With it off, the cluster silently drifts from Git.',
    'Committing a real Secret (even base64) to the repo. Use sealed secrets or an external secrets operator, and rotate anything that leaked.',
    'Deploying the <code>latest</code> tag. Nothing in Git changes when the image changes, so you lose the audit trail and cannot roll back reliably. Use unique tags.'
  ],
  quiz: [
    { q: 'What makes a deployment "GitOps"?', options: ['It uses Git to store the app source code only', 'Git is the source of truth and an in-cluster agent pulls and reconciles the cluster to it', 'A developer runs kubectl apply from a laptop', 'It never uses containers'], answer: 1, why: 'GitOps means the desired state lives in Git and an agent continuously makes the cluster match it.' },
    { q: 'A teammate scales a Deployment by hand in production. With Argo CD selfHeal on, what happens?', options: ['Nothing, it keeps the manual value', 'The cluster is detected as drifted and set back to what Git says', 'Argo CD deletes the repo', 'The pod count doubles'], answer: 1, why: 'Drift is the gap between Git and the cluster. Self-heal reconciles it back to Git.' },
    { q: 'Why is "pull" often preferred to "push" deployment?', options: ['It is always faster', 'Cluster credentials stay inside the cluster instead of living in the CI system', 'It does not need Git', 'It removes the need for images'], answer: 1, why: 'In pull mode the agent inside the cluster reads Git. The pipeline needs no powerful cluster access, which shrinks the attack surface.' }
  ],
  docs: [
    { label: 'Deployments', url: 'https://kubernetes.io/docs/concepts/workloads/controllers/deployment/' },
    { label: 'Secrets', url: 'https://kubernetes.io/docs/concepts/configuration/secret/' },
    { label: 'Custom resources (how Argo CD adds Application)', url: 'https://kubernetes.io/docs/concepts/extend-kubernetes/api-extension/custom-resources/' }
  ]
});

/* ---------- 608 Capstone ---------- */
window.LESSONS.push({
  id: 'capstone-next-steps',
  level: 6,
  order: 608,
  title: 'Capstone and Next Steps',
  minutes: 20,
  analogy: 'A driving test after the lessons. You already practised each skill alone: steering, braking, parking. The capstone asks you to drive a whole route using all of them together. <b>Then you keep driving to get good.</b>',
  concept:
    '<p>You have come a long way. Here is the whole course on one map.</p>' +
    '<table style="width:100%;border-collapse:collapse;font-size:.92em">' +
    '<tr><th style="text-align:left;border-bottom:1px solid var(--line);padding:6px">Level</th><th style="text-align:left;border-bottom:1px solid var(--line);padding:6px">Theme</th><th style="text-align:left;border-bottom:1px solid var(--line);padding:6px">You can now</th></tr>' +
    '<tr><td style="border-bottom:1px solid var(--line);padding:6px">0</td><td style="border-bottom:1px solid var(--line);padding:6px">Foundations</td><td style="border-bottom:1px solid var(--line);padding:6px">Explain containers, the cluster and the control loop</td></tr>' +
    '<tr><td style="border-bottom:1px solid var(--line);padding:6px">1</td><td style="border-bottom:1px solid var(--line);padding:6px">Core objects</td><td style="border-bottom:1px solid var(--line);padding:6px">Run Pods, Deployments, labels, namespaces</td></tr>' +
    '<tr><td style="border-bottom:1px solid var(--line);padding:6px">2</td><td style="border-bottom:1px solid var(--line);padding:6px">Networking</td><td style="border-bottom:1px solid var(--line);padding:6px">Expose apps with Services, Ingress, network policies</td></tr>' +
    '<tr><td style="border-bottom:1px solid var(--line);padding:6px">3</td><td style="border-bottom:1px solid var(--line);padding:6px">Config and storage</td><td style="border-bottom:1px solid var(--line);padding:6px">Use ConfigMaps, Secrets, volumes, persistent storage</td></tr>' +
    '<tr><td style="border-bottom:1px solid var(--line);padding:6px">4</td><td style="border-bottom:1px solid var(--line);padding:6px">Workloads and ops</td><td style="border-bottom:1px solid var(--line);padding:6px">Run jobs, DaemonSets, probes, resource limits, autoscaling and scheduling</td></tr>' +
    '<tr><td style="border-bottom:1px solid var(--line);padding:6px">5</td><td style="border-bottom:1px solid var(--line);padding:6px">Security and access</td><td style="border-bottom:1px solid var(--line);padding:6px">Secure with RBAC, service accounts and pod security</td></tr>' +
    '<tr><td style="border-bottom:1px solid var(--line);padding:6px">6</td><td style="border-bottom:1px solid var(--line);padding:6px">Advanced</td><td style="border-bottom:1px solid var(--line);padding:6px">Package with Helm and Kustomize, extend with CRDs and operators, observe, troubleshoot, upgrade, automate with GitOps</td></tr>' +
    '</table>' +
    '<p>Level 6 is summarised by theme here. Use the sidebar to revisit any lesson.</p>' +
    '<h4>Final self-assessment</h4>' +
    '<p>Can you do each of these without looking? If not, revisit that lesson.</p>' +
    '<ul><li>Explain desired state and the control loop in one sentence.</li>' +
    '<li>Say how a Deployment, ReplicaSet and Pod relate.</li>' +
    '<li>Expose an app with a Service and say which type you need.</li>' +
    '<li>Explain why a Secret is not encrypted by default.</li>' +
    '<li>Roll out, watch, and roll back an update.</li>' +
    '<li>Walk the troubleshooting ladder from a Pod status.</li>' +
    '<li>Give a service account only the access it needs and verify it.</li>' +
    '<li>Drain a node without taking the app down.</li>' +
    '<li>Describe push versus pull deployment.</li></ul>' +
    '<h4>Where to go next</h4>' +
    '<ul><li><b>Practise on a real cluster.</b> Install <b>kind</b> or <b>minikube</b> on your laptop. Both run a small real cluster locally for free. Rebuild the capstone below with real YAML and <code>kubectl apply -f</code>.</li>' +
    '<li><b>Read the official docs.</b> They are the source of truth, and the tutorials are good. Make a habit of <code>kubectl explain pod.spec</code> to read field docs from the terminal.</li>' +
    '<li><b>Certifications</b> from the Linux Foundation and CNCF are hands-on, command-line exams: <b>CKAD</b> (application developer), <b>CKA</b> (administrator) and <b>CKS</b> (security specialist). Check the Linux Foundation site for the current curriculum, price and rules, since these change between versions.</li>' +
    '<li><b>Topics to explore later</b>: service mesh (such as Istio or Linkerd), the Gateway API (the newer successor to Ingress), multi-cluster setups, cost management and autoscaling nodes, and Helm and Kustomize for packaging manifests.</li></ul>' +
    '<div class="callout tip"><b>The best learning is breaking things</b><p>Run a cluster, deploy something real, break it on purpose, and fix it with the playbook. Repetition builds the muscle memory.</p></div>',
  diagram: [
    D.flow([
      { label: 'Foundations', sub: 'L0 containers', kind: 'user', arrow: 'run' },
      { label: 'Core + Net', sub: 'L1 - L2', kind: 'pod', arrow: 'configure' },
      { label: 'Config + Ops', sub: 'L3 - L4', kind: 'store', arrow: 'secure' },
      { label: 'Security', sub: 'L5 RBAC, pod sec', kind: 'control', arrow: 'ship' },
      { label: 'Advanced', sub: 'L6 Helm, GitOps', kind: 'pod' }
    ], { caption: 'The learning path. Each stage builds on the one before it.' }),
    D.nest({
      title: 'The capstone: namespace "shop"',
      groups: [
        { title: 'Namespace: shop', kind: 'svc', items: [
          { label: 'web x3', sub: 'Deployment + NodePort', kind: 'pod' },
          { label: 'api x2', sub: 'Deployment', kind: 'pod' },
          { label: 'HPA', sub: 'autoscale web', kind: 'control' },
          { label: 'shop-reader', sub: 'read-only RBAC', kind: 'store' }
        ] }
      ],
      caption: 'Everything you build in the exercise below lives inside one namespace.'
    })
  ],
  example: {
    title: 'The capstone in real YAML: a read-only role',
    explain: '<p>Here is the RBAC piece of the capstone as you would write it on a real cluster. The sandbox creates the same objects with <code>create role</code> and <code>create rolebinding</code>.</p>',
    file: 'shop-rbac.yaml',
    yaml:
`apiVersion: v1
kind: ServiceAccount
metadata:
  name: shop-reader
  namespace: shop
---
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: pod-reader
  namespace: shop
rules:
  - apiGroups: [""]            # "" means the core API group
    resources: ["pods"]
    verbs: ["get", "list"]     # read-only: no create, no delete
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: read-pods
  namespace: shop
subjects:
  - kind: ServiceAccount
    name: shop-reader
    namespace: shop
roleRef:
  kind: Role
  name: pod-reader
  apiGroup: rbac.authorization.k8s.io`,
    notes: [
      'A <b>Role</b> lists what is allowed. A <b>RoleBinding</b> says who gets it. Both live in one namespace.',
      'RBAC is allow-only. Anything not listed is denied, so there is no need to write deny rules.',
      'Always verify with <code>kubectl auth can-i</code>, as the exercise does.'
    ],
    commands: [
      { cmd: 'kubectl auth can-i list pods --as=system:serviceaccount:shop:shop-reader -n shop', output: 'yes', note: 'The Role grants list on pods.' },
      { cmd: 'kubectl auth can-i delete pods --as=system:serviceaccount:shop:shop-reader -n shop', output: 'no', note: 'Delete was never granted.' }
    ]
  },
  tryIt: [
    { task: 'Step 1: create the namespace:', cmd: 'kubectl create namespace shop' },
    { task: 'Step 2: web tier, 3 replicas:', cmd: 'kubectl create deployment web --image=nginx:1.26 --replicas=3 -n shop' },
    { task: 'Step 3: api tier, 2 replicas:', cmd: 'kubectl create deployment api --image=nginx:1.26 --replicas=2 -n shop' },
    { task: 'Step 4: expose the web tier:', cmd: 'kubectl expose deployment web --port=80 --type=NodePort -n shop' },
    { task: 'Step 5: autoscale web (the sandbox sends no load, so the count will not change on its own):', cmd: 'kubectl autoscale deployment web --min=3 --max=6 --cpu-percent=70 -n shop' },
    { task: 'Step 6: roll out a bad image:', cmd: 'kubectl set image deployment/web nginx=nginx:badtag -n shop' },
    { task: 'Step 7: diagnose. Run it twice and watch the status:', cmd: 'kubectl get pods -n shop' },
    { task: 'Step 8: roll back to the last good revision:', cmd: 'kubectl rollout undo deployment/web -n shop' },
    { task: 'Step 9: create a service account:', cmd: 'kubectl create serviceaccount shop-reader -n shop' },
    { task: 'Step 10: a role that can only get and list pods:', cmd: 'kubectl create role pod-reader --verb=get,list --resource=pods -n shop' },
    { task: 'Step 11: bind the role to the service account:', cmd: 'kubectl create rolebinding read-pods --role=pod-reader --serviceaccount=shop:shop-reader -n shop' },
    { task: 'Step 12: verify it can list pods (expect yes):', cmd: 'kubectl auth can-i list pods --as=system:serviceaccount:shop:shop-reader -n shop' },
    { task: 'Step 13: verify it cannot delete pods (expect no):', cmd: 'kubectl auth can-i delete pods --as=system:serviceaccount:shop:shop-reader -n shop' },
    { task: 'Step 14: drain node-3 for maintenance:', cmd: 'kubectl drain node-3' },
    { task: 'Step 15: all pods are still running elsewhere:', cmd: 'kubectl get pods -n shop -o wide' },
    { task: 'Step 16: finish maintenance and bring the node back:', cmd: 'kubectl uncordon node-3' }
  ],
  tryNote: 'Everything above is real kubectl behaviour, simulated. Differences on a real cluster: you would write each object in YAML and run <code>kubectl apply -f</code>, the autoscaler needs the metrics server and CPU <i>requests</i> on the pods (the sandbox does not model these), and the sandbox does not check RBAC for anything except <code>auth can-i</code>. A real drain may need <code>--ignore-daemonsets</code>. Exam details change over time, so confirm formats and topics on the Linux Foundation website before you book.',
  mistakes: [
    'Reading the lessons without a cluster. Kubernetes is learned by doing. Install kind or minikube and repeat the capstone with real YAML.',
    'Studying for a certification only by memorising commands. The exams are practical, so practise solving tasks with the official docs open, as the rules allow. Verify the current rules yourself.',
    'Adding every new tool (mesh, operators, multi-cluster) before the basics are solid. Master workloads, Services, config, RBAC and troubleshooting first.'
  ],
  quiz: [
    { q: 'You rolled out a bad image and pods show ImagePullBackOff. What is the quickest safe recovery?', options: ['Delete the namespace', 'kubectl rollout undo deployment/NAME', 'Cordon every node', 'Scale to 0 forever'], answer: 1, why: 'Rollout undo returns the Deployment to its previous working revision, and the Deployment keeps old pods running while the new ones fail.' },
    { q: 'Which is the best place to practise the capstone with real YAML for free?', options: ['A production cluster', 'A local cluster created with kind or minikube', 'Only a text editor', 'Nowhere, the sandbox is enough'], answer: 1, why: 'A local cluster is safe to break and behaves like a real one. The sandbox cannot apply files.' },
    { q: 'A service account has a Role allowing get and list on pods. Can it delete pods?', options: ['Yes, any pod access includes delete', 'No, RBAC is allow-only and delete was not granted', 'Only in the default namespace', 'Only if it is bound twice'], answer: 1, why: 'RBAC denies everything that is not explicitly allowed. Verify with kubectl auth can-i.' }
  ],
  docs: [
    { label: 'Kubernetes tutorials', url: 'https://kubernetes.io/docs/tutorials/' },
    { label: 'Install tools (kubectl, kind, minikube)', url: 'https://kubernetes.io/docs/tasks/tools/' },
    { label: 'Using RBAC authorization', url: 'https://kubernetes.io/docs/reference/access-authn-authz/rbac/' }
  ]
});
