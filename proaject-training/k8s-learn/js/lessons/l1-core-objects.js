/* Level 1: Core Objects (Pods, Labels, ReplicaSets, Deployments, Rolling updates, Namespaces) */

/* ---------- 101: Pods ---------- */
window.LESSONS.push({
  id: 'pods',
  level: 1,
  order: 101,
  title: 'Pods',
  minutes: 10,
  analogy: 'Think of a <b>pea pod</b>. The pod is the shell, and the peas inside share the same little home. A Kubernetes Pod is a shell around one container (usually) or a few tightly linked containers that must live and travel together. <b>Kubernetes never runs a bare container. It runs Pods.</b>',
  concept:
    '<p>A <b>Pod</b> is the smallest thing you can create and run in Kubernetes. It wraps one or more <b>containers</b> and gives them a shared home:</p>' +
    '<ul><li><b>One network identity.</b> All containers in a Pod share one IP address and can talk to each other on <code>localhost</code>.</li>' +
    '<li><b>Shared storage.</b> Containers in a Pod can mount the same volumes and share files.</li>' +
    '<li><b>One schedule.</b> The whole Pod lands on a single node (machine) and is started and stopped together.</li></ul>' +
    '<p>Most Pods hold <b>one</b> container. You add a second one only when it is a helper that must sit right beside the main app (for example, something that ships its log files elsewhere).</p>' +
    '<p>A Pod moves through <b>phases</b>. You see the current one in the <code>STATUS</code> column of <code>kubectl get pods</code> (which can also show more detailed states such as <code>CrashLoopBackOff</code>):</p>' +
    '<ul><li><b>Pending</b>: accepted, but not running yet (waiting for a node, or downloading the image).</li>' +
    '<li><b>Running</b>: placed on a node and at least one container is running.</li>' +
    '<li><b>Succeeded</b>: all containers finished successfully and will not restart (typical for one-off jobs).</li>' +
    '<li><b>Failed</b>: all containers stopped and at least one failed.</li>' +
    '<li><b>Unknown</b>: the state cannot be read, usually because the node is unreachable.</li></ul>' +
    '<p><code>restartPolicy</code> says what happens when a container exits: <code>Always</code> (the default), <code>OnFailure</code>, or <code>Never</code>. This restarts the <i>container</i> inside the same Pod. It does not create a new Pod.</p>' +
    '<div class="callout warn"><b>Why you rarely create bare Pods</b><p>A Pod is <i>disposable</i>. If you delete it, or its node dies, nothing recreates it. Nobody is watching it. In real life you let a <b>Deployment</b> (coming up soon) create Pods for you, so lost ones are replaced automatically. Bare Pods are fine for learning and quick tests.</p></div>',
  diagram: [
    D.nest({
      title: 'One Pod, shared home',
      groups: [
        { title: 'Pod: web-pod', kind: 'pod', items: [
          { label: 'web (nginx)', sub: 'main app', kind: 'pod' },
          { label: 'log-shipper', sub: 'helper container', kind: 'pod' },
          { label: 'Shared IP + files', sub: '10.244.1.7', kind: 'store' }
        ] }
      ],
      caption: 'Containers in one Pod share a single IP address and storage, and always run on the same node.'
    })
  ],
  example: {
    title: 'A Pod for the shop website',
    explain: '<p>This file describes one Pod running one nginx container. A Pod spec lists its containers under <code>spec.containers</code>.</p>',
    file: 'web-pod.yaml',
    yaml:
`apiVersion: v1
kind: Pod
metadata:
  name: web-pod          # the Pod's name
  labels:
    app: web             # a tag we can use to find it later
spec:
  restartPolicy: Always  # restart the container if it exits (default)
  containers:
    - name: web          # container name inside the Pod
      image: nginx:1.27  # image to run
      ports:
        - containerPort: 80   # port the app listens on`,
    notes: [
      '<code>kind: Pod</code> with <code>apiVersion: v1</code>: Pods are part of the core API group.',
      '<code>containers</code> is a list. Add a second item to run a second container in the same Pod.',
      '<code>restartPolicy: Always</code> is the default. Use <code>Never</code> or <code>OnFailure</code> for one-off tasks.'
    ],
    commands: [
      { cmd: 'kubectl apply -f web-pod.yaml', output: 'pod/web-pod created' },
      { cmd: 'kubectl get pods -o wide', output: 'NAME      READY   STATUS    RESTARTS   AGE   IP           NODE\nweb-pod   1/1     Running   0          20s   10.244.1.7   worker-1', note: 'Wide output adds the Pod IP and the node it landed on.' },
      { cmd: 'kubectl delete pod web-pod', output: 'pod "web-pod" deleted', note: 'Gone for good. Nothing brings it back.' }
    ]
  },
  tryIt: [
    { task: 'Run a single Pod:', cmd: 'kubectl run web-pod --image=nginx' },
    { task: 'List Pods with extra detail (IP and node):', cmd: 'kubectl get pods -o wide' },
    { task: 'Look inside it. Read the Status, Node and Containers sections:', cmd: 'kubectl describe pod web-pod' },
    { task: 'Delete it:', cmd: 'kubectl delete pod web-pod' },
    { task: 'Check again. It does NOT come back, because nothing owns it:', cmd: 'kubectl get pods' }
  ],
  tryNote: 'On a real cluster you would usually write a YAML file and run <code>kubectl apply -f web-pod.yaml</code>. <code>kubectl run</code> is a quick shortcut that creates a bare Pod.',
  mistakes: [
    'Putting the frontend and the database in the same Pod. Containers in one Pod are scaled and placed together, so put unrelated parts in separate Pods.',
    'Expecting a deleted bare Pod to return. Only a controller such as a Deployment recreates Pods.',
    'Confusing a container restart with a new Pod. <code>restartPolicy</code> restarts containers in the same Pod; the Pod keeps its name and IP.'
  ],
  quiz: [
    { q: 'What do containers inside one Pod share?', options: ['Nothing, they are fully isolated', 'One IP address and optional shared storage', 'Only their image', 'The same node as every other Pod'], answer: 1, why: 'They share the Pod\'s network identity (so they can use localhost) and can mount shared volumes.' },
    { q: 'You delete a bare Pod you created with kubectl run. What happens?', options: ['Kubernetes recreates it right away', 'It is recreated after 5 minutes', 'It is gone, since nothing manages it', 'It moves to another namespace'], answer: 2, why: 'Only controllers like ReplicaSets and Deployments recreate Pods. A bare Pod has no owner.' },
    { q: 'Which is the default restartPolicy?', options: ['Never', 'OnFailure', 'Once', 'Always'], answer: 3, why: 'The default is Always: if a container exits, the kubelet restarts it.' }
  ],
  docs: [
    { label: 'Pods', url: 'https://kubernetes.io/docs/concepts/workloads/pods/' },
    { label: 'Kubernetes Basics tutorial', url: 'https://kubernetes.io/docs/tutorials/kubernetes-basics/' }
  ]
});

/* ---------- 102: Labels and selectors ---------- */
window.LESSONS.push({
  id: 'labels-selectors',
  level: 1,
  order: 102,
  title: 'Labels and Selectors',
  minutes: 9,
  analogy: 'Picture <b>coloured stickers on moving boxes</b>. A red sticker means "kitchen", blue means "bedroom". Movers do not read every box. They just say "bring me all the red ones". <b>Labels are the stickers, and a selector is the request "give me everything with this sticker".</b>',
  concept:
    '<p>A <b>label</b> is a key/value tag you attach to an object, for example <code>app: web</code> or <code>tier: frontend</code>. Labels carry no meaning by themselves. They exist so other parts of Kubernetes can <b>find groups of objects</b>.</p>' +
    '<p>A <b>selector</b> is a query over labels. The simplest kind is an <b>equality selector</b>: "all Pods where <code>app</code> equals <code>web</code>".</p>' +
    '<p>This is how Kubernetes wires things together:</p>' +
    '<ul><li>A <b>ReplicaSet</b> or <b>Deployment</b> uses a selector to know which Pods are "its" Pods, so it can count them.</li>' +
    '<li>A <b>Service</b> uses a selector to know which Pods should receive traffic.</li>' +
    '<li>You use selectors on the command line: <code>kubectl get pods -l app=web</code>.</li></ul>' +
    '<p>Labels are <b>not unique</b>. Many objects can share one label, and one object can carry many labels.</p>' +
    '<div class="callout tip"><b>Pick labels early</b><p>A common pattern is <code>app</code> (which application), <code>tier</code> (frontend or backend) and <code>env</code> (dev or prod). Good labels make it easy to find things later.</p></div>' +
    '<div class="callout warn"><b>Typos break things silently</b><p>If a selector says <code>app=web</code> but the Pods say <code>app=webb</code>, nothing matches. No error appears. The Service just sends traffic nowhere.</p></div>',
  diagram: [
    D.nest({
      title: 'Pods grouped by label',
      groups: [
        { title: 'app=web', kind: 'svc', items: [
          { label: 'web-pod-1', sub: 'app=web', kind: 'pod' },
          { label: 'web-pod-2', sub: 'app=web', kind: 'pod' }
        ] },
        { title: 'app=api', kind: 'svc', items: [
          { label: 'api-pod-1', sub: 'app=api', kind: 'pod' },
          { label: 'api-pod-2', sub: 'app=api', kind: 'pod' }
        ] },
        { title: 'app=db', kind: 'svc', items: [
          { label: 'db-pod-1', sub: 'app=db', kind: 'pod' }
        ] }
      ],
      caption: 'A selector such as app=api picks out exactly the Pods that carry that label.'
    })
  ],
  example: {
    title: 'A Pod with labels, and a selector that finds it',
    explain: '<p>The Pod below has two labels. The Service underneath uses a <code>selector</code> to send traffic to every Pod with <code>app: web</code>.</p>',
    file: 'labels.yaml',
    yaml:
`apiVersion: v1
kind: Pod
metadata:
  name: web-pod
  labels:
    app: web          # which application
    tier: frontend    # which layer
spec:
  containers:
    - name: web
      image: nginx:1.27
---
apiVersion: v1
kind: Service
metadata:
  name: web-svc
spec:
  selector:
    app: web          # equality selector: Pods where app == web
  ports:
    - port: 80`,
    notes: [
      '<code>labels</code> sit under <code>metadata</code>. Keys and values are short strings.',
      '<code>selector: app: web</code> in the Service matches any Pod carrying that label, whatever its name.',
      'The Pod also has <code>tier: frontend</code>. Extra labels do not hurt a selector that does not mention them.'
    ],
    commands: [
      { cmd: 'kubectl get pods --show-labels', output: 'NAME      READY   STATUS    RESTARTS   AGE   LABELS\nweb-pod   1/1     Running   0          1m    app=web,tier=frontend' },
      { cmd: 'kubectl get pods -l app=web', output: 'NAME      READY   STATUS    RESTARTS   AGE\nweb-pod   1/1     Running   0          1m', note: '-l filters by an equality selector.' },
      { cmd: 'kubectl label pod web-pod env=prod', output: 'pod/web-pod labeled', note: 'Adds a new label on a live object. To change a label that already exists, add <code>--overwrite</code> (for example <code>env=staging --overwrite</code>).' }
    ]
  },
  tryIt: [
    { task: 'Create a Deployment with 2 pods. The sandbox labels its Pods app=NAME:', cmd: 'kubectl create deployment web --image=nginx --replicas=2' },
    { task: 'List the Pods. Their names all start with the Deployment name:', cmd: 'kubectl get pods' },
    { task: 'Describe the Deployment and find the <b>Selector</b> line. It should read app=web:', cmd: 'kubectl describe deployment web' },
    { task: 'Create a second app to compare. It gets its own label, app=api:', cmd: 'kubectl create deployment api --image=nginx' },
    { task: 'Describe it too. A different Selector means a different group of Pods:', cmd: 'kubectl describe deployment api' }
  ],
  tryNote: 'The sandbox cannot filter with <code>-l</code> or show labels, so we read the <b>Selector</b> line in <code>describe deployment</code> instead. On a real cluster, <code>kubectl get pods -l app=web</code> and <code>--show-labels</code> work as shown in the example commands.',
  mistakes: [
    'Mismatched labels between a Service or Deployment selector and the Pods. They silently match nothing.',
    'Thinking the name of a Pod matters for matching. Selectors only look at labels.',
    'Using a label to store long or sensitive text. Labels are short identifiers, not a notebook.'
  ],
  quiz: [
    { q: 'What is a label?', options: ['A unique ID for one object', 'A key/value tag used to group and find objects', 'A comment that Kubernetes ignores completely', 'The name of a container image'], answer: 1, why: 'Labels are free-form key/value tags. Other objects use them to select groups.' },
    { q: 'A Service has selector app=web. Which Pods receive its traffic?', options: ['Pods whose name contains "web"', 'All Pods in the namespace', 'Pods carrying the label app=web', 'Only the oldest Pod'], answer: 2, why: 'Selectors match labels only. Names are irrelevant.' },
    { q: 'Two Pods have the same label app=web. Is that allowed?', options: ['No, labels must be unique', 'Only if they are on different nodes', 'Only inside a Deployment', 'Yes, labels are not unique, which is how groups work'], answer: 3, why: 'Sharing a label is the whole point. Names must be unique, labels are not.' }
  ],
  docs: [
    { label: 'Labels and Selectors', url: 'https://kubernetes.io/docs/concepts/overview/working-with-objects/labels/' },
    { label: 'Service', url: 'https://kubernetes.io/docs/concepts/services-networking/service/' }
  ]
});

/* ---------- 103: ReplicaSets ---------- */
window.LESSONS.push({
  id: 'replicasets',
  level: 1,
  order: 103,
  title: 'ReplicaSets',
  minutes: 9,
  analogy: 'Think of a <b>shop manager who must always have 3 cashiers on the floor</b>. If one cashier goes home sick, the manager immediately calls in a replacement. If too many show up, one is sent home. The manager does not care who the cashiers are, only that there are exactly 3. <b>A ReplicaSet is that manager for Pods.</b>',
  concept:
    '<p>A <b>ReplicaSet</b> keeps a stable number of identical Pods running. You tell it three things:</p>' +
    '<ul><li><b>replicas</b>: how many Pods you want (for example 3).</li>' +
    '<li><b>selector</b>: which Pods (by label) it is responsible for counting.</li>' +
    '<li><b>template</b>: the blueprint used to create new Pods.</li></ul>' +
    '<p>It runs a simple loop: <i>count the Pods that match the selector. Too few? Create some from the template. Too many? Delete some.</i> This is <b>self-healing</b>. If a Pod crashes, is deleted, or its node dies, the ReplicaSet notices the count dropped and makes a replacement.</p>' +
    '<p>Notice that this fixes the problem from the Pods lesson: a bare Pod is never replaced, but a Pod owned by a ReplicaSet is.</p>' +
    '<div class="callout tip"><b>You will not use ReplicaSets directly</b><p>A ReplicaSet only keeps a number of Pods alive. It cannot do a safe update to a new image version. A <b>Deployment</b> sits on top of it and adds updates and rollbacks. So in practice you create Deployments, and the Deployment creates and manages ReplicaSets for you. Know what a ReplicaSet is, but let a Deployment drive it.</p></div>',
  diagram: [
    D.flow([
      { label: 'Pod crashes', sub: 'only 2 of 3 left', kind: 'pod', arrow: 'count drops' },
      { label: 'ReplicaSet', sub: 'wants 3, sees 2', kind: 'control', arrow: 'uses template' },
      { label: 'New Pod', sub: 'created from blueprint', kind: 'pod', arrow: 'ready' },
      { label: 'Back to 3', sub: '3 of 3 running', kind: 'pod' }
    ], { caption: 'Self-healing: the ReplicaSet keeps comparing the Pods it counts with the number you asked for.' })
  ],
  example: {
    title: 'A ReplicaSet that keeps 3 web Pods alive',
    explain: '<p>This is what a ReplicaSet looks like. You will normally get one automatically from a Deployment, but reading it shows how the pieces fit.</p>',
    file: 'web-rs.yaml',
    yaml:
`apiVersion: apps/v1
kind: ReplicaSet
metadata:
  name: web-rs
spec:
  replicas: 3              # DESIRED: 3 Pods
  selector:
    matchLabels:
      app: web             # count Pods with this label
  template:                # blueprint for new Pods
    metadata:
      labels:
        app: web           # must match the selector above
    spec:
      containers:
        - name: web
          image: nginx:1.27`,
    notes: [
      '<code>replicas: 3</code> is the wish. Change it and the ReplicaSet adds or removes Pods.',
      '<code>selector.matchLabels</code> must match the labels in <code>template.metadata.labels</code>, or Kubernetes rejects the object.',
      '<code>template</code> is a Pod blueprint. Each new Pod is stamped from it.'
    ],
    commands: [
      { cmd: 'kubectl get replicasets', output: 'NAME     DESIRED   CURRENT   READY   AGE\nweb-rs   3         3         3       45s' },
      { cmd: 'kubectl delete pod web-rs-4xk2p', output: 'pod "web-rs-4xk2p" deleted', note: 'The ReplicaSet notices and starts a replacement at once.' }
    ]
  },
  tryIt: [
    { task: 'Create a Deployment with 3 replicas (it creates a ReplicaSet behind the scenes):', cmd: 'kubectl create deployment web --image=nginx --replicas=3' },
    { task: 'List the Pods. Note the three names:', cmd: 'kubectl get pods' },
    { task: 'Delete one Pod. Copy a name from above:', cmd: 'kubectl delete pod <pod-name>' },
    { task: 'List again. A replacement has appeared, so you are back to 3:', cmd: 'kubectl get pods' },
    { task: 'Now change your wish to 5 Pods:', cmd: 'kubectl scale deployment web --replicas=5' }
  ],
  tryNote: 'The sandbox has no <code>get replicasets</code>, so we drive the ReplicaSet through a Deployment, which is also what you do in real life. On a real cluster you can run <code>kubectl get replicasets</code> to see it.',
  mistakes: [
    'Creating ReplicaSets by hand for apps that will need updates. Use a Deployment so you get rolling updates and rollbacks.',
    'A selector that does not match the template labels. The ReplicaSet could never count its own Pods.',
    'Editing a ReplicaSet\'s image and expecting running Pods to change. Existing Pods are not updated; only new Pods use the new template.'
  ],
  quiz: [
    { q: 'What is the main job of a ReplicaSet?', options: ['Build container images', 'Keep a set number of identical Pods running', 'Route traffic to Pods', 'Store configuration'], answer: 1, why: 'It continuously compares the number of matching Pods with the desired replicas and fixes the difference.' },
    { q: 'A ReplicaSet wants 3 Pods and sees 2. What does it do?', options: ['Waits for an admin', 'Deletes the existing Pods', 'Creates one new Pod from its template', 'Changes the selector'], answer: 2, why: 'That is self-healing: it creates the missing Pod from the template.' },
    { q: 'Why do people use Deployments instead of ReplicaSets directly?', options: ['ReplicaSets cannot run Pods', 'Deployments are faster at starting Pods', 'ReplicaSets are deprecated and removed', 'Deployments add safe updates and rollbacks on top of ReplicaSets'], answer: 3, why: 'A Deployment manages ReplicaSets for you and adds rolling updates and rollback.' }
  ],
  docs: [
    { label: 'ReplicaSet', url: 'https://kubernetes.io/docs/concepts/workloads/controllers/replicaset/' },
    { label: 'Deployment', url: 'https://kubernetes.io/docs/concepts/workloads/controllers/deployment/' }
  ]
});

/* ---------- 104: Deployments ---------- */
window.LESSONS.push({
  id: 'deployments',
  level: 1,
  order: 104,
  title: 'Deployments',
  minutes: 10,
  analogy: 'A Deployment is like a <b>regional store director</b>. The director does not serve customers or even manage cashiers day to day. They tell a store manager (the ReplicaSet), "keep 3 cashiers on the floor", and the manager handles the staff. When a new uniform is introduced, the director opens a new team and retires the old one smoothly.',
  concept:
    '<p>A <b>Deployment</b> is the object you use most to run an app. It sits on top of the objects you already met, forming a chain of ownership:</p>' +
    '<ul><li>The <b>Deployment</b> holds your desired state: the image, the number of replicas, the update strategy.</li>' +
    '<li>It creates and owns a <b>ReplicaSet</b>, which keeps the right number of Pods alive.</li>' +
    '<li>The ReplicaSet creates and owns the <b>Pods</b>.</li></ul>' +
    '<p>Deployments give you <b>declarative updates</b>: you change the wish (a new image, or more replicas) and Kubernetes works out the steps. They add three things a plain ReplicaSet cannot:</p>' +
    '<ul><li><b>Scaling</b>: change <code>replicas</code> and Pods are added or removed.</li>' +
    '<li><b>Rolling updates</b>: switch to a new image version gradually, with no downtime (next lesson).</li>' +
    '<li><b>Rollback</b>: go back to a previous version if the new one is broken.</li></ul>' +
    '<p>When you update a Deployment, it creates a <b>new ReplicaSet</b> for the new Pod template and shrinks the old one. That is why Pod names look like <code>web-7d9c6b8f5d-4xk2p</code>: the Deployment name, then the ReplicaSet\'s hash, then a random Pod suffix.</p>' +
    '<div class="callout tip"><b>Rule of thumb</b><p>For a stateless app (a website, an API), start with a Deployment. Do not create Pods or ReplicaSets yourself.</p></div>',
  diagram: [
    D.nest({
      title: 'Who owns what',
      groups: [
        { title: 'Deployment: web', kind: 'control', items: [
          { label: 'replicas: 3', sub: 'image: nginx:1.27', kind: 'control' },
          { label: 'ReplicaSet', sub: 'web-7d9c6b8f5d', kind: 'svc' },
          { label: 'owns 3 Pods', sub: 'below', kind: 'pod' }
        ] },
        { title: 'ReplicaSet', kind: 'svc', items: [
          { label: 'Pod web-...-4xk2p', sub: 'Running', kind: 'pod' },
          { label: 'Pod web-...-9mtrq', sub: 'Running', kind: 'pod' },
          { label: 'Pod web-...-hz6vw', sub: 'Running', kind: 'pod' }
        ] }
      ],
      gw: 230,
      caption: 'Deployment owns a ReplicaSet, and the ReplicaSet owns the Pods. Delete the Deployment and everything below it goes too.'
    })
  ],
  example: {
    title: 'A Deployment for the shop web front end',
    explain: '<p>This is the same shape you saw in the first lesson. Now you know every part of it.</p>',
    file: 'web-deploy.yaml',
    yaml:
`apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
spec:
  replicas: 3              # how many Pods to keep running
  selector:
    matchLabels:
      app: web             # which Pods this Deployment owns
  template:                # blueprint for the Pods
    metadata:
      labels:
        app: web
    spec:
      containers:
        - name: web
          image: nginx:1.27
          ports:
            - containerPort: 80`,
    notes: [
      'The shape matches a ReplicaSet. The difference is <code>kind: Deployment</code> and the extra powers it brings.',
      'Change <code>replicas</code> and re-apply to scale. Change <code>image</code> to roll out a new version.',
      'Pods are created from <code>template</code>. Changing the template triggers a rollout.'
    ],
    commands: [
      { cmd: 'kubectl apply -f web-deploy.yaml', output: 'deployment.apps/web created' },
      { cmd: 'kubectl get deployments', output: 'NAME   READY   UP-TO-DATE   AVAILABLE   AGE\nweb    3/3     3            3           30s' },
      { cmd: 'kubectl scale deployment web --replicas=5', output: 'deployment.apps/web scaled' }
    ]
  },
  tryIt: [
    { task: 'Create a Deployment with 2 replicas:', cmd: 'kubectl create deployment web --image=nginx --replicas=2' },
    { task: 'Check the Deployment and its Pods:', cmd: 'kubectl get deployments' },
    { task: 'Scale up to 4:', cmd: 'kubectl scale deployment web --replicas=4' },
    { task: 'Scale down to 1. Kubernetes removes the extras:', cmd: 'kubectl scale deployment web --replicas=1' },
    { task: 'Describe it. Look at Replicas, Selector and the Pod template:', cmd: 'kubectl describe deployment web' }
  ],
  tryNote: 'On a real cluster you would apply a YAML file. The usual way to scale is also to edit <code>replicas</code> in the file and apply it again, which keeps your file the single source of truth.',
  mistakes: [
    'Deleting Pods one by one to "restart" an app. The ReplicaSet recreates them, so change the Deployment instead if you want a real change.',
    'Scaling a Deployment by hand with <code>kubectl scale</code> but leaving a different number in your YAML. The next apply puts it back.',
    'Using a Deployment for something that needs stable identity or its own disk per copy, like a database. That needs a different object (StatefulSet, later).'
  ],
  quiz: [
    { q: 'Which object does a Deployment create to manage Pods?', options: ['A Service', 'A ReplicaSet', 'A Namespace', 'A Node'], answer: 1, why: 'Deployment owns ReplicaSet, and ReplicaSet owns Pods.' },
    { q: 'You change the image in a Deployment\'s template. What happens?', options: ['Nothing until you restart the cluster', 'Existing Pods change image in place', 'A new ReplicaSet is created and Pods are rolled over to it', 'The Deployment is deleted'], answer: 2, why: 'A template change triggers a rollout: a new ReplicaSet scales up while the old one scales down.' },
    { q: 'What happens to Pods when you delete their Deployment?', options: ['They are deleted along with the ReplicaSet', 'They keep running forever', 'They move to the default namespace', 'They become bare Pods'], answer: 0, why: 'Owned objects are cleaned up when the owner is deleted.' }
  ],
  docs: [
    { label: 'Deployments', url: 'https://kubernetes.io/docs/concepts/workloads/controllers/deployment/' },
    { label: 'Kubernetes Basics tutorial', url: 'https://kubernetes.io/docs/tutorials/kubernetes-basics/' }
  ]
});

/* ---------- 105: Rolling updates and rollbacks ---------- */
window.LESSONS.push({
  id: 'rolling-updates',
  level: 1,
  order: 105,
  title: 'Rolling Updates and Rollbacks',
  minutes: 11,
  analogy: 'Imagine <b>changing the tyres on a bus while it keeps driving</b>, one wheel at a time. You never stop the bus, and if the new tyre is faulty you put the old one back. A rolling update swaps old Pods for new ones a few at a time, so your app stays up the whole time.',
  concept:
    '<p>When you change a Deployment\'s Pod template (usually the image tag), Kubernetes does a <b>rolling update</b>. It starts a few new Pods, waits until they are ready, then stops some old ones, and repeats until all Pods are the new version.</p>' +
    '<p>Two settings control the speed and safety. Both default to 25%:</p>' +
    '<ul><li><b>maxSurge</b>: how many <i>extra</i> Pods may exist above your replica count during the update. Higher means faster, but uses more resources.</li>' +
    '<li><b>maxUnavailable</b>: how many Pods may be <i>missing</i> (not ready) during the update. Lower means safer capacity.</li></ul>' +
    '<p>Example: 4 replicas, <code>maxSurge: 1</code>, <code>maxUnavailable: 0</code>. Kubernetes adds one new Pod (5 total), waits for it to become ready, removes one old Pod (back to 4), and repeats. You never drop below 4 working Pods.</p>' +
    '<p>The commands you need:</p>' +
    '<ul><li><code>kubectl set image deployment/web web=nginx:1.27</code> starts an update.</li>' +
    '<li><code>kubectl rollout status deployment/web</code> shows progress.</li>' +
    '<li><code>kubectl rollout history deployment/web</code> lists past revisions.</li>' +
    '<li><code>kubectl rollout undo deployment/web</code> goes back to the previous revision.</li></ul>' +
    '<div class="callout warn"><b>What a bad image tag looks like</b><p>If you typo the tag (say <code>nginx:1.277</code>), the new Pods cannot download their image. They show <code>ErrImagePull</code>, then <code>ImagePullBackOff</code>. The rollout gets stuck. Because new Pods never become ready, Kubernetes removes at most <code>maxUnavailable</code> old Pods and then stops, so the remaining old Pods keep serving (at reduced capacity; with <code>maxUnavailable: 0</code> none are removed). Fix it with <code>kubectl rollout undo</code>.</p></div>',
  diagram: [
    D.flow([
      { label: 'Start', sub: '3 old Pods (v1)', kind: 'pod', arrow: 'surge +1' },
      { label: 'New Pod starts', sub: '3 old + 1 new', kind: 'pod', arrow: 'new is ready' },
      { label: 'Old Pod stops', sub: '2 old + 1 new', kind: 'node', arrow: 'repeat' },
      { label: 'Keep swapping', sub: '1 old + 2 new', kind: 'node', arrow: 'last old gone' },
      { label: 'Done', sub: '3 new Pods (v2)', kind: 'svc' }
    ], { caption: 'Pods are replaced a few at a time, so some version is always serving traffic.' })
  ],
  example: {
    title: 'Updating the shop web app and undoing a mistake',
    explain: '<p>The strategy lives under the Deployment <code>spec</code>. You usually leave the defaults, but here they are spelled out. The Deployment starts on <code>nginx:1.26</code> (revision 1); the commands below update it to <code>nginx:1.27</code> (revision 2).</p>',
    file: 'web-deploy.yaml',
    yaml:
`apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
spec:
  replicas: 4
  strategy:
    type: RollingUpdate        # the default strategy
    rollingUpdate:
      maxSurge: 1              # at most 1 extra Pod during update
      maxUnavailable: 0        # never go below 4 ready Pods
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
          image: nginx:1.26    # starting version; change the tag to roll out`,
    notes: [
      '<code>type: RollingUpdate</code> is the default. The other option, <code>Recreate</code>, stops all old Pods first and causes downtime.',
      '<code>maxSurge: 1</code> and <code>maxUnavailable: 0</code> means slow and safe: one new Pod at a time, never losing capacity.',
      'Values can be a number or a percentage such as <code>25%</code>.'
    ],
    commands: [
      { cmd: 'kubectl set image deployment/web web=nginx:1.27', output: 'deployment.apps/web image updated' },
      { cmd: 'kubectl rollout status deployment/web', output: 'Waiting for deployment "web" rollout to finish: 1 out of 4 new replicas have been updated...\nWaiting for deployment "web" rollout to finish: 3 of 4 updated replicas are available...\ndeployment "web" successfully rolled out' },
      { cmd: 'kubectl rollout history deployment/web', output: 'deployment.apps/web\nREVISION  CHANGE-CAUSE\n1         <none>\n2         <none>' },
      { cmd: 'kubectl rollout undo deployment/web', output: 'deployment.apps/web rolled back', note: 'Goes back to the previous revision.' }
    ]
  },
  tryIt: [
    { task: 'Create a Deployment running an older nginx:', cmd: 'kubectl create deployment web --image=nginx:1.25 --replicas=3' },
    { task: 'Roll out a newer version. The container is named nginx:', cmd: 'kubectl set image deployment/web nginx=nginx:1.27' },
    { task: 'Watch the rollout finish:', cmd: 'kubectl rollout status deployment/web' },
    { task: 'See the revisions Kubernetes remembers:', cmd: 'kubectl rollout history deployment/web' },
    { task: 'Changed your mind? Go back to the previous version:', cmd: 'kubectl rollout undo deployment/web' }
  ],
  tryNote: 'The sandbox names the container after the image (here <code>nginx</code>). On a real cluster the container name is whatever is in your YAML, so check with <code>kubectl describe deployment</code>. Real clusters also show Pods being replaced in <code>kubectl get pods</code> during the update.',
  mistakes: [
    'Using the <code>latest</code> tag. Changing what <code>latest</code> points to does not change the Deployment, so no rollout happens and you cannot tell which version runs.',
    'Setting <code>maxUnavailable</code> and <code>maxSurge</code> both to 0. Kubernetes needs room to move, so this combination is rejected.',
    'Forgetting to check <code>rollout status</code>. A typo in the tag leaves the rollout stuck with the update never finishing.'
  ],
  quiz: [
    { q: 'What does maxSurge control?', options: ['How many Pods can be unavailable', 'How many extra Pods may exist above the desired count during an update', 'How many revisions are kept', 'How long the update may take'], answer: 1, why: 'maxSurge is the allowance for extra Pods during a rollout. maxUnavailable is the allowance for missing ones.' },
    { q: 'You roll out an image with a mistyped tag. What happens to the running app?', options: ['New Pods fail with ImagePullBackOff, but old Pods keep serving', 'It goes down immediately', 'Kubernetes silently fixes the tag', 'All Pods restart in a loop'], answer: 0, why: 'New Pods never become ready, so the rollout stalls while the old ready Pods keep serving. Run rollout undo to recover.' },
    { q: 'Which command returns to the previous version?', options: ['kubectl rollout status', 'kubectl rollout back', 'kubectl delete deployment', 'kubectl rollout undo'], answer: 3, why: '<code>rollout undo</code> rolls back to the previous revision.' }
  ],
  docs: [
    { label: 'Deployments: updating', url: 'https://kubernetes.io/docs/concepts/workloads/controllers/deployment/' },
    { label: 'Kubernetes Basics: rolling update', url: 'https://kubernetes.io/docs/tutorials/kubernetes-basics/' }
  ]
});

/* ---------- 106: Namespaces ---------- */
window.LESSONS.push({
  id: 'namespaces',
  level: 1,
  order: 106,
  title: 'Namespaces',
  minutes: 8,
  analogy: 'A big office building has <b>separate floors for each department</b>. Two departments can both have a "meeting room 1" without confusion, because each is on its own floor. <b>Namespaces are floors in your cluster.</b> They share one building (the cluster) but keep names and resources organised. Floors are not locked doors, though.',
  concept:
    '<p>A <b>namespace</b> is a way to divide one cluster into several <b>virtual clusters</b>. Objects such as Pods, Deployments and Services live inside a namespace. Names only need to be unique <i>within</i> a namespace, so <code>web</code> can exist in both <code>dev</code> and <code>prod</code>.</p>' +
    '<p>Kubernetes starts with a few namespaces:</p>' +
    '<ul><li><b>default</b>: where your objects go if you do not say otherwise.</li>' +
    '<li><b>kube-system</b>: Kubernetes\' own components (DNS, proxies, and so on). Leave these alone.</li>' +
    '<li><b>kube-public</b> and <b>kube-node-lease</b>: special-purpose, rarely touched by beginners.</li></ul>' +
    '<p>Common uses are <b>one namespace per team</b> (shop-team, payments-team) or <b>per environment</b> (dev, staging, prod). Namespaces also let you attach resource quotas and permissions to a group of objects.</p>' +
    '<p>Use the <code>-n</code> flag to pick one, for example <code>kubectl get pods -n shop</code>, and <code>-A</code> (all namespaces) to see everything.</p>' +
    '<div class="callout warn"><b>What namespaces do NOT do</b><p>A namespace is <b>not a security boundary on its own</b>. By default, a Pod in one namespace can still reach Pods in another over the network. To actually restrict access you add <b>RBAC</b> (who may do what) and <b>NetworkPolicies</b> (who may talk to whom). Also, deleting a namespace deletes <b>everything inside it</b>.</p></div>',
  diagram: [
    D.nest({
      title: 'One cluster, three namespaces',
      groups: [
        { title: 'default', kind: 'node', items: [
          { label: 'web', sub: 'Deployment', kind: 'pod' }
        ] },
        { title: 'shop', kind: 'node', items: [
          { label: 'web', sub: 'Deployment', kind: 'pod' },
          { label: 'api', sub: 'Deployment', kind: 'pod' }
        ] },
        { title: 'kube-system', kind: 'control', items: [
          { label: 'coredns', sub: 'cluster DNS', kind: 'control' },
          { label: 'kube-proxy', sub: 'networking', kind: 'control' }
        ] }
      ],
      caption: 'The same name (web) can exist in two namespaces. kube-system holds the cluster\'s own parts.'
    })
  ],
  example: {
    title: 'Giving the shop team its own namespace',
    explain: '<p>A namespace is a tiny object. You create it, then place other objects into it with <code>metadata.namespace</code> or the <code>-n</code> flag.</p>',
    file: 'shop-ns.yaml',
    yaml:
`apiVersion: v1
kind: Namespace
metadata:
  name: shop              # the new virtual cluster
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
  namespace: shop         # place this Deployment inside "shop"
spec:
  replicas: 2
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
          image: nginx:1.27`,
    notes: [
      '<code>kind: Namespace</code> only needs a name.',
      '<code>metadata.namespace: shop</code> puts the Deployment in that namespace. Without it, it goes to <code>default</code> (or whichever namespace you pass with <code>-n</code>).',
      'You can combine several objects in one file by separating them with <code>---</code>.'
    ],
    commands: [
      { cmd: 'kubectl get namespaces', output: 'NAME              STATUS   AGE\ndefault           Active   12d\nkube-node-lease   Active   12d\nkube-public      Active   12d\nkube-system       Active   12d\nshop              Active   10s' },
      { cmd: 'kubectl get pods -n shop', output: 'NAME                   READY   STATUS    RESTARTS   AGE\nweb-7d9c6b8f5d-4xk2p   1/1     Running   0          8s\nweb-7d9c6b8f5d-9mtrq   1/1     Running   0          8s' },
      { cmd: 'kubectl get pods -A', output: 'NAMESPACE     NAME                       READY   STATUS    RESTARTS   AGE\nkube-system   coredns-5dd5756b68-8xk7p   1/1     Running   0          12d\nshop          web-7d9c6b8f5d-4xk2p       1/1     Running   0          20s', note: 'Output shortened. -A lists Pods from every namespace.' }
    ]
  },
  tryIt: [
    { task: 'Create a namespace for the shop team:', cmd: 'kubectl create namespace shop' },
    { task: 'Create a Deployment inside it with the -n flag:', cmd: 'kubectl create deployment web --image=nginx --replicas=2 -n shop' },
    { task: 'Plain get pods only shows the default namespace, so it will not list them:', cmd: 'kubectl get pods' },
    { task: 'Ask for all namespaces at once:', cmd: 'kubectl get pods -A' },
    { task: 'Clean up. Deleting the namespace removes everything inside it:', cmd: 'kubectl delete namespace shop' }
  ],
  tryNote: 'On a real cluster you would also see system Pods from <code>kube-system</code> in <code>get pods -A</code>. Be careful: <code>kubectl delete namespace</code> is permanent and removes every object in it.',
  mistakes: [
    'Forgetting <code>-n</code>. You create or look for objects in <code>default</code> and wonder where your Pods are.',
    'Treating namespaces as a security wall. Without RBAC and NetworkPolicies, Pods can still reach each other across namespaces.',
    'Deleting a namespace to remove "one thing". It deletes everything in it, including Deployments and Services.'
  ],
  quiz: [
    { q: 'You run kubectl get pods and see nothing, but your app is deployed. What is a likely cause?', options: ['Kubernetes hides new Pods for a minute', 'The app is in another namespace, so you need -n NAME or -A', 'Pods only appear after a rollout', 'You need admin rights to list Pods'], answer: 1, why: 'Without -n, kubectl looks only at the current namespace (usually default). -A lists all of them.' },
    { q: 'Do namespaces by themselves stop Pods in one namespace reaching another?', options: ['Yes, they are fully isolated', 'Only for Services', 'No, you need RBAC and NetworkPolicies for real isolation', 'Only on cloud clusters'], answer: 2, why: 'Namespaces organise names and resources. Isolation needs extra controls.' },
    { q: 'What happens when you delete a namespace?', options: ['Everything inside it is deleted too', 'Only the namespace label is removed', 'Its Pods move to default', 'Nothing, the delete is refused'], answer: 0, why: 'Deleting a namespace cascades to all objects inside it.' }
  ],
  docs: [
    { label: 'Namespaces', url: 'https://kubernetes.io/docs/concepts/overview/working-with-objects/namespaces/' },
    { label: 'kubectl quick reference', url: 'https://kubernetes.io/docs/reference/kubectl/quick-reference/' }
  ]
});
