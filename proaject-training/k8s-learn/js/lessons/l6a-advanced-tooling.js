/* Level 6 (first half): Advanced tooling (Helm, Kustomize, CRDs and Operators, Observability) */

/* ---------- 601: Helm ---------- */
window.LESSONS.push({
  id: 'helm',
  level: 6,
  order: 601,
  title: 'Helm: A Package Manager',
  minutes: 12,
  analogy: 'Think of installing an app on your phone. You do not download its files one by one and wire them together. You tap <b>Install</b>, and the app store brings everything, with settings you can tweak. <b>Helm is the app store for Kubernetes.</b> One command installs a whole application (Deployment, Service, ConfigMap and more), and another command upgrades or rolls it back.',
  concept:
    '<p>A real app is more than one YAML file. The shop may need a Deployment, a Service, a ConfigMap, an Ingress and a Secret. Copying and editing all of them for dev, staging and prod gets messy fast. <b>Helm</b> solves this.</p>' +
    '<ul><li>A <b>chart</b> is a Helm package: a folder of <b>templates</b> (YAML with blanks) plus a <b>values.yaml</b> file that fills the blanks.</li>' +
    '<li>A <b>release</b> is one installed copy of a chart in a cluster, with a name (for example <code>shop-web</code>). You can install the same chart twice under two release names.</li>' +
    '<li>A <b>repository</b> (repo) is a place that hosts charts, like an app store shelf. You add one with <code>helm repo add</code>.</li>' +
    '<li>Every install or upgrade creates a numbered <b>revision</b>, so Helm can roll back to an earlier one.</li></ul>' +
    '<p>The blanks in a template use <b>Go template</b> syntax: <code>{{ .Values.replicaCount }}</code> means "take <code>replicaCount</code> from the values". Helm renders the templates into plain Kubernetes YAML and sends it to the API server for you.</p>' +
    '<p>The main commands are <code>helm install</code>, <code>helm upgrade</code>, <code>helm rollback</code> and <code>helm uninstall</code>. To change settings, use <code>--set key=value</code> for one value or <code>-f my-values.yaml</code> for a whole file. Later values win over the chart defaults.</p>' +
    '<div class="callout tip"><b>Why use Helm instead of raw YAML?</b><p>One chart, many environments: only the values change. You get versioned releases, one-command rollback, and ready-made charts for popular software. The cost is a new layer to learn, and templates can become hard to read.</p></div>' +
    '<div class="callout warn"><b>Check what you install</b><p>A public chart can create many objects, including powerful ones. Read its values, and preview with <code>helm template</code> before you install something you do not know.</p></div>',
  diagram: [
    D.flow([
      { label: 'Chart', sub: 'templates + defaults', kind: 'store', arrow: 'merge' },
      { label: 'Your values', sub: '--set / -f file', kind: 'user', arrow: 'render' },
      { label: 'Manifests', sub: 'plain YAML', kind: 'control', arrow: 'submit' },
      { label: 'API Server', sub: 'creates objects', kind: 'control', arrow: 'record' },
      { label: 'Release', sub: 'revision saved', kind: 'pod' }
    ], { caption: 'Helm merges your values into the chart templates, sends the YAML to the API server, and records the result as a numbered release revision.' })
  ],
  example: {
    title: 'A small chart for the shop web app',
    explain: '<p>A chart is just a folder with a fixed layout. Below is the layout, then the three files that matter most: <code>Chart.yaml</code> (the chart name and version; <code>apiVersion: v2</code> is the chart format for Helm 3), <code>values.yaml</code> (the settings) and a template that uses them. Output below is <b>illustrative</b>: timestamps and versions will differ on your machine. Helm is not available in the sandbox.</p>' +
      '<pre>shop-chart/\n  Chart.yaml          # name, version, description\n  values.yaml         # default settings\n  templates/\n    deployment.yaml   # template with {{ }} blanks\n    service.yaml\n    _helpers.tpl      # reusable template snippets\n  charts/             # optional: sub-charts it depends on</pre>',
    file: 'shop-chart/Chart.yaml  +  values.yaml  +  templates/deployment.yaml',
    yaml:
`# ---- shop-chart/Chart.yaml ----
apiVersion: v2           # chart format used by Helm 3
name: shop-chart
version: 0.1.0           # version of the chart itself
appVersion: "1.27"       # version of the app it installs
---
# ---- shop-chart/values.yaml (defaults) ----
replicaCount: 2          # how many copies of web
image:
  repository: nginx      # image name
  tag: "1.27"            # image version
containerPort: 80        # port the web container listens on
service:
  port: 80               # port the Service exposes (used in service.yaml)
---
# ---- shop-chart/templates/deployment.yaml (template) ----
apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{ .Release.Name }}-web          # release name, e.g. shop-web-web
spec:
  replicas: {{ .Values.replicaCount }}   # filled from values.yaml
  selector:
    matchLabels:
      app: {{ .Release.Name }}-web
  template:
    metadata:
      labels:
        app: {{ .Release.Name }}-web
    spec:
      containers:
        - name: web
          image: "{{ .Values.image.repository }}:{{ .Values.image.tag }}"
          ports:
            - containerPort: {{ .Values.containerPort }}`,
    notes: [
      '<code>{{ .Values.replicaCount }}</code> reads <code>replicaCount</code> from <code>values.yaml</code>. <code>--set replicaCount=5</code> would replace it.',
      '<code>{{ .Release.Name }}</code> is built in: the name you give at install time. It keeps two releases of the same chart from clashing.',
      'The template file is not valid YAML until Helm renders it. Use <code>helm template</code> to see the result without installing.'
    ],
    commands: [
      { cmd: 'helm repo add prometheus-community https://prometheus-community.github.io/helm-charts', output: '"prometheus-community" has been added to your repositories', note: 'Adds a chart repository (an example of a public one, used again in the Observability lesson). Run <code>helm repo update</code> to refresh its list. The install, upgrade and rollback examples below use our own <code>shop-chart</code> and are illustrative.' },
      { cmd: 'helm template shop-web ./shop-chart --set replicaCount=3', output: '---\n# Source: shop-chart/templates/deployment.yaml\napiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: shop-web-web\nspec:\n  replicas: 3\n  ...', note: 'Renders locally, nothing is sent to the cluster. Output shortened here.' },
      { cmd: 'helm install shop-web ./shop-chart --set replicaCount=3', output: 'NAME: shop-web\nLAST DEPLOYED: Mon Jun  3 10:15:02 2024\nNAMESPACE: default\nSTATUS: deployed\nREVISION: 1\nTEST SUITE: None', note: 'Creates release <code>shop-web</code> at revision 1 (illustrative output).' },
      { cmd: 'helm upgrade shop-web ./shop-chart --set image.tag=1.27.1', output: 'Release "shop-web" has been upgraded. Happy Helming!\nNAME: shop-web\nLAST DEPLOYED: Mon Jun  3 10:20:41 2024\nNAMESPACE: default\nSTATUS: deployed\nREVISION: 2\nTEST SUITE: None', note: 'A new revision. Kubernetes performs a normal rolling update underneath. Tip: add <code>--reuse-values</code> or repeat earlier <code>--set</code> flags, or the other values go back to the chart defaults.' },
      { cmd: 'helm list', output: 'NAME     \tNAMESPACE\tREVISION\tUPDATED                             \tSTATUS  \tCHART           \tAPP VERSION\nshop-web \tdefault  \t2       \t2024-06-03 10:20:41.5 +0000 UTC     \tdeployed\tshop-chart-0.1.0\t1.27       ', note: 'Spacing is approximate.' },
      { cmd: 'helm rollback shop-web 1', output: 'Rollback was a success! Happy Helming!', note: 'Goes back to the settings of revision 1. This creates revision 3 (a copy of 1), history is never erased.' },
      { cmd: 'helm uninstall shop-web', output: 'release "shop-web" uninstalled' }
    ]
  },
  tryIt: [
    { task: 'The sandbox has no Helm. As an analogy for "install", create the app yourself (release revision 1):', cmd: 'kubectl create deployment shop-web --image=nginx:1.26 --replicas=2' },
    { task: 'Analogy for "helm upgrade --set replicaCount=4": change one setting:', cmd: 'kubectl scale deployment shop-web --replicas=4' },
    { task: 'Analogy for upgrading the image tag (revision 2):', cmd: 'kubectl set image deployment/shop-web nginx=nginx:1.27' },
    { task: 'Check the history of revisions, like <code>helm history</code>:', cmd: 'kubectl rollout history deployment/shop-web' },
    { task: 'Analogy for "helm rollback": go back to the previous revision:', cmd: 'kubectl rollout undo deployment/shop-web' }
  ],
  tryNote: 'Be clear about what this is: the sandbox has <b>no Helm</b>, so these commands only mimic the idea. Real Helm tracks a <i>release</i> (all the objects of the chart together, with their values) and rolls the whole thing back. <code>kubectl rollout undo</code> only rolls back one Deployment. Run the <code>helm</code> commands in the example on a real cluster with Helm installed (see the official Helm install guide at helm.sh).',
  mistakes: [
    'Editing the live objects with <code>kubectl edit</code> after a Helm install. The next <code>helm upgrade</code> can overwrite your change, or disagree with it. Change the values instead.',
    'Forgetting that <code>helm upgrade --set</code> without <code>--reuse-values</code> resets other values to the chart defaults. Keep your settings in a values file and pass it with <code>-f</code> every time.',
    'Installing a public chart without reading its values or previewing it with <code>helm template</code>. You may create more (or more powerful) objects than you expect.'
  ],
  quiz: [
    { q: 'What is a Helm "release"?', options: ['A folder of templates', 'A repository of charts', 'One named, installed copy of a chart in a cluster', 'A new version of Kubernetes'], answer: 2, why: 'A chart is the package. A release is what you get after installing it, with a name and numbered revisions.' },
    { q: 'You want 5 replicas in prod and 2 in dev from the same chart. What changes?', options: ['A different copy of every template', 'Only the values (for example replicaCount)', 'The Kubernetes version', 'The chart name'], answer: 1, why: 'Templates stay the same. Values fill the blanks differently per environment, using --set or a values file.' },
    { q: 'What does {{ .Values.replicaCount }} do in a template?', options: ['Runs a shell command', 'Is replaced by the replicaCount value when Helm renders it', 'Creates a new Pod', 'Is sent to the API server as it is'], answer: 1, why: 'Helm renders the Go template into plain YAML first. Only the rendered YAML goes to the API server.' }
  ],
  docs: [
    { label: 'Kubernetes: Deployments (what Helm creates for you)', url: 'https://kubernetes.io/docs/concepts/workloads/controllers/deployment/' },
    { label: 'Kubernetes: Tools (kubectl)', url: 'https://kubernetes.io/docs/tasks/tools/' }
  ]
});

/* ---------- 602: Kustomize ---------- */
window.LESSONS.push({
  id: 'kustomize',
  level: 6,
  order: 602,
  title: 'Kustomize: Overlays',
  minutes: 10,
  analogy: 'Imagine a base recipe for pancakes. For a party you make the same recipe but double the batch, and for a diet version you swap one ingredient. You do not rewrite the whole recipe: you keep one <b>base</b> and write short <b>notes on top</b> ("double it", "use oat milk"). <b>Kustomize keeps plain YAML as the base and layers small changes (overlays) on top.</b>',
  concept:
    '<p><b>Kustomize</b> customizes Kubernetes YAML <b>without templating</b>. Your files stay valid, readable YAML. You describe the differences between environments in a separate <code>kustomization.yaml</code>.</p>' +
    '<ul><li>A <b>base</b> is a folder with your normal YAML (Deployment, Service) and a <code>kustomization.yaml</code> that lists them.</li>' +
    '<li>An <b>overlay</b> is another folder (for example <code>overlays/prod</code>) that points at the base and changes some parts of it.</li>' +
    '<li>A <b>patch</b> is a small piece of YAML merged over a base object, for example "this Deployment gets a memory limit".</li></ul>' +
    '<p>Handy built-in fields in <code>kustomization.yaml</code>:</p>' +
    '<ul><li><code>namePrefix</code> adds a prefix to every object name (<code>web</code> becomes <code>prod-web</code>).</li>' +
    '<li><code>replicas</code> sets the replica count of a named Deployment.</li>' +
    '<li><code>images</code> changes an image name or tag without touching the Deployment file.</li>' +
    '<li><code>configMapGenerator</code> builds a ConfigMap from literals or files. It adds a hash to the name, so changing the content triggers a rollout for workloads that reference it (Kustomize rewrites the reference to the new hashed name).</li></ul>' +
    '<p>Kustomize is <b>built into kubectl</b>. <code>kubectl kustomize DIR</code> prints the result, and <code>kubectl apply -k DIR</code> applies it.</p>' +
    '<div class="callout tip"><b>Helm vs Kustomize</b><p><b>Helm</b>: templates + values, packaging, releases, rollback, big ecosystem of public charts. More power, more complexity.<br><b>Kustomize</b>: no templates, patches over plain YAML, nothing extra to install. Great for "my own app in several environments". Many teams use both: Helm for third-party software, Kustomize for their own apps.</p></div>',
  diagram: [
    D.nest({
      title: 'One base, two overlays',
      groups: [
        { title: 'base/', kind: 'store', items: [
          { label: 'deployment.yaml', sub: 'web, 1 replica', kind: 'pod' },
          { label: 'service.yaml', sub: 'port 80', kind: 'svc' },
          { label: 'kustomization', sub: 'lists the files', kind: 'store' }
        ] },
        { title: 'overlays/dev', kind: 'node', items: [
          { label: 'points to base', sub: '../../base', kind: 'store' },
          { label: 'replicas: 1', sub: 'image 1.26', kind: 'pod' }
        ] },
        { title: 'overlays/prod', kind: 'control', items: [
          { label: 'points to base', sub: '../../base', kind: 'store' },
          { label: 'replicas: 5', sub: 'prefix prod-', kind: 'pod' },
          { label: 'patch', sub: 'memory limit', kind: 'control' }
        ] }
      ],
      caption: 'Overlays never copy the base. They point at it and describe only what is different.'
    })
  ],
  example: {
    title: 'A base and a prod overlay for the web app',
    explain: '<p>The folder layout is <code>base/</code> (with <code>deployment.yaml</code>, <code>service.yaml</code>, <code>kustomization.yaml</code>) and <code>overlays/prod/kustomization.yaml</code>. Both kustomization files are shown below, separated by <code>---</code>. The output is <b>illustrative</b>. Kustomize is not available in the sandbox.</p>',
    file: 'base/kustomization.yaml  +  overlays/prod/kustomization.yaml',
    yaml:
`# ---- base/kustomization.yaml ----
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
resources:                 # the plain YAML files in this folder
  - deployment.yaml
  - service.yaml
---
# ---- overlays/prod/kustomization.yaml ----
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
resources:
  - ../../base             # start from the base
namePrefix: prod-          # web -> prod-web
replicas:
  - name: web              # the Deployment called web
    count: 5               # prod runs 5 copies
images:
  - name: nginx            # the image used in the base
    newTag: "1.27"         # use this tag in prod
configMapGenerator:
  - name: web-config       # becomes a ConfigMap with a hash suffix
    literals:
      - LOG_LEVEL=warn
patches:
  - patch: |-              # strategic merge patch, merged over the base
      apiVersion: apps/v1
      kind: Deployment
      metadata:
        name: web
      spec:
        template:
          spec:
            containers:
              - name: web
                resources:
                  limits:
                    memory: 256Mi`,
    notes: [
      '<code>resources: - ../../base</code> is how an overlay builds on the base. The base is never edited.',
      '<code>namePrefix</code>, <code>replicas</code> and <code>images</code> cover the most common changes without writing any patch.',
      'The patch only names the object and the fields to change. Everything else comes from the base.'
    ],
    commands: [
      { cmd: 'kubectl kustomize overlays/prod', output: 'apiVersion: v1\ndata:\n  LOG_LEVEL: warn\nkind: ConfigMap\nmetadata:\n  name: prod-web-config-8h5kg7tbdm\n---\napiVersion: v1\nkind: Service\nmetadata:\n  name: prod-web\n...', note: 'Prints the final YAML without applying it. Great for review. Output shortened and illustrative.' },
      { cmd: 'kubectl apply -k overlays/prod', output: 'configmap/prod-web-config-8h5kg7tbdm created\nservice/prod-web created\ndeployment.apps/prod-web created', note: '<code>-k</code> means "this folder holds a kustomization".' },
      { cmd: 'kubectl get deployments', output: 'NAME       READY   UP-TO-DATE   AVAILABLE   AGE\nprod-web   5/5     5            5           30s' }
    ]
  },
  tryIt: [
    { task: 'The sandbox has no Kustomize. We mimic "same app, different overlay" with two namespaces. Create them:', cmd: 'kubectl create namespace dev' },
    { task: 'Create the prod namespace:', cmd: 'kubectl create namespace prod' },
    { task: 'Deploy web in dev: 1 replica, older image (the dev overlay):', cmd: 'kubectl create deployment web --image=nginx:1.26 --replicas=1 -n dev' },
    { task: 'Deploy web in prod: 3 replicas, newer image (the prod overlay):', cmd: 'kubectl create deployment web --image=nginx:1.27 --replicas=3 -n prod' },
    { task: 'Compare both environments side by side:', cmd: 'kubectl get deployments -A' }
  ],
  tryNote: 'The sandbox cannot read files, so there is <b>no Kustomize</b> here. The two namespaces only show the <i>result</i> you want: the same app with different replicas and images per environment. With Kustomize you would not type those two <code>create</code> commands. You would keep one base and run <code>kubectl apply -k overlays/dev</code> and <code>kubectl apply -k overlays/prod</code> on a real cluster.',
  mistakes: [
    'Copying the whole base into each environment folder. Then every fix must be made three times. Use overlays that point at the base.',
    'Expecting <code>{{ }}</code> variables. Kustomize has no templates. You change things with fields like <code>images</code> and <code>replicas</code>, or with patches.',
    'Using <code>kubectl apply -f folder/</code> instead of <code>-k</code>. Without <code>-k</code>, kubectl does not read <code>kustomization.yaml</code> and applies the raw files.'
  ],
  quiz: [
    { q: 'What does a Kustomize overlay contain?', options: ['A full copy of the base', 'A reference to the base plus only the differences', 'A Helm chart', 'The Kubernetes source code'], answer: 1, why: 'An overlay points at the base (resources: ../../base) and lists only what changes.' },
    { q: 'Which command applies a kustomization folder?', options: ['kubectl apply -f overlays/prod', 'kubectl apply -k overlays/prod', 'kubectl kustomize apply overlays/prod', 'helm install overlays/prod'], answer: 1, why: '-k tells kubectl to build the kustomization first. "kubectl kustomize DIR" only prints the result.' },
    { q: 'What is the main difference between Helm and Kustomize?', options: ['Helm uses templates and values, Kustomize patches plain YAML', 'Kustomize only works on Windows', 'Helm cannot run on Kubernetes', 'They are the same tool'], answer: 0, why: 'Helm renders templates with values and tracks releases. Kustomize keeps valid YAML and layers patches over it.' }
  ],
  docs: [
    { label: 'Kustomize in Kubernetes docs', url: 'https://kubernetes.io/docs/tasks/manage-kubernetes-objects/kustomization/' },
    { label: 'Kubernetes: Namespaces', url: 'https://kubernetes.io/docs/concepts/overview/working-with-objects/namespaces/' }
  ]
});

/* ---------- 603: CRDs and Operators ---------- */
window.LESSONS.push({
  id: 'crds-operators',
  level: 6,
  order: 603,
  title: 'CRDs and Operators',
  minutes: 12,
  analogy: 'Kubernetes ships with a menu of built-in things you can order (Pods, Services, Deployments). A <b>CustomResourceDefinition</b> lets you add your own dish to the menu, like "Database". An <b>operator</b> is the <b>expert chef</b> who learns that dish: when someone orders a Database, the chef knows how to set it up, back it up and fix it when it goes wrong.',
  concept:
    '<p>Everything in Kubernetes is an object served by the API: Pods, Deployments, Services. A <b>CustomResourceDefinition (CRD)</b> teaches the API server a <b>new kind</b>. After you create a CRD named for <code>Database</code>, you can <code>kubectl get databases</code> just like pods. An object of that new kind is called a <b>custom resource (CR)</b>.</p>' +
    '<p>But a CRD alone only <b>stores data</b>. Nothing happens when you create a <code>Database</code> object. That is where a <b>controller</b> comes in. It runs the same loop you met in lesson one:</p>' +
    '<ul><li><b>Watch</b>: ask the API server to tell it about changes to Database objects.</li>' +
    '<li><b>Compare</b>: read the desired state (<code>spec</code>) and look at what really exists.</li>' +
    '<li><b>Reconcile</b>: create, change or delete real things (Pods, Services, backups) until reality matches. Then write progress to <code>status</code>.</li></ul>' +
    '<p>An <b>operator</b> is a CRD plus a controller that encodes human operational knowledge. A database operator can know how to create a primary and replicas, take backups, and handle a failover. You say <code>replicas: 3</code> and the operator does the careful work.</p>' +
    '<ul><li><b>cert-manager</b> adds kinds like <code>Certificate</code> and gets TLS certificates for you.</li>' +
    '<li><b>Prometheus Operator</b> adds <code>ServiceMonitor</code> and <code>PrometheusRule</code> to configure monitoring.</li>' +
    '<li>Many databases (PostgreSQL, MySQL, Kafka) have operators.</li></ul>' +
    '<div class="callout tip"><b>It is the same idea as a Deployment</b><p>The built-in Deployment controller watches Deployments and keeps ReplicaSets and Pods matching. An operator is the same pattern for your own kinds.</p></div>' +
    '<div class="callout warn"><b>Operators are powerful</b><p>A controller usually runs with broad permissions. Install operators only from sources you trust, and check the RBAC they ask for. Deleting a CRD also deletes <b>all</b> custom resources of that kind.</p></div>',
  diagram: [
    D.flow([
      { label: 'You', sub: 'create a Database', kind: 'user', arrow: 'store CR' },
      { label: 'API Server', sub: 'knows the new kind', kind: 'control', arrow: 'watch event' },
      { label: 'Operator', sub: 'controller pod', kind: 'control', arrow: 'create / fix' },
      { label: 'Real parts', sub: 'Pods, Services, PVCs', kind: 'pod', arrow: 'report' },
      { label: 'CR status', sub: 'ready: 3 of 3', kind: 'store' }
    ], { caption: 'The reconcile loop: the operator watches the custom resource, makes the real parts match its spec, then writes status back. It repeats forever.' })
  ],
  example: {
    title: 'A Database kind and one Database object',
    explain: '<p>First the CRD, which adds the kind to the API. Then a custom resource of that kind. Creating the CRD alone does nothing visible: a running operator (controller) must be installed to act on the <code>Database</code> objects. The CRD name must be <code>plural.group</code>. The group <code>shop.example.com</code> is a placeholder.</p>',
    file: 'database-crd.yaml  +  orders-db.yaml',
    yaml:
`# ---- database-crd.yaml (adds the new kind) ----
apiVersion: apiextensions.k8s.io/v1
kind: CustomResourceDefinition
metadata:
  name: databases.shop.example.com   # must be <plural>.<group>
spec:
  group: shop.example.com
  scope: Namespaced                  # objects live inside a namespace
  names:
    plural: databases
    singular: database
    kind: Database
    shortNames:
      - db
  versions:
    - name: v1
      served: true                   # the API serves this version
      storage: true                  # this version is stored in etcd
      schema:
        openAPIV3Schema:
          type: object
          properties:
            spec:
              type: object
              properties:
                engine:
                  type: string
                replicas:
                  type: integer
                storage:
                  type: string
---
# ---- orders-db.yaml (a custom resource of that kind) ----
apiVersion: shop.example.com/v1
kind: Database
metadata:
  name: orders-db
spec:
  engine: postgres     # which database software
  replicas: 3          # desired state: 1 primary + 2 copies
  storage: 20Gi        # disk per replica`,
    notes: [
      '<code>apiextensions.k8s.io/v1</code> is the API group for CRDs. <code>kind: CustomResourceDefinition</code> is the object that defines a new kind.',
      '<code>openAPIV3Schema</code> describes the allowed fields, so the API server can reject bad objects, such as <code>replicas: "many"</code>.',
      'The custom resource uses <code>apiVersion: shop.example.com/v1</code> and <code>kind: Database</code>, matching the CRD. Its <code>spec</code> is the desired state the operator reads.'
    ],
    commands: [
      { cmd: 'kubectl apply -f database-crd.yaml', output: 'customresourcedefinition.apiextensions.k8s.io/databases.shop.example.com created' },
      { cmd: 'kubectl get crd', output: 'NAME                                  CREATED AT\ncertificates.cert-manager.io          2024-06-03T09:58:12Z\ndatabases.shop.example.com            2024-06-03T10:14:40Z', note: 'Lists all custom kinds in the cluster (illustrative; cert-manager only if installed).' },
      { cmd: 'kubectl apply -f orders-db.yaml', output: 'database.shop.example.com/orders-db created' },
      { cmd: 'kubectl get databases', output: 'NAME        AGE\norders-db   8s', note: 'Works like any built-in kind. With a real operator you would also see its Pods appear.' }
    ]
  },
  tryIt: [
    { task: 'The sandbox cannot create CRDs, but a Deployment runs the same reconcile loop an operator uses. Declare 2 copies of the orders database (nginx is only a stand-in image; a real postgres needs a password setting to start):', cmd: 'kubectl create deployment orders-db --image=nginx:1.27 --replicas=2' },
    { task: 'Observe the current state (a pod name is needed in the next step):', cmd: 'kubectl get pods' },
    { task: 'Break reality: delete one pod. Copy a pod name from above:', cmd: 'kubectl delete pod <pod-name>' },
    { task: 'The controller notices the difference and replaces it, as an operator would:', cmd: 'kubectl get pods' },
    { task: 'Change the desired state to 3 and watch it reconcile:', cmd: 'kubectl scale deployment orders-db --replicas=3' }
  ],
  tryNote: 'Honest limit: the sandbox has <b>no CRDs and no operators</b>. A Deployment is a built-in controller, so this shows the <i>pattern</i> (watch, compare, fix), not a custom kind. On a real cluster, run <code>kubectl apply -f database-crd.yaml</code>, install an operator, then create the <code>Database</code> object and watch the operator create the real Pods for you.',
  mistakes: [
    'Thinking a CRD does something by itself. It only adds a new kind to the API. Without a controller, the objects just sit in storage.',
    'Deleting a CRD to "clean up". This also deletes every custom resource of that kind (for example all your Databases).',
    'Installing an operator from an unknown source. Controllers run in your cluster, often with broad permissions. Review the source and its RBAC first.'
  ],
  quiz: [
    { q: 'What is an operator?', options: ['A person who runs kubectl', 'A CRD plus a controller that encodes how to run an app', 'A type of node', 'A kubectl plugin that edits YAML'], answer: 1, why: 'A CRD defines the kind. The controller watches it and does the operational work, like backups and failover.' },
    { q: 'You create a custom resource but nothing happens. Most likely reason?', options: ['Kubernetes is broken', 'No controller (operator) is running to act on it', 'CRDs only work in the default namespace', 'The cluster has too many Pods'], answer: 1, why: 'The API server just stores the object. A controller has to watch it and reconcile.' },
    { q: 'What are the steps of the reconcile loop?', options: ['Install, run, delete', 'Watch, compare desired and actual, then fix', 'Build, test, deploy', 'Ask, wait, ignore'], answer: 1, why: 'Controllers (built-in or custom) watch for changes, compare spec to reality, and act to close the gap.' }
  ],
  docs: [
    { label: 'Custom Resources', url: 'https://kubernetes.io/docs/concepts/extend-kubernetes/api-extension/custom-resources/' },
    { label: 'Operator pattern', url: 'https://kubernetes.io/docs/concepts/extend-kubernetes/operator/' }
  ]
});

/* ---------- 604: Observability ---------- */
window.LESSONS.push({
  id: 'observability',
  level: 6,
  order: 604,
  title: 'Observability',
  minutes: 12,
  analogy: 'A car dashboard shows speed (a number over time), a warning light (an alert), and the black-box recorder keeps a detailed diary of what happened (logs). You need all of them: the gauges tell you <i>something is off</i>, and the diary tells you <i>why</i>. <b>Observability is the dashboard and the diary for your cluster.</b>',
  concept:
    '<p><b>Observability</b> means you can understand what is happening inside your system from the outside. It rests on three pillars:</p>' +
    '<ul><li><b>Logs</b>: text lines your app prints ("order 42 failed"). Good for the <i>why</i>.</li>' +
    '<li><b>Metrics</b>: numbers over time (requests per second, memory used). Good for trends and alerts.</li>' +
    '<li><b>Traces</b>: the path of one request across many services, with timing for each hop. Good for finding which service is slow.</li></ul>' +
    '<p><b>Logs with kubectl.</b> <code>kubectl logs POD</code> prints a container\'s output. <code>-f</code> follows it live. <code>--previous</code> shows the logs of the <i>last crashed</i> container, which is the first thing to check for <code>CrashLoopBackOff</code>. <code>kubectl get events</code> and the <b>Events</b> section of <code>kubectl describe</code> show what the cluster did (scheduled, pulled image, failed to pull, killed).</p>' +
    '<p><b>Metrics with kubectl.</b> <code>kubectl top pods</code> and <code>kubectl top nodes</code> show current CPU and memory, but only if <b>metrics-server</b> is installed. Many managed clusters include it. It gives live numbers only, no history.</p>' +
    '<p><b>A typical stack.</b> <b>Prometheus</b> scrapes metrics from your apps and stores them. <b>Grafana</b> draws dashboards from them. Log agents (such as Fluent Bit or Grafana Alloy) collect container logs into <b>Loki</b> or an <b>EFK</b> stack (Elasticsearch, Fluentd, Kibana). Alert rules fire to a tool like Alertmanager, which notifies the team.</p>' +
    '<p>What to watch? Use the four <b>golden signals</b>:</p>' +
    '<ul><li><b>Latency</b>: how long requests take.</li><li><b>Traffic</b>: how much demand there is.</li><li><b>Errors</b>: how many requests fail.</li><li><b>Saturation</b>: how full your resources are (CPU, memory, disk).</li></ul>' +
    '<div class="callout tip"><b>Alert on symptoms</b><p>Page a human when users are affected (high error rate, slow checkout), not for every busy CPU. Too many alerts and people learn to ignore them.</p></div>',
  diagram: [
    D.flow([
      { label: 'Apps', sub: 'pods print + expose', kind: 'pod', arrow: 'scrape / tail' },
      { label: 'Exporters/agents', sub: 'metrics, log shipper', kind: 'node', arrow: 'store' },
      { label: 'Prometheus/Loki', sub: 'metrics + logs DB', kind: 'store', arrow: 'query' },
      { label: 'Grafana', sub: 'dashboards', kind: 'user', arrow: 'rules fire' },
      { label: 'Alerts', sub: 'notify the team', kind: 'control' }
    ], { caption: 'Apps and agents feed Prometheus (metrics) and Loki (logs). Grafana shows them, and alert rules tell people when something is wrong.' })
  ],
  example: {
    title: 'Reading logs, events and usage',
    explain: '<p>These are the commands you will use every day when something misbehaves. The text under <b>Events</b> is the cluster telling you in plain words what went wrong. Output below is <b>illustrative</b>; names and numbers will differ. <code>top</code> needs metrics-server on a real cluster.</p>',
    file: 'a real troubleshooting session',
    yaml:
`# A typical Prometheus scrape setting, as used by the Prometheus
# Operator ServiceMonitor (illustrative, needs that operator installed)
apiVersion: monitoring.coreos.com/v1
kind: ServiceMonitor
metadata:
  name: web
spec:
  selector:
    matchLabels:
      app: web            # find the Service with this label
  endpoints:
    - port: http          # scrape the Service port named http
      path: /metrics      # the app exposes metrics here
      interval: 30s       # every 30 seconds`,
    notes: [
      'A <code>ServiceMonitor</code> belongs to the Prometheus Operator (see the previous lesson). It tells Prometheus which Service to scrape.',
      'Your app must expose a <code>/metrics</code> endpoint (many frameworks have a library for it) for Prometheus to read.',
      'Prometheus only scrapes a ServiceMonitor that its own <code>serviceMonitorSelector</code> matches. With <code>kube-prometheus-stack</code> that is commonly a label such as <code>release: &lt;helm-release-name&gt;</code> on the ServiceMonitor. Check your installation\'s settings.',
      'The Service must have a <b>named</b> port (<code>name: http</code>) matching <code>port: http</code> above. Prometheus also only looks in namespaces its selectors allow, and the ServiceMonitor selects Services in its own namespace unless you add a <code>namespaceSelector</code>.'
    ],
    commands: [
      { cmd: 'kubectl logs web-7d9c6b8f5d-4xk2p', output: '10.244.1.1 - - "GET / HTTP/1.1" 200 615\n10.244.1.1 - - "GET /health HTTP/1.1" 200 2', note: 'Add <code>-f</code> to follow live. Add <code>--previous</code> after a crash. Add <code>-n NS</code> for another namespace.' },
      { cmd: 'kubectl logs web-7d9c6b8f5d-4xk2p --previous', output: 'FATAL: connection refused (is the database running?)', note: 'Output of the container instance that crashed before.' },
      { cmd: 'kubectl top pods', output: 'NAME                   CPU(cores)   MEMORY(bytes)\nweb-7d9c6b8f5d-4xk2p   3m           12Mi\nweb-7d9c6b8f5d-9mtrq   2m           11Mi', note: 'Needs metrics-server. Without it you get an error.' },
      { cmd: 'kubectl get events --sort-by=.metadata.creationTimestamp', output: 'LAST SEEN   TYPE      REASON      OBJECT                     MESSAGE\n20s         Normal    Scheduled   pod/web-7d9c6b8f5d-4xk2p   Successfully assigned default/web-7d9c6b8f5d-4xk2p to worker-1\n18s         Normal    Pulled      pod/web-7d9c6b8f5d-4xk2p   Container image "nginx:1.27" already present on machine', note: 'Events are short-lived (about an hour by default). Do not treat them as a long-term log.' }
    ]
  },
  tryIt: [
    { task: 'Start a healthy app:', cmd: 'kubectl create deployment web --image=nginx --replicas=2' },
    { task: 'Read the logs of one pod. Copy a pod name from <code>kubectl get pods</code> if you need to:', cmd: 'kubectl logs <pod-name>' },
    { task: 'See CPU and memory per node (illustrative numbers in the sandbox):', cmd: 'kubectl top nodes' },
    { task: 'Now start a pod with an image that does not exist:', cmd: 'kubectl run broken-api --image=nginx:badtag' },
    { task: 'Read the Events at the bottom of the output to see why it fails:', cmd: 'kubectl describe pod broken-api' },
    { task: 'See the same story as a cluster-wide event list:', cmd: 'kubectl get events' }
  ],
  tryNote: 'In the sandbox, <code>kubectl top pods</code> only lists pods that are already Running (try it after a few seconds), and <code>top</code> shows made-up numbers and no load is generated. On a real cluster, <code>top</code> needs <b>metrics-server</b>, and <code>-f</code> and <code>--previous</code> work on <code>kubectl logs</code> (the sandbox only supports plain <code>logs POD</code>). Prometheus, Grafana, Loki and alerting are not in the sandbox. Install them with Helm (the first lesson of this level), for example the community <code>kube-prometheus-stack</code> chart.',
  mistakes: [
    'Looking only at current logs after a crash. The new container is clean. Use <code>kubectl logs POD --previous</code> to see why the last one died.',
    'Relying on <code>kubectl get events</code> as history. Events expire after about an hour. Ship logs and metrics to a real store.',
    'Alerting on every metric (CPU at 80%). Alert on user-visible symptoms such as error rate and latency, and use the rest for dashboards.'
  ],
  quiz: [
    { q: 'Which pillar best shows which of 12 services made a request slow?', options: ['Logs', 'Metrics', 'Traces', 'Events'], answer: 2, why: 'A trace follows one request across services and shows the timing of each hop.' },
    { q: 'A pod is in CrashLoopBackOff. Which command shows why the last container died?', options: ['kubectl top pods', 'kubectl logs POD --previous', 'kubectl get nodes', 'kubectl scale'], answer: 1, why: '--previous prints the output of the container instance that crashed. The current one has just started and may have nothing yet.' },
    { q: 'Which are the four golden signals?', options: ['CPU, RAM, disk, network', 'Latency, traffic, errors, saturation', 'Logs, metrics, traces, events', 'Pods, Services, Nodes, Namespaces'], answer: 1, why: 'Latency, traffic, errors and saturation cover how fast, how much, how broken and how full. Logs/metrics/traces are the three pillars, a different idea.' }
  ],
  docs: [
    { label: 'Logging Architecture', url: 'https://kubernetes.io/docs/concepts/cluster-administration/logging/' },
    { label: 'Tools for Monitoring Resources', url: 'https://kubernetes.io/docs/tasks/debug/debug-cluster/resource-usage-monitoring/' },
    { label: 'Debug Running Pods', url: 'https://kubernetes.io/docs/tasks/debug/debug-application/debug-running-pod/' }
  ]
});
