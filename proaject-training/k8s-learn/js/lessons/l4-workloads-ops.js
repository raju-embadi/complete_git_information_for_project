/* Level 4: Workloads & Ops. Jobs, DaemonSets, probes, resources, autoscaling, scheduling. */

/* ---------- 401: Jobs and CronJobs ---------- */
window.LESSONS.push({
  id: 'jobs-cronjobs',
  level: 4,
  order: 401,
  title: 'Jobs and CronJobs',
  minutes: 10,
  analogy: 'A Deployment is a shop assistant who stands at the counter all day. A <b>Job</b> is a courier you hire for one delivery: they do the task, finish, and go home. A <b>CronJob</b> is a standing order: "send a courier every night at 2 a.m."',
  concept:
    '<p>So far every workload you met is <b>always-on</b>: a web server should run forever, and Kubernetes restarts it if it stops. But some work has a clear end: send the monthly invoices, resize 10,000 images, back up the database. For that you want <b>run to completion</b>.</p>' +
    '<p>A <b>Job</b> creates one or more pods and keeps retrying until a set number of them <b>finish successfully</b>. Then it stops, and the finished pods stay around (status <code>Completed</code>) so you can read their logs.</p>' +
    '<ul><li><code>completions</code>: how many pods must succeed in total (default 1).</li>' +
    '<li><code>parallelism</code>: how many pods may run at the same time (default 1).</li>' +
    '<li><code>backoffLimit</code>: how many failed retries before the Job gives up and is marked Failed (default 6).</li>' +
    '<li><code>ttlSecondsAfterFinished</code>: automatically delete the Job and its pods this many seconds after it ends, so old Jobs do not pile up.</li></ul>' +
    '<p>A Job pod must use <code>restartPolicy: OnFailure</code> or <code>Never</code> (the default <code>Always</code> is not allowed, because "always restart" never lets the pod finish). <code>OnFailure</code> restarts the container inside the same pod; <code>Never</code> leaves the failed pod and starts a fresh one.</p>' +
    '<p>A <b>CronJob</b> creates a new Job on a schedule. The schedule has five fields: <code>minute hour day-of-month month day-of-week</code>. So <code>0 2 * * *</code> means "at 02:00 every day" and <code>*/15 * * * *</code> means "every 15 minutes". The <code>concurrencyPolicy</code> says what to do if the previous run is still going: <code>Allow</code> (run both), <code>Forbid</code> (skip the new run) or <code>Replace</code> (stop the old one, start the new one).</p>' +
    '<div class="callout warn"><b>Make your job safe to run twice</b><p>A CronJob creates a Job approximately once per scheduled time. Occasionally it creates two, and occasionally none. A retry can also repeat work, so make your jobs safe to run twice: doing it twice must do no harm.</p></div>',
  diagram: [
    D.flow([
      { label: 'CronJob', sub: '0 2 * * *', kind: 'control', arrow: 'creates' },
      { label: 'Job', sub: 'completions: 1', kind: 'control', arrow: 'starts' },
      { label: 'Pod', sub: 'runs the task', kind: 'pod', arrow: 'exit code 0' },
      { label: 'Completed', sub: 'logs kept', kind: 'store' }
    ], { caption: 'A CronJob stamps out a Job on schedule; the Job runs a pod until it exits successfully.' })
  ],
  example: {
    title: 'A nightly report for the shop',
    explain: '<p>First a one-off Job that prints a sales summary, then a CronJob that runs the same task every night at 02:00.</p>',
    file: 'report.yaml',
    yaml:
`apiVersion: batch/v1
kind: Job
metadata:
  name: sales-report
spec:
  completions: 1              # one successful pod is enough
  parallelism: 1              # run one pod at a time
  backoffLimit: 3             # give up after 3 failed retries
  ttlSecondsAfterFinished: 3600   # clean up 1 hour after it ends
  template:
    spec:
      restartPolicy: OnFailure    # Jobs need OnFailure or Never
      containers:
        - name: report
          image: busybox:1.36
          command: ["sh", "-c", "echo building report && sleep 5 && echo done"]
---
apiVersion: batch/v1
kind: CronJob
metadata:
  name: nightly-report
spec:
  schedule: "0 2 * * *"       # minute hour day-of-month month day-of-week
  concurrencyPolicy: Forbid   # skip a run if the last one is still going
  successfulJobsHistoryLimit: 3   # keep the last 3 finished Jobs
  jobTemplate:                # the Job to create each time
    spec:
      backoffLimit: 2
      template:
        spec:
          restartPolicy: Never
          containers:
            - name: report
              image: busybox:1.36
              command: ["sh", "-c", "echo building nightly report"]`,
    notes: [
      'A Job pod needs <code>restartPolicy: OnFailure</code> or <code>Never</code> (not <code>Always</code>). This example uses <code>OnFailure</code>.',
      '<code>backoffLimit: 3</code> caps retries so a broken task does not loop forever.',
      '<code>schedule: "0 2 * * *"</code> reads: minute 0, hour 2, any day, any month, any weekday.',
      '<code>concurrencyPolicy: Forbid</code> avoids two nightly reports running on top of each other.',
      '<code>jobTemplate</code> is a Job blueprint nested inside the CronJob.'
    ],
    commands: [
      { cmd: 'kubectl apply -f report.yaml', output: 'job.batch/sales-report created\ncronjob.batch/nightly-report created' },
      { cmd: 'kubectl get jobs', output: 'NAME           STATUS     COMPLETIONS   DURATION   AGE\nsales-report   Complete   1/1           7s         20s', note: 'Complete with 1/1 means the goal was reached.' },
      { cmd: 'kubectl get cronjob', output: 'NAME             SCHEDULE    TIMEZONE   SUSPEND   ACTIVE   LAST SCHEDULE   AGE\nnightly-report   0 2 * * *   <none>     False     0        <none>          20s' },
      { cmd: 'kubectl create job test-run --from=cronjob/nightly-report', output: 'job.batch/test-run created', note: 'Handy way to trigger a CronJob once, right now, to test it.' }
    ]
  },
  tryIt: [
    { task: 'Start a one-off Job (a pod that does a task and stops):', cmd: 'kubectl create job report --image=busybox' },
    { task: 'Watch the Job. Run it twice, a few seconds apart: Running, then Complete:', cmd: 'kubectl get jobs' },
    { task: 'The Job made a pod. After a few seconds its status becomes Completed:', cmd: 'kubectl get pods' },
    { task: 'Read what the finished pod printed. Copy the pod name from above:', cmd: 'kubectl logs <pod-name>' },
    { task: 'Clean up. Deleting the Job also deletes its pods:', cmd: 'kubectl delete job report' }
  ],
  tryNote: 'The sandbox can create a simple Job but not a CronJob, and it cannot read YAML files. On a real cluster you would run <code>kubectl apply -f report.yaml</code> and could also set <code>completions</code>, <code>parallelism</code> and a schedule. A Completed pod is not a problem: it simply finished. On a real cluster <code>kubectl create job report --image=busybox</code> runs no command, so its logs are empty; use <code>kubectl create job report --image=busybox -- echo hello</code> to get something to read.',
  mistakes: [
    'Using a Deployment for a task that should end. It will restart the pod forever after it exits.',
    'Leaving <code>restartPolicy</code> at its default. A Job pod must say <code>OnFailure</code> or <code>Never</code> or the API rejects it.',
    'Forgetting <code>ttlSecondsAfterFinished</code> or the history limits, so hundreds of old Jobs and pods pile up. Also, without <code>spec.timeZone</code> a CronJob schedule uses the time zone of the kube-controller-manager (often UTC), which may not be your local time. Set <code>spec.timeZone</code> (stable since Kubernetes 1.27), e.g. <code>"Europe/Paris"</code>, to be explicit.'
  ],
  quiz: [
    { q: 'Which workload fits "resize all uploaded photos once, then stop"?', options: ['Deployment with 1 replica', 'Job', 'Service', 'DaemonSet'], answer: 1, why: 'A Job runs to completion and stops. A Deployment would restart the pod forever.' },
    { q: 'What does the schedule "*/15 * * * *" mean?', options: ['At 15:00 every day', 'Every 15 hours', 'Every 15 minutes', 'On the 15th of each month'], answer: 2, why: 'The first field is minutes, and */15 means "every 15th minute".' },
    { q: 'A nightly CronJob run takes longer than a day. You want the next run skipped. Which setting?', options: ['concurrencyPolicy: Forbid', 'backoffLimit: 0', 'parallelism: 1', 'restartPolicy: Never'], answer: 0, why: 'Forbid skips a new run while the previous one is still active. backoffLimit is about retrying failures, not overlap.' }
  ],
  docs: [
    { label: 'Jobs', url: 'https://kubernetes.io/docs/concepts/workloads/controllers/job/' },
    { label: 'CronJob', url: 'https://kubernetes.io/docs/concepts/workloads/controllers/cron-jobs/' }
  ]
});

/* ---------- 402: DaemonSets ---------- */
window.LESSONS.push({
  id: 'daemonsets',
  level: 4,
  order: 402,
  title: 'DaemonSets',
  minutes: 8,
  analogy: 'A Deployment is "I need 3 security guards somewhere in the mall". A <b>DaemonSet</b> is "put one guard at the door of <i>every</i> floor". Open a new floor and a guard is posted there automatically.',
  concept:
    '<p>With a Deployment you choose a number of copies and Kubernetes places them wherever there is room. A <b>DaemonSet</b> works differently: it runs <b>exactly one pod on every node</b> (or on every node that matches a rule). Add a node and its pod appears. Remove a node and its pod is cleaned up. There is no <code>replicas</code> field.</p>' +
    '<p>What needs "one per machine"? Anything that looks after the machine itself:</p>' +
    '<ul><li><b>Log shippers</b> that read the log files on that node (Fluent Bit, Filebeat).</li>' +
    '<li><b>Monitoring agents</b> that report node CPU and memory (node-exporter).</li>' +
    '<li><b>Networking</b> pieces such as <code>kube-proxy</code> and CNI plugins. Run <code>kubectl get ds -n kube-system</code> on a real cluster and you will find some.</li></ul>' +
    '<p><b>Control plane nodes</b> are usually <b>tainted</b> so ordinary pods stay away. If your agent must run there too, add a <b>toleration</b> to the pod. (Taints and tolerations are explained in the Scheduling lesson; for now think of a toleration as a pass that says "I am allowed in".) To run only on some nodes, add a <code>nodeSelector</code>.</p>' +
    '<div class="callout tip"><b>Rule of thumb</b><p>If the question is "how many copies of my app?", use a Deployment. If it is "one helper on every machine", use a DaemonSet.</p></div>',
  diagram: [
    D.nest({
      title: 'DaemonSet: log-agent (one pod per node)',
      groups: [
        { title: 'node-1 (control)', kind: 'node', items: [
          { label: 'log-agent', sub: 'DaemonSet pod', kind: 'pod' },
          { label: 'kube-proxy', sub: 'DaemonSet pod', kind: 'svc' }
        ] },
        { title: 'node-2', kind: 'node', items: [
          { label: 'log-agent', sub: 'DaemonSet pod', kind: 'pod' },
          { label: 'kube-proxy', sub: 'DaemonSet pod', kind: 'svc' }
        ] },
        { title: 'node-3', kind: 'node', items: [
          { label: 'log-agent', sub: 'DaemonSet pod', kind: 'pod' },
          { label: 'kube-proxy', sub: 'DaemonSet pod', kind: 'svc' }
        ] }
      ],
      caption: 'Three nodes, three pods per DaemonSet. A fourth node would get its own pod automatically.'
    })
  ],
  example: {
    title: 'A log shipper on every node',
    explain: '<p>This DaemonSet runs a log agent that reads container logs from each node. The toleration lets it also run on the tainted control plane node.</p>',
    file: 'log-agent.yaml',
    yaml:
`apiVersion: apps/v1
kind: DaemonSet
metadata:
  name: log-agent
spec:                         # note: no replicas field
  selector:
    matchLabels:
      app: log-agent
  template:
    metadata:
      labels:
        app: log-agent
    spec:
      tolerations:            # allow running on the control plane too
        - key: node-role.kubernetes.io/control-plane
          operator: Exists
          effect: NoSchedule
      containers:
        - name: agent
          image: fluent/fluent-bit:3.0
          volumeMounts:
            - name: varlog
              mountPath: /var/log
              readOnly: true
      volumes:
        - name: varlog
          hostPath:           # the node's own log folder
            path: /var/log`,
    notes: [
      'There is no <code>replicas</code>. The number of pods equals the number of matching nodes.',
      '<code>tolerations</code> lets the pod ignore the control plane taint so it can run there.',
      '<code>hostPath</code> mounts a folder from the node itself, which is why agents like this are node-level tools.'
    ],
    commands: [
      { cmd: 'kubectl apply -f log-agent.yaml', output: 'daemonset.apps/log-agent created' },
      { cmd: 'kubectl get daemonset', output: 'NAME        DESIRED   CURRENT   READY   UP-TO-DATE   AVAILABLE   NODE SELECTOR   AGE\nlog-agent   3         3         3       3            3           <none>          15s', note: 'DESIRED is the number of matching nodes.' },
      { cmd: 'kubectl get pods -o wide', output: 'NAME              READY   STATUS    RESTARTS   AGE   IP           NODE\nlog-agent-4hq7x   1/1     Running   0          15s   10.244.1.4   node-2\nlog-agent-mw9rz   1/1     Running   0          15s   10.244.0.6   node-1\nlog-agent-tn2vc   1/1     Running   0          15s   10.244.2.3   node-3', note: 'One pod on each node.' }
    ]
  },
  tryIt: [
    { task: 'Look at the nodes. A DaemonSet would put one pod on each:', cmd: 'kubectl get nodes' },
    { task: 'The sandbox has no DaemonSet, so make 3 copies of a Deployment to compare:', cmd: 'kubectl create deployment web --image=nginx --replicas=3' },
    { task: 'See which node each pod landed on (run twice if it is empty):', cmd: 'kubectl get pods -o wide' }
  ],
  tryNote: '<b>Honest limit:</b> this sandbox does not support DaemonSets, so you cannot create one here. The Deployment above spreads pods across nodes only because the scheduler chose to; with a DaemonSet it would be guaranteed, exactly one per node, and you would not set a replica count at all. On a real cluster use <code>kubectl apply -f log-agent.yaml</code> and then <code>kubectl get ds</code>.',
  mistakes: [
    'Using a DaemonSet for a normal app. You cannot say "3 copies"; you always get one per node.',
    'Forgetting tolerations and wondering why there is no pod on the control plane node. Tainted nodes refuse pods that do not tolerate the taint.',
    'Giving a node agent no resource limits. It runs on every node, so a hungry agent slows your whole cluster.'
  ],
  quiz: [
    { q: 'You have 5 nodes and create a DaemonSet. How many pods run (assuming all nodes match)?', options: ['1', '3', '5', 'Whatever you put in replicas'], answer: 2, why: 'A DaemonSet runs one pod per matching node, and it has no replicas field.' },
    { q: 'A new node joins the cluster. What happens to a running DaemonSet?', options: ['Nothing until you edit it', 'A pod is started on the new node automatically', 'All pods restart', 'The DaemonSet is deleted'], answer: 1, why: 'The DaemonSet controller keeps one pod per matching node, so it adds one for the newcomer.' },
    { q: 'Which is a good fit for a DaemonSet?', options: ['The shop web front end', 'A nightly backup', 'A log collector that reads each node\'s log files', 'A database'], answer: 2, why: 'A collector reads files on its own node, so it must run on every node.' }
  ],
  docs: [
    { label: 'DaemonSet', url: 'https://kubernetes.io/docs/concepts/workloads/controllers/daemonset/' }
  ]
});

/* ---------- 403: Health probes ---------- */
window.LESSONS.push({
  id: 'probes',
  level: 4,
  order: 403,
  title: 'Health Probes',
  minutes: 11,
  analogy: 'A running container is like an employee who is "at work". That does not mean they are well. A <b>liveness</b> probe asks "are you alive? If not, we replace you". A <b>readiness</b> probe asks "are you ready to take customers right now?". A <b>startup</b> probe is the extra time you give a new hire on day one before you start asking.',
  concept:
    '<p>By default Kubernetes only knows if the container <i>process</i> is running. A web app can be running yet frozen, or still loading data and not ready for visitors. <b>Probes</b> are small checks that the <b>kubelet</b> (the agent on each node) runs against your container.</p>' +
    '<ul><li><b>Liveness</b>: if it fails, the kubelet <b>restarts the container</b>. Fixes deadlocks and hangs.</li>' +
    '<li><b>Readiness</b>: if it fails, the pod stays running but is <b>removed from the Service endpoints</b>, so it gets no traffic until it passes again. Great during startup and temporary overload.</li>' +
    '<li><b>Startup</b>: for slow-starting apps. Liveness and readiness wait until it succeeds once, so a slow boot is not mistaken for a hang.</li></ul>' +
    '<p>Each probe uses one method: <code>httpGet</code> (a good status 200-399 is a pass), <code>tcpSocket</code> (the port accepts a connection) or <code>exec</code> (a command inside the container exits 0).</p>' +
    '<p>Tune them with <code>initialDelaySeconds</code> (wait before the first check), <code>periodSeconds</code> (how often) and <code>failureThreshold</code> (how many failures in a row before acting).</p>' +
    '<div class="callout warn"><b>Classic mistake: a liveness probe that checks dependencies</b><p>If your liveness probe calls the database and the database goes down, Kubernetes restarts <i>all</i> your healthy web pods over and over, making things worse. Liveness should only ask "is this process itself stuck?". Put dependency checks, if any, in readiness.</p></div>',
  diagram: [
    D.flow([
      { label: 'kubelet', sub: 'probes every 5s', kind: 'node', arrow: 'GET /ready' },
      { label: 'Container', sub: 'answers 503', kind: 'pod', arrow: 'fails 3 times' },
      { label: 'Pod', sub: 'Ready = false', kind: 'pod', arrow: 'reported' },
      { label: 'Endpoints', sub: 'pod removed', kind: 'control', arrow: 'no traffic' },
      { label: 'Service', sub: 'uses healthy pods', kind: 'svc' }
    ], { caption: 'A failing readiness probe pulls the pod out of the Service. The pod keeps running and rejoins when it passes.', w: 140, gap: 52 })
  ],
  example: {
    title: 'A web Deployment with all three probes',
    explain: '<p>The app listens on port 8080. Startup gives it up to 60 seconds to boot, readiness controls traffic, and liveness restarts it if it hangs.</p>',
    file: 'web-probes.yaml',
    yaml:
`apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
spec:
  replicas: 3
  selector:
    matchLabels:
      app: web
  template:
    metadata:
      labels:
        app: web
    spec:
      containers:
        - name: web
          image: myshop/web:1.4
          ports:
            - containerPort: 8080
          startupProbe:            # allow up to 12 x 5s = 60s to boot
            httpGet:
              path: /healthz
              port: 8080
            periodSeconds: 5
            failureThreshold: 12
          readinessProbe:          # gates traffic
            httpGet:
              path: /ready
              port: 8080
            periodSeconds: 5
            failureThreshold: 3
          livenessProbe:           # restarts a hung container
            httpGet:
              path: /healthz       # checks only the app itself
              port: 8080
            initialDelaySeconds: 10
            periodSeconds: 10
            failureThreshold: 3`,
    notes: [
      '<code>startupProbe</code> with <code>failureThreshold: 12</code> and <code>periodSeconds: 5</code> allows 60 seconds before giving up.',
      '<code>readinessProbe</code> failing three times in a row removes the pod from the Service.',
      '<code>livenessProbe</code> uses <code>/healthz</code>, which only checks the app itself, not the database.',
      'Other methods: <code>tcpSocket: {port: 5432}</code> or <code>exec: {command: ["cat", "/tmp/ready"]}</code>.'
    ],
    commands: [
      { cmd: 'kubectl apply -f web-probes.yaml', output: 'deployment.apps/web created' },
      { cmd: 'kubectl get pods', output: 'NAME                   READY   STATUS    RESTARTS   AGE\nweb-6b7f9c5d8-2xk4m    0/1     Running   0          8s\nweb-6b7f9c5d8-qz7wd    0/1     Running   0          8s\nweb-6b7f9c5d8-vh5tn    1/1     Running   0          8s', note: '0/1 Running means the container runs but is not Ready yet, so it gets no traffic.' },
      { cmd: 'kubectl describe pod web-6b7f9c5d8-2xk4m', output: '...\nEvents:\n  Type     Reason     Message\n  Warning  Unhealthy  Readiness probe failed: HTTP probe failed with statuscode: 503', note: 'Probe failures show up as Unhealthy events.' }
    ]
  },
  tryIt: [
    { task: 'The sandbox cannot run probes, but it can show you unhealthy pods. Start a deployment with an image that cannot be pulled:', cmd: 'kubectl create deployment shop --image=nginx:badtag' },
    { task: 'Wait a few seconds and run it twice. The pod is not healthy:', cmd: 'kubectl get pods' },
    { task: 'Ask Kubernetes why. Copy the pod name and read the Events at the bottom:', cmd: 'kubectl describe pod <pod-name>' },
    { task: 'Now a different failure: an app that starts, then keeps crashing:', cmd: 'kubectl run broken-api --image=crash-app' },
    { task: 'After a few seconds the status shows CrashLoopBackOff. Read its logs for the cause:', cmd: 'kubectl logs broken-api' }
  ],
  tryNote: '<b>Honest limit:</b> probes themselves cannot be simulated here, and there is no file support, so you cannot apply the YAML above. The steps practise the same skill probes feed into: spotting an unhealthy pod and reading <code>describe</code> and <code>logs</code> to find out why. On a real cluster a failing probe shows up as an <code>Unhealthy</code> event in <code>kubectl describe pod</code>.',
  mistakes: [
    'Making the liveness probe check the database or another service. One outage then restarts every pod in a loop.',
    'Setting the probe so tight (tiny <code>failureThreshold</code>, no startup probe) that a slow-booting app is killed before it ever starts.',
    'Using the same endpoint and settings for liveness and readiness. They answer different questions: "restart me?" versus "send me traffic?".'
  ],
  quiz: [
    { q: 'A pod is running but its readiness probe fails. What happens?', options: ['It is restarted', 'It is deleted', 'It stays running but receives no Service traffic', 'Nothing at all'], answer: 2, why: 'Readiness only controls whether the pod is in the Service endpoints. Restarts come from liveness.' },
    { q: 'Which probe helps an app that needs 90 seconds to boot avoid being killed?', options: ['Startup probe', 'Readiness probe with no delay', 'Liveness probe with period 1s', 'exec probe'], answer: 0, why: 'Liveness and readiness wait until the startup probe succeeds, giving slow apps time.' },
    { q: 'Why is a liveness probe that queries the database a bad idea?', options: ['It is too slow to run', 'A database outage would restart all healthy app pods', 'Probes cannot use HTTP', 'It makes the database restart'], answer: 1, why: 'The app is fine; restarting it does not fix the database, and it adds load and downtime.' }
  ],
  docs: [
    { label: 'Liveness, Readiness and Startup Probes', url: 'https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/' },
    { label: 'Pod lifecycle', url: 'https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/' }
  ]
});

/* ---------- 404: Resource requests and limits ---------- */
window.LESSONS.push({
  id: 'resources',
  level: 4,
  order: 404,
  title: 'Requests and Limits',
  minutes: 10,
  analogy: 'Booking a restaurant table. The <b>request</b> is the number of seats you reserve: the restaurant keeps them free for you. The <b>limit</b> is the most seats you may ever use. Reserve too few and you get squeezed. Reserve too many and tables sit empty while others wait outside.',
  concept:
    '<p>Every node has a fixed amount of CPU and memory. Pods must share it fairly. You tell Kubernetes two numbers per container:</p>' +
    '<ul><li><b>requests</b>: what the container needs. The <b>scheduler</b> uses this to pick a node with enough free room, and that amount is reserved for the pod.</li>' +
    '<li><b>limits</b>: the ceiling the container may not exceed.</li></ul>' +
    '<p>The two resources behave very differently when you hit the limit:</p>' +
    '<ul><li><b>CPU</b> is "compressible": past the limit the container is <b>throttled</b> (slowed down) but keeps living.</li>' +
    '<li><b>Memory</b> is not: past the limit the container is killed with <b>OOMKilled</b> (out of memory) and restarted.</li></ul>' +
    '<p>Units: CPU is in cores, and <code>500m</code> means 500 millicores, half a core. Memory uses <code>Mi</code> (mebibytes) and <code>Gi</code>. So <code>256Mi</code> is 268,435,456 bytes (about 268 MB). Note that <code>M</code> (megabytes, 1,000,000) and <code>Mi</code> (mebibytes, 1,048,576) are different units.</p>' +
    '<p>Your settings decide the pod\'s <b>QoS class</b>, which controls who is evicted first when a node runs out of memory:</p>' +
    '<ul><li><b>Guaranteed</b>: every container sets both CPU and memory limits, and its requests equal its limits. Safest.</li>' +
    '<li><b>Burstable</b>: not Guaranteed, but at least one container sets a request or limit (the values may even be equal for only some resources). Middle.</li>' +
    '<li><b>BestEffort</b>: no requests or limits set at all. First to be evicted.</li></ul>' +
    '<p>Teams also use a <b>LimitRange</b> (default and maximum values per container in a namespace) and a <b>ResourceQuota</b> (a total cap for the whole namespace) to keep one team from using everything.</p>' +
    '<div class="callout tip"><b>Pods can stay Pending</b><p>If no node has enough <i>unreserved</i> CPU or memory for a pod\'s requests, it sits in <code>Pending</code>. That is a scheduling answer, not a crash.</p></div>',
  diagram: [
    D.nest({
      title: 'One node: 4 CPU cores to share',
      groups: [
        { title: 'Node capacity', kind: 'node', items: [
          { label: 'web pod', sub: 'request 250m', kind: 'pod' },
          { label: 'api pod', sub: 'request 500m', kind: 'pod' },
          { label: 'Free for others', sub: '3250m left', kind: 'store' }
        ] },
        { title: 'Limit behaviour', kind: 'control', items: [
          { label: 'CPU over limit', sub: 'throttled (slower)', kind: 'svc' },
          { label: 'Memory over limit', sub: 'OOMKilled + restart', kind: 'pod' },
          { label: 'No node has room', sub: 'pod stays Pending', kind: 'store' }
        ] }
      ],
      gw: 210,
      caption: 'Requests reserve room on a node. Limits decide what happens when a container asks for more.'
    })
  ],
  example: {
    title: 'Sensible sizes for the api',
    explain: '<p>The api reserves a quarter of a core and 128 MiB, and may burst to half a core and 256 MiB. Below it, a LimitRange and a ResourceQuota for the namespace.</p>',
    file: 'api-resources.yaml',
    yaml:
`apiVersion: apps/v1
kind: Deployment
metadata:
  name: api
spec:
  replicas: 2
  selector:
    matchLabels:
      app: api
  template:
    metadata:
      labels:
        app: api
    spec:
      containers:
        - name: api
          image: myshop/api:2.0
          resources:
            requests:            # reserved by the scheduler
              cpu: 250m
              memory: 128Mi
            limits:              # the ceiling
              cpu: 500m          # above this: throttled
              memory: 256Mi      # above this: OOMKilled
---
apiVersion: v1
kind: LimitRange
metadata:
  name: container-defaults
spec:
  limits:
    - type: Container
      defaultRequest:            # used when a container sets nothing
        cpu: 100m
        memory: 64Mi
      default:
        cpu: 250m
        memory: 128Mi
---
apiVersion: v1
kind: ResourceQuota
metadata:
  name: team-quota
spec:
  hard:                          # total for the whole namespace
    requests.cpu: "4"
    requests.memory: 8Gi
    limits.cpu: "8"
    limits.memory: 16Gi
    pods: "20"`,
    notes: [
      '<code>requests</code> are what the scheduler counts. The api is Burstable here because its requests differ from its limits, so it is not Guaranteed.',
      '<code>cpu: 500m</code> is half a core. <code>memory: 256Mi</code> is 268,435,456 bytes (about 268 MB).',
      '<code>LimitRange</code> fills in defaults for containers that forget to set resources.',
      '<code>ResourceQuota</code> caps the namespace total so one team cannot use the whole cluster.'
    ],
    commands: [
      { cmd: 'kubectl top pods', output: 'NAME                  CPU(cores)   MEMORY(bytes)\napi-5d8f6c7b9-4kz2p   12m          61Mi\napi-5d8f6c7b9-xq8wn   9m           58Mi', note: 'Needs metrics-server. Real usage, compared with your requests and limits.' },
      { cmd: 'kubectl describe pod api-5d8f6c7b9-4kz2p', output: '...\n    Limits:\n      cpu:     500m\n      memory:  256Mi\n    Requests:\n      cpu:     250m\n      memory:  128Mi\nQoS Class:       Burstable' },
      { cmd: 'kubectl describe pod api-5d8f6c7b9-4kz2p', output: '...\n    Last State:     Terminated\n      Reason:       OOMKilled\n      Exit Code:    137', note: 'What you see when a container went over its memory limit.' }
    ]
  },
  tryIt: [
    { task: 'See how much CPU and memory the nodes have and are using:', cmd: 'kubectl top nodes' },
    { task: 'Look at one node\'s capacity and the pods placed on it:', cmd: 'kubectl describe node node-2' },
    { task: 'Create a deployment, then scale it up. Each pod would take a slice of the nodes:', cmd: 'kubectl create deployment api --image=nginx --replicas=2' },
    { task: 'Scale to many replicas and watch node usage rise as pods are added:', cmd: 'kubectl scale deployment api --replicas=9' },
    { task: 'Check the node numbers again. More pods means higher usage:', cmd: 'kubectl top nodes' }
  ],
  tryNote: '<b>Honest limit:</b> the sandbox cannot set requests or limits, so it never refuses a pod for lack of room, and the numbers from <code>top</code> are illustrative. On a real cluster you would add the <code>resources:</code> block shown above and run <code>kubectl apply -f api-resources.yaml</code>. If requests are too large for any node, the pod shows <code>Pending</code> with a <code>FailedScheduling</code> event such as "Insufficient cpu". <code>kubectl top</code> needs metrics-server installed.',
  mistakes: [
    'Setting no requests at all. The scheduler then assumes the pod needs nothing, packs nodes too tightly, and pods get starved or evicted.',
    'Setting the memory limit too low. The app is OOMKilled and restarts in a loop (look for exit code 137).',
    'Setting huge requests "to be safe". Requests are reserved, so you pay for idle capacity and may leave pods Pending even though the nodes are mostly unused.'
  ],
  quiz: [
    { q: 'What does the scheduler use when choosing a node for a pod?', options: ['The limits', 'The requests', 'The current CPU usage only', 'The image size'], answer: 1, why: 'Requests are the amount reserved. The scheduler places a pod only where enough unreserved capacity remains.' },
    { q: 'A container exceeds its memory limit. What happens?', options: ['It is throttled', 'It is OOMKilled and restarted', 'Nothing', 'The node reboots'], answer: 1, why: 'Memory cannot be slowed down like CPU, so the kernel kills the container.' },
    { q: 'What does cpu: 250m mean?', options: ['250 cores', '250 megabytes', 'A quarter of one CPU core', '25% of the node'], answer: 2, why: 'm means millicores. 1000m is one core, so 250m is a quarter.' }
  ],
  docs: [
    { label: 'Resource management for pods and containers', url: 'https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/' },
    { label: 'Resource Quotas', url: 'https://kubernetes.io/docs/concepts/policy/resource-quotas/' }
  ]
});

/* ---------- 405: Autoscaling with HPA ---------- */
window.LESSONS.push({
  id: 'autoscaling',
  level: 4,
  order: 405,
  title: 'Autoscaling with HPA',
  minutes: 10,
  analogy: 'A supermarket opens more checkout lanes when queues get long and closes them when the store empties. The <b>Horizontal Pod Autoscaler (HPA)</b> is the manager who watches the queues and changes the number of open lanes for you.',
  concept:
    '<p>Doing <code>kubectl scale</code> by hand does not help at 3 a.m. The <b>HPA</b> watches a metric, usually average CPU use across a Deployment\'s pods, and changes <code>replicas</code> automatically. "Horizontal" means more or fewer <i>copies</i>.</p>' +
    '<p>Every ~15 seconds it does this calculation:</p>' +
    '<p><code>desired replicas = ceil( current replicas x current metric / target metric )</code></p>' +
    '<p>Example: 3 pods, CPU at 90% of the request, target 60%. That is ceil(3 x 90 / 60) = ceil(4.5) = <b>5</b> pods. The answer is kept between <code>minReplicas</code> and <code>maxReplicas</code>.</p>' +
    '<ul><li><b>It needs a metric source.</b> CPU and memory come from <b>metrics-server</b>, which you install separately on many clusters. Without it the HPA shows <code>&lt;unknown&gt;</code>.</li>' +
    '<li><b>It needs CPU requests.</b> Utilisation is measured as a percent of the pod\'s request, so the pods must have <code>resources.requests</code> set (previous lesson).</li>' +
    '<li><b>It scales up quickly and down slowly.</b> A scale-down <b>stabilization window</b> (5 minutes by default) stops it from flapping when load briefly dips.</li></ul>' +
    '<p>Two cousins to know by name: the <b>VPA</b> (Vertical Pod Autoscaler) changes a pod\'s CPU/memory requests instead of the count, and the <b>Cluster Autoscaler</b> adds or removes whole <i>nodes</i> when pods cannot fit.</p>' +
    '<div class="callout tip"><b>Do not combine with a fixed replicas</b><p>Once an HPA manages a Deployment, avoid also setting <code>replicas</code> in your YAML. The two fight over the number.</p></div>',
  diagram: [
    D.flow([
      { label: 'metrics-server', sub: 'collects CPU use', kind: 'store', arrow: 'avg 90%' },
      { label: 'HPA', sub: 'target 60%', kind: 'control', arrow: 'ceil(3 x 90/60)' },
      { label: 'Deployment', sub: 'replicas 3 to 5', kind: 'control', arrow: 'starts 2 more' },
      { label: 'Pods', sub: '5 running', kind: 'pod', arrow: 'load shared' },
      { label: 'Service', sub: 'spreads traffic', kind: 'svc' }
    ], { caption: 'The HPA loop: measure, calculate, change replicas, repeat about every 15 seconds.', w: 140, gap: 56 })
  ],
  example: {
    title: 'Scale the web app between 2 and 10 pods',
    explain: '<p>The HPA keeps average CPU near 60% of what each pod requested.</p>',
    file: 'web-hpa.yaml',
    yaml:
`apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: web
spec:
  scaleTargetRef:             # what to scale
    apiVersion: apps/v1
    kind: Deployment
    name: web
  minReplicas: 2              # never fewer than this
  maxReplicas: 10             # never more than this
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 60   # aim for 60% of requested CPU
  behavior:
    scaleDown:
      stabilizationWindowSeconds: 300   # wait 5 min before shrinking`,
    notes: [
      '<code>scaleTargetRef</code> points at the Deployment to resize.',
      '<code>minReplicas</code> and <code>maxReplicas</code> are the guard rails.',
      '<code>averageUtilization: 60</code> is the target in the formula. It is a percent of the CPU <i>request</i>.',
      '<code>behavior.scaleDown</code> slows shrinking to avoid flapping. The target Deployment\'s pods must set <code>resources.requests.cpu</code>.'
    ],
    commands: [
      { cmd: 'kubectl autoscale deployment web --min=2 --max=10 --cpu-percent=60', output: 'horizontalpodautoscaler.autoscaling/web autoscaled', note: 'The one-line way to create the same HPA.' },
      { cmd: 'kubectl get hpa', output: 'NAME   REFERENCE        TARGETS   MINPODS   MAXPODS   REPLICAS   AGE\nweb    Deployment/web   92%/60%   2         10        2          3m', note: '92% against a 60% target means it will scale up.' },
      { cmd: 'kubectl get hpa', output: 'NAME   REFERENCE        TARGETS   MINPODS   MAXPODS   REPLICAS   AGE\nweb    Deployment/web   58%/60%   2         10        4          7m', note: 'A few minutes later: 4 pods brought CPU back to target.' }
    ]
  },
  tryIt: [
    { task: 'Create a deployment to scale:', cmd: 'kubectl create deployment web --image=nginx --replicas=2' },
    { task: 'Attach an autoscaler: 2 to 6 pods, target 70% CPU:', cmd: 'kubectl autoscale deployment web --min=2 --max=6 --cpu-percent=70' },
    { task: 'Look at the HPA. Note the REPLICAS column and TARGETS:', cmd: 'kubectl get hpa' },
    { task: 'The sandbox applies no load, so play the HPA yourself and set 4 replicas:', cmd: 'kubectl scale deployment web --replicas=4' },
    { task: 'Check again. REPLICAS now shows 4, as it would after a traffic spike:', cmd: 'kubectl get hpa' }
  ],
  tryNote: '<b>Honest limit:</b> the sandbox does not generate load and does not change replicas on its own, so the TARGETS numbers are illustrative and you must scale by hand to see REPLICAS move. On a real cluster you would install metrics-server, give the pods CPU requests, run <code>kubectl apply -f web-hpa.yaml</code>, and then watch <code>kubectl get hpa -w</code> while load rises and falls. Check <code>kubectl top pods</code> for live numbers there.',
  mistakes: [
    'Forgetting CPU <code>requests</code> on the pods. The HPA cannot compute a percentage and shows <code>&lt;unknown&gt;</code>.',
    'No metrics-server installed, so the HPA has no data and never scales.',
    'Expecting instant scaling. Pods take time to start, and scale-down is deliberately slow. For very spiky traffic, keep a higher <code>minReplicas</code>.'
  ],
  quiz: [
    { q: '4 pods run at 100% CPU and the target is 50%. How many replicas does the HPA want?', options: ['4', '6', '8', '2'], answer: 2, why: 'ceil(4 x 100 / 50) = 8 (assuming maxReplicas allows it).' },
    { q: 'What must exist for a CPU-based HPA to work?', options: ['A LoadBalancer Service', 'metrics-server and CPU requests on the pods', 'A DaemonSet', 'A CronJob'], answer: 1, why: 'The HPA reads metrics from metrics-server and measures use as a percent of each pod\'s request.' },
    { q: 'Which tool adds more NODES when pods cannot fit?', options: ['HPA', 'VPA', 'Cluster Autoscaler', 'kubelet'], answer: 2, why: 'The HPA changes pod count and the VPA changes pod size. The Cluster Autoscaler changes the number of nodes.' }
  ],
  docs: [
    { label: 'Horizontal Pod Autoscaling', url: 'https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/' },
    { label: 'HPA walkthrough', url: 'https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale-walkthrough/' }
  ]
});

/* ---------- 406: Scheduling ---------- */
window.LESSONS.push({
  id: 'scheduling',
  level: 4,
  order: 406,
  title: 'Scheduling',
  minutes: 12,
  analogy: 'A hotel front desk assigning rooms. First they <b>filter</b> out rooms that cannot work (occupied, wrong floor, closed for cleaning). Then they <b>score</b> what is left (quiet, near the lift) and pick the best. Staff can also put a "do not disturb" sign on a room (a <b>taint</b>); only guests holding a special card (a <b>toleration</b>) may enter.',
  concept:
    '<p>When a pod is created it has no node yet. The <b>scheduler</b> (a control plane component) picks one in two steps:</p>' +
    '<ul><li><b>Filter</b>: remove nodes that cannot run the pod (not enough free CPU/memory, tainted, cordoned, wrong labels).</li>' +
    '<li><b>Score</b>: rank the remaining nodes (for example, prefer the least busy one) and choose the winner. If nothing passes the filter, the pod stays <code>Pending</code>.</li></ul>' +
    '<p>You steer the scheduler with a few tools:</p>' +
    '<ul><li><b>nodeSelector</b>: "only nodes with this label", e.g. <code>disk: ssd</code>. Simple and strict.</li>' +
    '<li><b>Node affinity</b>: a richer nodeSelector. It can be <i>required</i> or just <i>preferred</i>, and supports operators like <code>In</code> and <code>NotIn</code>.</li>' +
    '<li><b>Taints and tolerations</b>: a <b>taint</b> on a node repels pods ("only GPU jobs here"). A pod with a matching <b>toleration</b> is allowed on. A taint pushes away; a selector pulls toward. A toleration only <i>permits</i>, it does not force the pod there.</li>' +
    '<li><b>topologySpreadConstraints</b>: spread a Deployment\'s pods evenly across nodes or zones so one failure does not take them all.</li></ul>' +
    '<p>Taint effects: <code>NoSchedule</code> (no new pods), <code>PreferNoSchedule</code> (try to avoid) and <code>NoExecute</code> (also evict existing pods).</p>' +
    '<p>For maintenance: <b>cordon</b> marks a node unschedulable (existing pods stay). <b>drain</b> cordons it and also evicts its pods so they restart elsewhere. <b>uncordon</b> opens it again.</p>' +
    '<div class="callout tip"><b>Safe maintenance routine</b><p><code>kubectl drain NODE --ignore-daemonsets</code>, do the work, then <code>kubectl uncordon NODE</code>. Pods owned by a Deployment come back on other nodes. A bare pod (no controller) makes drain refuse ("cannot delete Pods that declare no controller") unless you add <code>--force</code>, and even then nothing recreates it. Pods using <code>emptyDir</code> volumes also need <code>--delete-emptydir-data</code>.</p></div>',
  diagram: [
    D.flow([
      { label: 'New pod', sub: 'no node yet', kind: 'pod', arrow: 'queued' },
      { label: 'Filter', sub: 'drop unfit nodes', kind: 'control', arrow: '2 nodes left' },
      { label: 'Score', sub: 'rank the rest', kind: 'control', arrow: 'best wins' },
      { label: 'Bind', sub: 'pod to node-3', kind: 'node', arrow: 'kubelet starts it' },
      { label: 'Running', sub: 'on node-3', kind: 'pod' }
    ], { caption: 'The scheduler filters out nodes that cannot work, scores the rest, and binds the pod to the winner.', w: 140, gap: 52 }),
    D.nest({
      title: 'A tainted node: gpu=true:NoSchedule',
      groups: [
        { title: 'node-1', kind: 'node', items: [
          { label: 'web pod', sub: 'no toleration: OK', kind: 'pod' },
          { label: 'api pod', sub: 'no toleration: OK', kind: 'pod' }
        ] },
        { title: 'node-2 (tainted)', kind: 'control', items: [
          { label: 'Taint: gpu=true', sub: 'repels normal pods', kind: 'store' },
          { label: 'trainer pod', sub: 'tolerates gpu=true', kind: 'pod' }
        ] }
      ],
      gw: 210,
      caption: 'Normal pods avoid node-2. Only a pod that tolerates the taint may land there.'
    })
  ],
  example: {
    title: 'Run the cache on SSD nodes, and let a batch pod use a tainted node',
    explain: '<p>The first pod uses a <code>nodeSelector</code> to land only on nodes labelled <code>disk=ssd</code>. The second carries a toleration for the taint <code>dedicated=batch:NoSchedule</code> and prefers nodes labelled <code>dedicated=batch</code>.</p><p>A <b>taint</b> and a <b>label</b> are separate things on a node. Affinity and selectors match <i>labels</i>; tolerations match <i>taints</i>. So node-3 needs both: the taint (to repel others) and the label (so the affinity can find it).</p>',
    file: 'scheduling.yaml',
    yaml:
`apiVersion: v1
kind: Pod
metadata:
  name: cache
spec:
  nodeSelector:               # only nodes with this label qualify
    disk: ssd
  containers:
    - name: cache
      image: redis:7
---
apiVersion: v1
kind: Pod
metadata:
  name: nightly-batch
spec:
  tolerations:                # allowed onto nodes with this taint
    - key: dedicated
      operator: Equal
      value: batch
      effect: NoSchedule
  affinity:
    nodeAffinity:             # and we prefer such nodes
      preferredDuringSchedulingIgnoredDuringExecution:
        - weight: 80
          preference:
            matchExpressions:
              - key: dedicated
                operator: In
                values: ["batch"]
  containers:
    - name: batch
      image: busybox:1.36
      command: ["sh", "-c", "echo crunching && sleep 30"]`,
    notes: [
      '<code>nodeSelector</code> is the simplest rule: the node must carry the label <code>disk=ssd</code> (add it with <code>kubectl label node node-2 disk=ssd</code>).',
      '<code>tolerations</code> matches the taint set by <code>kubectl taint nodes node-3 dedicated=batch:NoSchedule</code>. It permits, but does not force.',
      '<code>preferredDuringScheduling...</code> is a soft rule that adds score. <code>required...</code> would be a hard rule.'
    ],
    commands: [
      { cmd: 'kubectl taint nodes node-3 dedicated=batch:NoSchedule', output: 'node/node-3 tainted', note: 'The taint repels pods that do not tolerate it. It does not add a label.' },
      { cmd: 'kubectl label node node-3 dedicated=batch', output: 'node/node-3 labeled', note: 'The label is what the nodeAffinity rule matches.' },
      { cmd: 'kubectl cordon node-2', output: 'node/node-2 cordoned' },
      { cmd: 'kubectl drain node-2 --ignore-daemonsets', output: 'node/node-2 already cordoned\nevicting pod default/api-5d8f6c7b9-4kz2p\nnode/node-2 drained', note: 'Real drain needs --ignore-daemonsets when DaemonSet pods are on the node.' },
      { cmd: 'kubectl describe pod cache', output: '...\nEvents:\n  Warning  FailedScheduling  0/3 nodes are available: 3 node(s) didn\'t match Pod\'s node affinity/selector.', note: 'The usual message when a nodeSelector matches nothing.' }
    ]
  },
  tryIt: [
    { task: 'Start 3 pods and look at where they spread:', cmd: 'kubectl create deployment web --image=nginx --replicas=3' },
    { task: 'Block node-2 from receiving new pods (cordon):', cmd: 'kubectl cordon node-2' },
    { task: 'Scale up. The new pods should avoid node-2:', cmd: 'kubectl scale deployment web --replicas=6' },
    { task: 'Check the NODE column. Count the pods on node-2:', cmd: 'kubectl get pods -o wide' },
    { task: 'Taint node-3 as well. Existing pods stay, new ones will avoid it:', cmd: 'kubectl taint nodes node-3 dedicated=batch:NoSchedule' },
    { task: 'Drain node-1: its pods are evicted and recreated elsewhere (or become Pending):', cmd: 'kubectl drain node-1' },
    { task: 'Inspect node-3: see the Taints line and the pods it runs:', cmd: 'kubectl describe node node-3' },
    { task: 'Finish maintenance. Open node-2 again (pending pods then get placed):', cmd: 'kubectl uncordon node-2' }
  ],
  tryNote: '<b>Honest limit:</b> the sandbox has no tolerations, affinity or <code>nodeSelector</code>, so every tainted node is simply closed and the pods that cannot fit show up as Pending in the UNSCHEDULED box. Cordon, drain and taint behave as on a real cluster. To undo the taint use <code>kubectl taint nodes node-3 dedicated-</code>. The YAML above is applied on a real cluster with <code>kubectl apply -f scheduling.yaml</code>; real drains need <code>--ignore-daemonsets</code> when DaemonSet pods exist.',
  mistakes: [
    'Thinking a toleration forces a pod onto a tainted node. It only <i>allows</i> it. To also attract the pod, add a nodeSelector or node affinity.',
    'Draining a node that holds a bare pod (not owned by a Deployment or similar). Drain refuses unless you add <code>--force</code>, and with <code>--force</code> the pod is deleted and nothing recreates it.',
    'Using a hard <code>required</code> affinity or selector with a label no node has. The pod stays Pending forever. Check <code>describe pod</code> Events.'
  ],
  quiz: [
    { q: 'What are the scheduler\'s two main steps?', options: ['Pull and run', 'Filter, then score', 'Restart, then delete', 'Label, then taint'], answer: 1, why: 'It removes nodes that cannot fit the pod, then ranks the remaining ones and picks the best.' },
    { q: 'A node has the taint dedicated=batch:NoSchedule. Which pods may be scheduled there?', options: ['All pods', 'No pods at all', 'Only pods with a matching toleration', 'Only pods with a nodeSelector'], answer: 2, why: 'A taint repels every pod that does not tolerate it. Tolerating it permits (but does not force) placement.' },
    { q: 'What is the difference between cordon and drain?', options: ['They are the same', 'Cordon stops new pods; drain also evicts the existing ones', 'Drain stops new pods; cordon deletes the node', 'Cordon is only for control plane nodes'], answer: 1, why: 'Cordon leaves running pods alone. Drain cordons the node and then evicts its pods so they restart elsewhere.' }
  ],
  docs: [
    { label: 'Assigning Pods to Nodes', url: 'https://kubernetes.io/docs/concepts/scheduling-eviction/assign-pod-node/' },
    { label: 'Taints and Tolerations', url: 'https://kubernetes.io/docs/concepts/scheduling-eviction/taint-and-toleration/' },
    { label: 'Safely Drain a Node', url: 'https://kubernetes.io/docs/tasks/administer-cluster/safely-drain-node/' }
  ]
});
