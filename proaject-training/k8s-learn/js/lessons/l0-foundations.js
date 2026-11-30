/* Level 0: Foundations (orders 2-5) */

/* ---------- 2. Containers recap ---------- */
window.LESSONS.push({
  id: 'containers-recap',
  level: 0,
  order: 2,
  title: 'Containers and images in 10 minutes',
  minutes: 10,
  analogy: 'Think of shipping containers on a cargo ship. Whatever is inside (bananas, laptops, furniture), the box has a standard size, so any ship, crane or truck can carry it. A software container works the same way: <b>your app and everything it needs are sealed in a standard box that runs the same on any machine.</b>',
  concept:
    '<p>A <b>container</b> is a normal process on a machine, wrapped so that it only sees its own files, its own network and its own slice of CPU and memory. It feels like a tiny private computer, but it is just an isolated process.</p>' +
    '<p><b>Container vs virtual machine (VM).</b> A VM carries a whole operating system, so it is big and slow to start (often minutes). Containers share the host machine\'s operating system kernel, so they are small and start in seconds.</p>' +
    '<ul><li><b>Image</b>: a read-only package (a recipe plus ingredients) holding your code, libraries and settings. It is built once.</li>' +
    '<li><b>Container</b>: a running copy made from an image. You can start many containers from one image, like many cakes from one recipe.</li>' +
    '<li><b>Registry</b>: a server that stores images so any machine can download them. Docker Hub is a well-known one. An image name looks like <code>nginx:1.27</code>: the name, a colon, then a <b>tag</b> (the version).</li></ul>' +
    '<p>The flow is: <b>build</b> an image, <b>push</b> it to a registry, then <b>pull</b> and <b>run</b> it anywhere.</p>' +
    '<div class="callout tip"><b>Why we need an orchestrator</b><p>Running one container with <code>docker run</code> is easy. Running 200 of them across 20 machines is not. Who restarts a crashed one? Who spreads them over machines? Who gives them stable addresses? That job is called <b>orchestration</b>, and Kubernetes does it.</p></div>',
  diagram: [
    D.flow([
      { label: 'Dockerfile', sub: 'the recipe', kind: 'user', arrow: 'build' },
      { label: 'Image', sub: 'shop-api:1.0', kind: 'store', arrow: 'push' },
      { label: 'Registry', sub: 'shared storage', kind: 'store', arrow: 'pull' },
      { label: 'Container', sub: 'running copy', kind: 'pod' }
    ], { caption: 'From recipe to running container: build once, run anywhere.' }),
    D.nest({
      title: 'One machine, one image, many containers',
      groups: [
        { title: 'Host machine', kind: 'node', items: [
          { label: 'Container A', sub: 'from shop-api:1.0', kind: 'pod' },
          { label: 'Container B', sub: 'from shop-api:1.0', kind: 'pod' },
          { label: 'Container C', sub: 'from nginx:1.27', kind: 'pod' }
        ] }
      ],
      caption: 'Containers share the host\'s kernel, so they start fast and stay small.'
    })
  ],
  example: {
    title: 'Packaging a tiny shop API as an image',
    explain: '<p>A <b>Dockerfile</b> is a text recipe for building an image. This one packages a small Node.js API for an online shop. You do not need to write one for this course, but it helps to see where images come from.</p>',
    file: 'Dockerfile',
    yaml:
`FROM node:20-alpine        # start from a small base image
WORKDIR /app               # folder inside the image
COPY package*.json ./      # copy dependency list
RUN npm install            # install dependencies at build time
COPY . .                   # copy our code
EXPOSE 3000                # the app listens on port 3000
CMD ["node", "server.js"]  # command run when the container starts`,
    notes: [
      '<code>FROM</code> picks the starting image. Every image is built on top of another one.',
      '<code>RUN</code> happens once, while building. <code>CMD</code> happens every time a container starts.',
      '<code>EXPOSE</code> documents the port. It is information for people and tools, it does not open anything by itself.'
    ],
    commands: [
      { cmd: 'docker build -t shop-api:1.0 .', output: '[+] Building 14.2s (9/9) FINISHED\n => naming to docker.io/library/shop-api:1.0', note: 'Builds the image from the Dockerfile.' },
      { cmd: 'docker run -d -p 8080:3000 shop-api:1.0', output: '3f9a1c7d2b84e5f6a0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3', note: 'Starts a container and maps port 8080 on your machine to port 3000 inside.' },
      { cmd: 'docker ps', output: 'CONTAINER ID   IMAGE          COMMAND                  STATUS         PORTS                    NAMES\n3f9a1c7d2b84   shop-api:1.0   "docker-entrypoint.s…"   Up 5 seconds   0.0.0.0:8080->3000/tcp   happy_lovelace' }
    ]
  },
  tryIt: [
    { task: 'Containers are managed by Kubernetes in the next lessons. First, see that the cluster starts empty:', cmd: 'kubectl get pods' },
    { task: 'Ask Kubernetes to run a container from the nginx image:', cmd: 'kubectl run web --image=nginx' },
    { task: 'See your container (wrapped in a pod). Run it twice until it is Running:', cmd: 'kubectl get pods' },
    { task: 'Look at which image it uses:', cmd: 'kubectl describe pod web' }
  ],
  tryNote: 'The sandbox does not run Docker, so there is no <code>docker build</code> here. A Kubernetes <i>pod</i> is a small wrapper around your container(s). You will meet pods properly in Level 1.',
  mistakes: [
    'Mixing up image and container. The image is the fixed recipe package, the container is a running copy of it.',
    'Thinking containers are tiny VMs with their own operating system. They share the host\'s kernel.',
    'Using the tag <code>latest</code> everywhere. It is a moving target, so two machines can pull different versions. Pin a version like <code>nginx:1.27</code>.'
  ],
  quiz: [
    { q: 'What is the main difference between a container and a VM?', options: ['Containers carry a full operating system each', 'Containers share the host kernel, so they are lighter and start faster', 'VMs cannot run on servers', 'Containers cannot run web apps'], answer: 1, why: 'A VM includes a whole guest OS. A container is an isolated process that shares the host kernel.' },
    { q: 'You build one image and start it three times. How many containers and images do you have?', options: ['3 images, 1 container', '1 image, 1 container', '3 images, 3 containers', '1 image, 3 containers'], answer: 3, why: 'An image is a template. Every start creates a new container from it.' },
    { q: 'Why is an orchestrator like Kubernetes needed?', options: ['To build images faster', 'To replace the registry', 'To restart, place, connect and scale many containers across machines', 'To make containers bigger'], answer: 2, why: 'Docker can run containers, but managing hundreds of them over many machines needs automation.' }
  ],
  docs: [
    { label: 'Kubernetes Components', url: 'https://kubernetes.io/docs/concepts/overview/components/' },
    { label: 'Kubernetes Basics tutorial', url: 'https://kubernetes.io/docs/tutorials/kubernetes-basics/' }
  ]
});

/* ---------- 3. Cluster architecture ---------- */
window.LESSONS.push({
  id: 'cluster-architecture',
  level: 0,
  order: 3,
  title: 'Cluster architecture',
  minutes: 12,
  analogy: 'Picture an airport. The <b>control tower</b> (a few people with radios and records) decides which plane lands where and keeps the master schedule. The <b>runways and gates</b> are where planes actually sit. <b>A Kubernetes cluster has a control plane (the tower) and worker nodes (the gates where your apps run).</b>',
  concept:
    '<p>A <b>cluster</b> is a set of machines working together. They come in two roles.</p>' +
    '<p><b>The control plane</b> is the brain. It makes decisions but usually does not run your apps:</p>' +
    '<ul><li><b>kube-apiserver</b>: the front door. Every request (from you, from other components) goes through it. It checks who you are and what you may do.</li>' +
    '<li><b>etcd</b>: the cluster\'s database. It stores all desired and current state. If etcd is lost, the cluster forgets everything, so it is backed up.</li>' +
    '<li><b>kube-scheduler</b>: picks which node should run each new pod, based on free CPU/memory and rules.</li>' +
    '<li><b>kube-controller-manager</b>: runs the control loops (called controllers) that compare desired vs actual state and fix differences.</li></ul>' +
    '<p><b>Worker nodes</b> are the machines that run your containers. Each node has:</p>' +
    '<ul><li><b>kubelet</b>: the node\'s agent. It watches the API server for pods assigned to its node and makes sure they run and stay healthy.</li>' +
    '<li><b>container runtime</b>: the software that actually starts containers (for example containerd or CRI-O).</li>' +
    '<li><b>kube-proxy</b>: sets up networking rules so traffic to a Service reaches the right pods.</li></ul>' +
    '<div class="callout tip"><b>Key rule</b><p>Only the API server talks to etcd. Everyone else talks to the API server. It is the single front door.</p></div>',
  diagram: [
    D.nest({
      title: 'Inside a cluster',
      groups: [
        { title: 'Control plane', kind: 'control', items: [
          { label: 'kube-apiserver', sub: 'front door', kind: 'control' },
          { label: 'etcd', sub: 'state database', kind: 'store' },
          { label: 'kube-scheduler', sub: 'picks a node', kind: 'control' },
          { label: 'controller-mgr', sub: 'control loops', kind: 'control' }
        ] },
        { title: 'Worker node', kind: 'node', items: [
          { label: 'kubelet', sub: 'node agent', kind: 'node' },
          { label: 'kube-proxy', sub: 'service networking', kind: 'node' },
          { label: 'container runtime', sub: 'starts containers', kind: 'node' },
          { label: 'Your pods', sub: 'web, api, db', kind: 'pod' }
        ] }
      ],
      caption: 'The control plane decides. Worker nodes run your pods.'
    }),
    D.flow([
      { label: 'You', sub: 'kubectl create deploy', kind: 'user', arrow: 'HTTPS request' },
      { label: 'API Server', sub: 'validates, saves', kind: 'control', arrow: 'write' },
      { label: 'etcd', sub: 'Deployment stored', kind: 'store', arrow: 'controllers + scheduler react' },
      { label: 'Scheduler', sub: 'assigns pod to node', kind: 'control', arrow: 'kubelet sees it' },
      { label: 'kubelet', sub: 'runtime starts pod', kind: 'node' }
    ], { caption: 'What happens when you create a Deployment, in five hops.' })
  ],
  example: {
    title: 'Tracing "create a Deployment" step by step',
    explain: '<p>You run one command. Here is what the cluster does behind the scenes, in order:</p>' +
      '<ol><li><b>kubectl</b> sends your request to the <b>API server</b>, which authenticates you, validates it and saves the Deployment in <b>etcd</b>.</li>' +
      '<li>The <b>Deployment controller</b> (inside the controller manager) notices a new Deployment and creates a <b>ReplicaSet</b>. The ReplicaSet controller then creates the <b>Pod</b> objects. They are not running yet: they have no node.</li>' +
      '<li>The <b>scheduler</b> sees pods with no node, picks the best node for each and records that choice through the API server.</li>' +
      '<li>The <b>kubelet</b> on that node sees "a pod is assigned to me", asks the <b>container runtime</b> to pull the image and start the container, then reports status back.</li></ol>' +
      '<p>Notice that no component calls another directly. Each one <b>watches the API server</b> and reacts to changes. You can see the trail in events.</p>',
    file: 'terminal',
    yaml:
`# You type one line:
kubectl create deployment shop-web --image=nginx:1.27

# The cluster then does, in order:
#  1. API server  -> saves Deployment in etcd
#  2. Controllers -> create ReplicaSet and Pod objects
#  3. Scheduler   -> assigns the Pod to a node
#  4. kubelet     -> runs the container via the runtime`,
    notes: [
      'A pod with no node assigned shows as <code>Pending</code>. Once the scheduler picks a node and the kubelet starts it, it becomes <code>Running</code>.',
      'Control plane components run as pods in the <code>kube-system</code> namespace on kubeadm, minikube and kind clusters. Managed services (EKS, GKE, AKS) run the control plane for you and hide it.'
    ],
    commands: [
      { cmd: 'kubectl create deployment shop-web --image=nginx:1.27', output: 'deployment.apps/shop-web created' },
      { cmd: 'kubectl get pods -n kube-system', output: 'NAME                               READY   STATUS    RESTARTS   AGE\ncoredns-7db6d8ff4d-x7k2p           1/1     Running   0          2d\netcd-minikube                      1/1     Running   0          2d\nkube-apiserver-minikube            1/1     Running   0          2d\nkube-controller-manager-minikube   1/1     Running   0          2d\nkube-proxy-q9z4w                   1/1     Running   0          2d\nkube-scheduler-minikube            1/1     Running   0          2d', note: 'On a minikube cluster you can see the control plane parts as pods.' },
      { cmd: 'kubectl describe pod shop-web-5c8d7f9b6-k2m4x', output: '...\nEvents:\n  Type    Reason     Message\n  ----    ------     -------\n  Normal  Scheduled  Successfully assigned default/shop-web-5c8d7f9b6-k2m4x to minikube\n  Normal  Pulling    Pulling image "nginx:1.27"\n  Normal  Pulled     Successfully pulled image "nginx:1.27"\n  Normal  Created    Created container nginx\n  Normal  Started    Started container nginx', note: 'The Events list is the story: Scheduled by the scheduler, then Pulling/Started by the kubelet.' }
    ]
  },
  tryIt: [
    { task: 'List the machines (nodes) in the cluster:', cmd: 'kubectl get nodes' },
    { task: 'Trigger the whole chain: create a Deployment.', cmd: 'kubectl create deployment shop-web --image=nginx --replicas=2' },
    { task: 'The controllers created pods for you (run twice until Running):', cmd: 'kubectl get pods -o wide' },
    { task: 'Read the Deployment details:', cmd: 'kubectl describe deployment shop-web' }
  ],
  tryNote: 'In <code>-o wide</code> output, the NODE column shows where the scheduler placed each pod. On a real cluster, <code>kubectl describe pod NAME</code> also shows the Events trail from the example above.',
  mistakes: [
    'Thinking <code>kubectl</code> talks to nodes directly. It only talks to the API server. Everything else follows from that.',
    'Believing the scheduler starts containers. It only <i>chooses a node</i>. The kubelet starts the container.',
    'Forgetting etcd holds the cluster\'s memory. Losing it without a backup means losing the cluster\'s state.'
  ],
  quiz: [
    { q: 'Which component is the only one that reads and writes etcd?', options: ['kubelet', 'kube-scheduler', 'kube-apiserver', 'kube-proxy'], answer: 2, why: 'All other components talk to the API server, which is the single front door to the data in etcd.' },
    { q: 'A new pod is Pending with no node. Which component should assign it to a node?', options: ['kube-scheduler', 'kubelet', 'etcd', 'container runtime'], answer: 0, why: 'The scheduler chooses a node for unassigned pods. The kubelet on that node then starts it.' },
    { q: 'Which part of a worker node actually pulls the image and starts the container?', options: ['kube-apiserver', 'The container runtime, asked by the kubelet', 'The scheduler', 'kube-controller-manager'], answer: 1, why: 'The kubelet is the agent that gives the orders, and the runtime (such as containerd) does the work.' }
  ],
  docs: [
    { label: 'Kubernetes Components', url: 'https://kubernetes.io/docs/concepts/overview/components/' },
    { label: 'Cluster Architecture', url: 'https://kubernetes.io/docs/concepts/architecture/' }
  ]
});

/* ---------- 4. Meet kubectl ---------- */
window.LESSONS.push({
  id: 'meet-kubectl',
  level: 0,
  order: 4,
  title: 'Meet kubectl and get a cluster',
  minutes: 10,
  analogy: 'A TV remote does not contain the TV. It sends commands to a TV somewhere else. <b>kubectl is the remote control for a cluster.</b> It is a small program on your laptop that sends your commands to the cluster\'s API server. A <b>kubeconfig</b> file is the list of "TVs" the remote knows how to reach.',
  concept:
    '<p><b>kubectl</b> (say "kube-control" or "kube-cuttle") is the command line tool for Kubernetes. Each command becomes a request to the API server.</p>' +
    '<p><b>How does kubectl know which cluster to talk to?</b> From a <b>kubeconfig</b> file, by default <code>~/.kube/config</code>. It holds three things:</p>' +
    '<ul><li><b>clusters</b>: where each API server lives (address and certificate).</li>' +
    '<li><b>users</b>: your credentials for them.</li>' +
    '<li><b>contexts</b>: a named pairing of cluster + user (+ optional default namespace). The <b>current context</b> is the one kubectl uses right now.</li></ul>' +
    '<p>Contexts let you switch between, say, a local test cluster and a company cluster with <code>kubectl config use-context NAME</code>.</p>' +
    '<p><b>Getting a cluster to practise on.</b> You do not need a data centre:</p>' +
    '<ul><li><b>minikube</b>: runs a one-node cluster on your laptop (in a VM or a container).</li>' +
    '<li><b>kind</b> ("Kubernetes IN Docker"): runs nodes as Docker containers. Fast to create and delete, popular for testing.</li>' +
    '<li><b>Docker Desktop</b>: has a built-in single-node Kubernetes you switch on in its settings.</li></ul>' +
    '<div class="callout warn"><b>Always check your context</b><p>If you have a production cluster in your kubeconfig, a command meant for your laptop could hit production. Run <code>kubectl config current-context</code> before anything destructive.</p></div>',
  diagram: [
    D.flow([
      { label: 'You', sub: 'kubectl get nodes', kind: 'user', arrow: 'reads' },
      { label: 'kubeconfig', sub: '~/.kube/config', kind: 'store', arrow: 'cluster + user' },
      { label: 'API Server', sub: 'checks credentials', kind: 'control', arrow: 'answers' },
      { label: 'Result', sub: 'node list printed', kind: 'node' }
    ], { caption: 'kubectl reads kubeconfig to find the cluster, then sends the request to its API server.' })
  ],
  example: {
    title: 'Your first kubectl commands',
    explain: '<p>After installing kubectl and starting a local cluster (for example <code>minikube start</code> or <code>kind create cluster</code>), these are the first commands to run. They are all read-only and safe.</p>',
    file: 'terminal',
    yaml:
`# Which cluster am I talking to?
kubectl config current-context

# Are client and server alive? Which versions?
kubectl version

# Where is the control plane?
kubectl cluster-info

# Which machines are in the cluster?
kubectl get nodes`,
    notes: [
      '<code>kubectl version</code> shows both Client (your kubectl) and Server (the cluster). They should be within one minor version of each other.',
      '<code>get nodes</code> showing <code>Ready</code> means the node is healthy and can run pods.',
      'The API server address and port in <code>cluster-info</code> vary by setup (for example <code>https://192.168.49.2:8443</code> or <code>https://127.0.0.1:PORT</code> on minikube, a random local port on kind).',
      'The names in the output depend on your tool. minikube calls its node <code>minikube</code>, kind calls it <code>kind-control-plane</code>.'
    ],
    commands: [
      { cmd: 'kubectl config current-context', output: 'minikube' },
      { cmd: 'kubectl version', output: 'Client Version: v1.30.0\nKustomize Version: v5.0.4\nServer Version: v1.30.0' },
      { cmd: 'kubectl cluster-info', output: 'Kubernetes control plane is running at https://192.168.49.2:8443\nCoreDNS is running at https://192.168.49.2:8443/api/v1/namespaces/kube-system/services/kube-dns:dns/proxy' },
      { cmd: 'kubectl get nodes', output: 'NAME       STATUS   ROLES           AGE   VERSION\nminikube   Ready    control-plane   3m    v1.30.0', note: 'One node that is both control plane and worker. Fine for learning.' }
    ]
  },
  tryIt: [
    { task: 'Check the client and server versions:', cmd: 'kubectl version' },
    { task: 'Find where the control plane is running:', cmd: 'kubectl cluster-info' },
    { task: 'List the nodes in the cluster:', cmd: 'kubectl get nodes' },
    { task: 'List namespaces (named sections of the cluster, covered later):', cmd: 'kubectl get namespaces' }
  ],
  tryNote: 'On a real cluster you can also run <code>kubectl config get-contexts</code> and <code>kubectl config use-context NAME</code> to switch clusters. The sandbox has a single built-in cluster, so those are not available here.',
  mistakes: [
    'Running commands without checking the current context, and changing the wrong cluster. Check with <code>kubectl config current-context</code>.',
    'Expecting kubectl to work with no cluster. If no cluster is running you get "connection refused". Start minikube, kind or Docker Desktop Kubernetes first.',
    'Sharing your kubeconfig file. It contains credentials. Treat it like a password.'
  ],
  quiz: [
    { q: 'What does kubectl actually talk to?', options: ['Each node directly', 'The container runtime', 'The cluster\'s API server', 'etcd'], answer: 2, why: 'kubectl sends HTTPS requests to the API server, the front door of the cluster.' },
    { q: 'What is a kubeconfig context?', options: ['A running container', 'A named pairing of cluster, user and optional namespace', 'A type of YAML file for apps', 'A log of past commands'], answer: 1, why: 'Contexts let you switch between clusters and identities. The current context is what kubectl uses.' },
    { q: 'You want a quick throwaway cluster inside Docker on your laptop. Which tool fits?', options: ['kind', 'etcd', 'kubelet', 'CoreDNS'], answer: 0, why: 'kind runs cluster nodes as Docker containers. minikube and Docker Desktop are other local options.' }
  ],
  docs: [
    { label: 'Install tools (kubectl, minikube, kind)', url: 'https://kubernetes.io/docs/tasks/tools/' },
    { label: 'kubectl quick reference', url: 'https://kubernetes.io/docs/reference/kubectl/quick-reference/' }
  ]
});

/* ---------- 5. Reading YAML manifests ---------- */
window.LESSONS.push({
  id: 'yaml-manifests',
  level: 0,
  order: 5,
  title: 'Reading YAML manifests',
  minutes: 12,
  analogy: 'A manifest is like an order form. Every form has the same boxes at the top (your name, the product, the date), and then a section where you fill in the details for that product. <b>Almost every Kubernetes object uses the same four top-level boxes: apiVersion, kind, metadata and spec.</b>',
  concept:
    '<p>Kubernetes objects are described in <b>YAML</b>, a plain text format. Three rules cover most of it:</p>' +
    '<ul><li><b>Indentation means nesting.</b> Use spaces (never tabs), usually 2 per level.</li>' +
    '<li><b>Maps</b> are <code>key: value</code> pairs. A map can hold other maps by indenting.</li>' +
    '<li><b>Lists</b> are items that start with <code>- </code> (a dash and a space).</li></ul>' +
    '<p>Comments start with <code>#</code>. Text with special characters can be quoted.</p>' +
    '<p>Almost every Kubernetes manifest has these <b>four top-level fields</b> (ConfigMaps and Secrets are the exception: they use <code>data</code> or <code>stringData</code> instead of <code>spec</code>):</p>' +
    '<ul><li><code>apiVersion</code>: which version of the API defines this kind (for example <code>v1</code> or <code>apps/v1</code>).</li>' +
    '<li><code>kind</code>: the type of object (Pod, Deployment, Service...).</li>' +
    '<li><code>metadata</code>: identity: the <code>name</code>, and optional <code>namespace</code> and <code>labels</code>.</li>' +
    '<li><code>spec</code>: the <b>desired state</b>, your wish. Its shape depends on the kind.</li></ul>' +
    '<p>Kubernetes also adds a <code>status</code> field showing the <i>actual</i> state. You write <code>spec</code>, Kubernetes fills in <code>status</code>.</p>' +
    '<p><b>Imperative vs declarative.</b> <i>Imperative</i> means giving orders step by step (<code>kubectl create deployment ...</code>). <i>Declarative</i> means saving the wish in a file and running <code>kubectl apply -f file.yaml</code>. Apply creates the object if it is new, or updates it to match the file. Declarative is the normal way for real projects because files can be reviewed and kept in Git.</p>' +
    '<div class="callout tip"><b>Tip</b><p>You rarely write YAML from scratch. Generate a starting point with <code>kubectl create deployment web --image=nginx --dry-run=client -o yaml</code>, then edit it.</p></div>',
  diagram: [
    D.nest({
      title: 'Anatomy of a manifest',
      groups: [
        { title: 'One YAML file', kind: 'store', items: [
          { label: 'apiVersion', sub: 'apps/v1', kind: 'store' },
          { label: 'kind', sub: 'Deployment', kind: 'store' },
          { label: 'metadata', sub: 'name, labels', kind: 'svc' },
          { label: 'spec', sub: 'the desired state', kind: 'control' }
        ] }
      ],
      gw: 260,
      caption: 'The same four top-level fields appear in almost every object.'
    }),
    D.flow([
      { label: 'web.yaml', sub: 'your wish, in a file', kind: 'user', arrow: 'kubectl apply -f' },
      { label: 'API Server', sub: 'create or update', kind: 'control', arrow: 'stores' },
      { label: 'etcd', sub: 'desired state saved', kind: 'store', arrow: 'controllers act' },
      { label: 'Cluster', sub: 'matches the file', kind: 'pod' }
    ], { caption: 'Declarative: run apply again after editing the file and the cluster follows.' })
  ],
  example: {
    title: 'A small shop Deployment, line by line',
    explain: '<p>This manifest asks for 2 copies of a shop web front end. Find the four top-level fields, then notice the list under <code>containers</code>.</p>',
    file: 'shop-web.yaml',
    yaml:
`apiVersion: apps/v1          # 1. API group and version for Deployments
kind: Deployment             # 2. the type of object
metadata:                    # 3. identity
  name: shop-web
  labels:
    app: shop-web
spec:                        # 4. desired state
  replicas: 2                # a number
  selector:
    matchLabels:
      app: shop-web          # which pods this Deployment owns
  template:                  # blueprint for each pod
    metadata:
      labels:
        app: shop-web
    spec:
      containers:            # a LIST of containers
        - name: web          # the dash starts one list item
          image: nginx:1.27
          ports:
            - containerPort: 80`,
    notes: [
      'Indentation shows ownership: <code>replicas</code> belongs to <code>spec</code>, and <code>image</code> belongs to the first container.',
      '<code>containers:</code> is a list (each item starts with <code>-</code>). A pod can have several containers.',
      'There are two <code>spec</code> fields: the Deployment\'s own, and the pod\'s inside <code>template</code>. Same word, different level.'
    ],
    commands: [
      { cmd: 'kubectl apply -f shop-web.yaml', output: 'deployment.apps/shop-web created', note: 'First time: created.' },
      { cmd: 'kubectl apply -f shop-web.yaml', output: 'deployment.apps/shop-web unchanged', note: 'Same file again: nothing to change.' },
      { cmd: 'kubectl get deployment shop-web', output: 'NAME       READY   UP-TO-DATE   AVAILABLE   AGE\nshop-web   2/2     2            2           20s' }
    ]
  },
  tryIt: [
    { task: 'Create the same kind of object imperatively:', cmd: 'kubectl create deployment shop-web --image=nginx --replicas=2' },
    { task: 'Read it back and find the Replicas, Image and Labels, the same values you would write in YAML:', cmd: 'kubectl describe deployment shop-web' },
    { task: 'See the pods it created from its template:', cmd: 'kubectl get pods' }
  ],
  tryNote: 'The sandbox cannot read files, so <code>kubectl apply -f</code> is not available here. On a real cluster, save the YAML above as <code>shop-web.yaml</code> and run <code>kubectl apply -f shop-web.yaml</code>. The <code>describe</code> output is the cluster\'s view of the same <code>spec</code> you would have written.',
  mistakes: [
    'Using tabs for indentation. YAML only accepts spaces, and a tab causes a parse error.',
    'Wrong indentation, for example putting <code>replicas</code> under <code>metadata</code>. It moves the field to a different parent, so it is invalid or ignored.',
    'Forgetting the space after a colon or dash (<code>replicas:2</code>, <code>-name: web</code>). Both need a space.'
  ],
  quiz: [
    { q: 'Which are the four top-level fields in almost every manifest?', options: ['name, image, port, replicas', 'apiVersion, kind, metadata, spec', 'start, stop, status, spec', 'cluster, node, pod, service'], answer: 1, why: 'apiVersion and kind say what it is, metadata names it, and spec describes the desired state.' },
    { q: 'What does kubectl apply -f file.yaml do if the object already exists?', options: ['Always fails with an error', 'Deletes and recreates it every time', 'Updates it to match the file', 'Ignores the file'], answer: 2, why: 'Apply is declarative: it creates the object if missing and updates it if it differs from the file.' },
    { q: 'In YAML, how do you write a list of two items under containers?', options: ['Two lines, each starting with "- "', 'Two keys named container1 and container2', 'Separate them with semicolons', 'Use tabs for each item'], answer: 0, why: 'Each list item starts with a dash and a space, aligned at the same indentation.' }
  ],
  docs: [
    { label: 'Deployments', url: 'https://kubernetes.io/docs/concepts/workloads/controllers/deployment/' },
    { label: 'kubectl quick reference', url: 'https://kubernetes.io/docs/reference/kubectl/quick-reference/' }
  ]
});
