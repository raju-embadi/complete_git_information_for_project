/* Level 3: Config and Storage */

/* 301 ConfigMaps */
window.LESSONS.push({
  id: 'configmaps',
  level: 3,
  order: 301,
  title: 'ConfigMaps',
  minutes: 10,
  analogy: 'Think of a coffee machine in a shop. The machine (your container image) stays the same every day, but the settings card next to it ("strong, 2 sugars, big cup") changes with the season. <b>A ConfigMap is that settings card.</b> You swap the card without rebuilding the machine.',
  concept:
    '<p>Apps need settings: a database address, a log level, a feature switch. If you bake them into the container image, you must rebuild the image for every change, and the same image cannot run in both testing and production.</p>' +
    '<p>A <b>ConfigMap</b> is a Kubernetes object that holds <b>non-secret configuration</b> as simple <b>key/value pairs</b> (for example <code>LOG_LEVEL: info</code>) or as whole files. Your pod then reads it. The image stays the same; only the ConfigMap changes per environment.</p>' +
    '<p>A pod can use a ConfigMap in three ways:</p>' +
    '<ul><li><b>One env var from one key</b>: <code>env</code> with <code>configMapKeyRef</code>. You choose the variable name.</li>' +
    '<li><b>All keys as env vars</b>: <code>envFrom</code> with <code>configMapRef</code>. Every key becomes a variable.</li>' +
    '<li><b>Mounted as files</b>: the ConfigMap is shown as a folder, one file per key. Good for config files such as <code>nginx.conf</code>.</li></ul>' +
    '<p><b>What happens when you update a ConfigMap?</b> Mounted files are refreshed by the kubelet after a short delay (often up to a minute or so). Environment variables are <b>not</b> refreshed: they are read once when the container starts, so you must restart the pods (for example with <code>kubectl rollout restart deployment/web</code>). Also, a ConfigMap used with <code>subPath</code> never auto-updates.</p>' +
    '<div class="callout warn"><b>Not for secrets</b><p>ConfigMaps are stored as plain text. Never put passwords or keys in one. Use a Secret (next lesson). A ConfigMap is also limited to 1 MiB.</p></div>',
  diagram: [
    D.flow([
      { label: 'ConfigMap', sub: 'shop-config', kind: 'store', arrow: 'referenced by' },
      { label: 'Pod spec', sub: 'envFrom / volume', kind: 'control', arrow: 'kubelet injects' },
      { label: 'Container', sub: 'env vars or files', kind: 'pod' }
    ], { caption: 'Config lives in a ConfigMap. The pod points at it and Kubernetes hands the values to the container at start.' })
  ],
  example: {
    title: 'A shop web app that reads its settings from a ConfigMap',
    explain: '<p>First a ConfigMap with two simple settings and one small file. Then a Deployment that uses all three ways: a single variable, all keys, and a mounted folder.</p>',
    file: 'shop-config.yaml',
    yaml:
`apiVersion: v1
kind: ConfigMap
metadata:
  name: shop-config
data:
  LOG_LEVEL: "info"            # simple key/value
  CURRENCY: "EUR"
  app.properties: |            # a whole file as one key
    theme=light
    items.per.page=20
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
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
          image: nginx:1.27
          env:
            - name: LOG_LEVEL          # variable name inside the container
              valueFrom:
                configMapKeyRef:
                  name: shop-config    # which ConfigMap
                  key: LOG_LEVEL       # which key
          envFrom:
            - configMapRef:
                name: shop-config      # every key becomes an env var
          volumeMounts:
            - name: config-vol
              mountPath: /etc/shop     # files appear here
              readOnly: true
      volumes:
        - name: config-vol
          configMap:
            name: shop-config          # one file per key`,
    notes: [
      '<code>data</code> holds the key/value pairs. A multi-line value (with <code>|</code>) becomes a file when mounted.',
      '<code>configMapKeyRef</code> picks <b>one</b> key. <code>envFrom</code> takes <b>all</b> keys (keys must be valid variable names, so <code>app.properties</code> is skipped as an env var).',
      '<code>volumes</code> + <code>volumeMounts</code> show the ConfigMap as files in <code>/etc/shop</code>: <code>LOG_LEVEL</code>, <code>CURRENCY</code> and <code>app.properties</code>.'
    ],
    commands: [
      { cmd: 'kubectl create configmap shop-config --from-literal=LOG_LEVEL=info --from-literal=CURRENCY=EUR', output: 'configmap/shop-config created', note: 'A quick way to make one without writing YAML. You can also use --from-file=app.properties.' },
      { cmd: 'kubectl get configmap', output: 'NAME               DATA   AGE\nshop-config        2      8s\nkube-root-ca.crt   1      3d' },
      { cmd: 'kubectl describe configmap shop-config', output: 'Name:         shop-config\nNamespace:    default\nLabels:       <none>\nAnnotations:  <none>\n\nData\n====\nCURRENCY:\n----\nEUR\nLOG_LEVEL:\n----\ninfo\n\nBinaryData\n====\n\nEvents:  <none>' },
      { cmd: 'kubectl rollout restart deployment/web', output: 'deployment.apps/web restarted', note: 'Needed after changing a ConfigMap that is used as env vars.' }
    ]
  },
  tryIt: [
    { task: 'The sandbox cannot create ConfigMaps, but you can create the app that would use one:', cmd: 'kubectl create deployment web --image=nginx --replicas=2' },
    { task: 'Look at the pod spec the sandbox shows. In real life this is where env vars and mounted files would be listed:', cmd: 'kubectl describe deployment web' },
    { task: 'Restarting pods is how env-var config gets refreshed. Roll the image to see new pods replace old ones:', cmd: 'kubectl set image deployment/web nginx=nginx:1.27' },
    { task: 'Notice the new pod names. New pods would pick up new env var values:', cmd: 'kubectl get pods' }
  ],
  tryNote: 'Honest limitation: the sandbox has no ConfigMap object and cannot read files, so you cannot create or mount one here. The steps above only show the pod-restart behaviour that matters when config changes. On a real cluster use the <code>kubectl create configmap</code> / <code>get</code> / <code>describe</code> commands from the example, or <code>kubectl apply -f shop-config.yaml</code>.',
  mistakes: [
    'Putting passwords or API keys in a ConfigMap. It is plain text. Use a Secret.',
    'Changing a ConfigMap and expecting env vars to update. Env vars are fixed at container start; restart the pods. Only mounted files refresh (and not with <code>subPath</code>).',
    'Referencing a ConfigMap that does not exist (or is in another namespace). If it is referenced through <code>env</code> or <code>envFrom</code>, the pod shows <code>CreateContainerConfigError</code>. If it is used as a volume, the pod stays in <code>ContainerCreating</code> with <code>FailedMount</code> events. A ConfigMap must be in the same namespace as the pod.'
  ],
  quiz: [
    { q: 'Why use a ConfigMap instead of baking settings into the image?', options: ['It makes the image smaller and encrypted', 'The same image can run in many environments with different settings', 'ConfigMaps run faster than images', 'Images cannot contain text files'], answer: 1, why: 'Separating config from code means one image works everywhere; only the ConfigMap changes.' },
    { q: 'You edit a ConfigMap whose keys are used as environment variables. What happens to running pods?', options: ['They update instantly', 'They update after one minute', 'Nothing until the pods are restarted', 'They are deleted automatically'], answer: 2, why: 'Env vars are read once at container start. Restart the pods to pick up the change.' },
    { q: 'Which is the right thing to store in a ConfigMap?', options: ['A database password', 'A TLS private key', 'A log level setting', 'An API token'], answer: 2, why: 'ConfigMaps are for non-sensitive settings. Sensitive values belong in Secrets.' }
  ],
  docs: [
    { label: 'ConfigMaps', url: 'https://kubernetes.io/docs/concepts/configuration/configmap/' }
  ]
});

/* 302 Secrets */
window.LESSONS.push({
  id: 'secrets',
  level: 3,
  order: 302,
  title: 'Secrets',
  minutes: 10,
  analogy: 'A ConfigMap is a notice board anyone can read. A <b>Secret is a locked key cabinet</b>: you decide who gets a key, and you hand a worker only the one key they need. But be careful: by default the cabinet is closed with a simple latch, not a vault.',
  concept:
    '<p>A <b>Secret</b> is like a ConfigMap, but meant for <b>sensitive data</b>: passwords, API tokens, TLS keys. Keeping them in a Secret instead of the image or the pod YAML means they can be handled and protected separately.</p>' +
    '<div class="callout warn"><b>base64 is encoding, NOT encryption</b><p>The values in a Secret are shown base64-encoded. That is just a way to write bytes as text. Anyone can decode it in one command. By default Secrets are stored unencrypted in etcd (the cluster database). Treat a Secret as "access controlled", not "magically safe".</p></div>' +
    '<p><b>Common types</b> (set with <code>type</code>): <code>Opaque</code> (the default, any key/values), <code>kubernetes.io/tls</code> (certificate and key), <code>kubernetes.io/dockerconfigjson</code> (credentials to pull images from a private registry), <code>kubernetes.io/basic-auth</code> and a few others.</p>' +
    '<p><b>Using a Secret</b> works like a ConfigMap: as an environment variable (<code>secretKeyRef</code>) or as mounted files. Mounted files are the safer choice: env vars can leak into logs, crash dumps and child processes, and mounted Secret files are refreshed when the Secret changes (env vars are not).</p>' +
    '<p><b>Best practices</b></p>' +
    '<ul><li>Limit who can read Secrets with <b>RBAC</b> (role-based access control). "Can list pods" should not mean "can read Secrets".</li>' +
    '<li>Turn on <b>encryption at rest</b> for etcd (usually a cluster or cloud setting).</li>' +
    '<li>Consider an <b>external secret manager</b> (cloud vaults, HashiCorp Vault) synced into the cluster, so the source of truth is outside Git and outside the cluster.</li>' +
    '<li>Never commit Secret YAML with real values to Git.</li></ul>',
  diagram: [
    D.flow([
      { label: 'Secret', sub: 'db-credentials', kind: 'store', arrow: 'RBAC check' },
      { label: 'API Server', sub: 'allows only readers', kind: 'control', arrow: 'kubelet fetches' },
      { label: 'Pod', sub: 'mounted file', kind: 'pod' }
    ], { caption: 'Access to a Secret is controlled by RBAC. Only pods (and people) allowed to read it receive the value.' })
  ],
  example: {
    title: 'A database credential for the shop API',
    explain: '<p>The values below are obvious placeholders. Use <code>stringData</code> so you can write plain text and let Kubernetes do the base64 for you. The API reads the password from a mounted file.</p>',
    file: 'db-secret.yaml',
    yaml:
`apiVersion: v1
kind: Secret
metadata:
  name: db-credentials
type: Opaque
stringData:                      # plain text in, stored as base64
  username: "shop_user"
  password: "CHANGE-ME-placeholder"
---
apiVersion: v1
kind: Pod
metadata:
  name: api
spec:
  containers:
    - name: api
      image: nginx:1.27
      volumeMounts:
        - name: db-creds
          mountPath: /etc/db-creds   # files: username, password
          readOnly: true
  volumes:
    - name: db-creds
      secret:
        secretName: db-credentials`,
    notes: [
      '<code>type: Opaque</code> is the generic type. <code>stringData</code> is a write-only convenience; when you read the Secret back you see <code>data</code> with base64 values.',
      'The <code>secret</code> volume shows each key as a file, so the app reads <code>/etc/db-creds/password</code>.',
      'To use an env var instead, add <code>valueFrom.secretKeyRef</code> with <code>name</code> and <code>key</code>. It works, but files are preferred.'
    ],
    commands: [
      { cmd: 'kubectl create secret generic db-credentials --from-literal=username=shop_user --from-literal=password=CHANGE-ME-placeholder', output: 'secret/db-credentials created' },
      { cmd: 'kubectl get secret db-credentials', output: 'NAME             TYPE     DATA   AGE\ndb-credentials   Opaque   2      6s' },
      { cmd: 'kubectl describe secret db-credentials', output: 'Name:         db-credentials\nNamespace:    default\nLabels:       <none>\nAnnotations:  <none>\n\nType:  Opaque\n\nData\n====\npassword:  21 bytes\nusername:  9 bytes', note: 'describe hides the values and shows only sizes.' },
      { cmd: 'kubectl get secret db-credentials -o jsonpath="{.data.username}" | base64 --decode', output: 'shop_user', note: 'This proves base64 is not protection: anyone allowed to read the Secret can decode it.' }
    ]
  },
  tryIt: [
    { task: 'The sandbox has no Secret object. Create the "api" workload that would consume one:', cmd: 'kubectl create deployment api --image=nginx' },
    { task: 'Inspect it. A real pod would list mounted Secret volumes here:', cmd: 'kubectl describe deployment api' },
    { task: 'Secrets are namespaced. Make a separate namespace to keep prod credentials apart:', cmd: 'kubectl create namespace prod' },
    { task: 'List namespaces. RBAC rules and Secrets are scoped per namespace:', cmd: 'kubectl get namespaces' }
  ],
  tryNote: 'Honest limitation: Secrets cannot be created in the sandbox, and it does not read files. The steps only show the surrounding objects (a workload and a namespace). On a real cluster run the <code>kubectl create secret</code> commands from the example. Use only placeholder values in practice sessions and demos.',
  mistakes: [
    'Believing base64 means encrypted. It is trivially reversible; protect Secrets with RBAC and encryption at rest.',
    'Committing Secret YAML with real passwords to Git. Use an external secret manager or sealed/encrypted tooling instead.',
    'Passing everything as env vars. They can show up in logs and process listings; prefer mounted files for sensitive values.'
  ],
  quiz: [
    { q: 'A teammate says "our passwords are safe, they are base64 in the Secret". What is the best reply?', options: ['Correct, base64 is strong encryption', 'base64 is only encoding; restrict access with RBAC and enable encryption at rest', 'Secrets are safe only in the default namespace', 'Base64 is encrypted only if the Secret is mounted'], answer: 1, why: 'base64 is reversible by anyone. Real protection comes from RBAC, encryption at rest and good handling.' },
    { q: 'Why are mounted Secret files often preferred over env vars?', options: ['Files are faster', 'Env vars cannot hold text', 'Env vars can leak into logs and child processes, and files refresh when the Secret changes', 'Files are encrypted automatically'], answer: 2, why: 'Mounted files are less likely to leak and are updated by the kubelet; env vars are fixed at start.' },
    { q: 'Which type of Secret holds a certificate and private key?', options: ['Opaque', 'kubernetes.io/dockerconfigjson', 'ConfigMap', 'kubernetes.io/tls'], answer: 3, why: 'kubernetes.io/tls is the built-in type for tls.crt and tls.key. dockerconfigjson is for registry logins.' }
  ],
  docs: [
    { label: 'Secrets', url: 'https://kubernetes.io/docs/concepts/configuration/secret/' }
  ]
});

/* 303 Volumes */
window.LESSONS.push({
  id: 'volumes',
  level: 3,
  order: 303,
  title: 'Volumes',
  minutes: 10,
  analogy: 'A container is like a hotel room that is wiped clean every time the guest checks out. A <b>volume is a locker down the hall</b>: whatever you put in it is still there when you get a new room, and two guests (containers) can share one locker.',
  concept:
    '<p>A container\'s own filesystem is <b>ephemeral</b>. If a container crashes and the kubelet restarts it, it starts again from the clean image and every file it wrote is gone. And two containers in a pod cannot see each other\'s files by default.</p>' +
    '<p>A <b>volume</b> is a directory that belongs to the <b>pod</b>, not to one container. You declare it once under <code>spec.volumes</code>, then each container that wants it lists a <code>volumeMounts</code> entry with a <code>mountPath</code>.</p>' +
    '<ul><li><b><code>emptyDir</code></b>: an empty folder created when the pod starts on a node and deleted when the pod is removed. It survives container restarts. Good for scratch space, caches and sharing files between containers in the same pod.</li>' +
    '<li><b><code>hostPath</code></b>: mounts a file or folder from the <b>node</b> itself. Use with great caution: it ties the pod to one node and can expose the node\'s files (a security risk). Mostly for system tools.</li>' +
    '<li><b><code>configMap</code> / <code>secret</code></b>: the volume types you met in the last two lessons.</li>' +
    '<li><b><code>persistentVolumeClaim</code></b>: storage that outlives the pod (next lesson).</li></ul>' +
    '<div class="callout tip"><b>Remember</b><p>An <code>emptyDir</code> lives as long as the <i>pod</i>. It is not for data you must keep. If the pod is deleted or moved to another node, the data is gone.</p></div>',
  diagram: [
    D.nest({
      title: 'Pod "web" with a shared emptyDir',
      groups: [
        { title: 'Pod: web', kind: 'pod', items: [
          { label: 'app', sub: 'writes /logs', kind: 'pod' },
          { label: 'log-shipper', sub: 'reads /logs', kind: 'pod' },
          { label: 'emptyDir', sub: 'shared volume', kind: 'store' }
        ] }
      ],
      caption: 'Both containers mount the same pod-level volume, so what one writes the other can read.'
    })
  ],
  example: {
    title: 'A web container and a log shipper sharing a folder',
    explain: '<p>The <code>app</code> container writes a log file. A second container, <code>log-shipper</code>, reads the same folder through a shared <code>emptyDir</code>. (Here both just use a tiny busybox shell loop to keep the example short.)</p>',
    file: 'shared-volume.yaml',
    yaml:
`apiVersion: v1
kind: Pod
metadata:
  name: web
spec:
  volumes:
    - name: logs                # the pod-level volume
      emptyDir: {}              # starts empty, lives as long as the pod
  containers:
    - name: app
      image: busybox:1.36
      command: ["sh", "-c", "while true; do date >> /logs/app.log; sleep 5; done"]
      volumeMounts:
        - name: logs
          mountPath: /logs      # where app sees the volume
    - name: log-shipper
      image: busybox:1.36
      command: ["sh", "-c", "tail -F /logs/app.log"]
      volumeMounts:
        - name: logs
          mountPath: /logs
          readOnly: true        # this one only reads`,
    notes: [
      '<code>volumes</code> is declared once for the pod. <code>volumeMounts</code> is declared per container and refers to it by <code>name</code>.',
      '<code>emptyDir: {}</code> means "an empty folder on the node, deleted with the pod".',
      'The two containers can use different <code>mountPath</code>s. Here both use <code>/logs</code>, but only <code>app</code> may write.'
    ],
    commands: [
      { cmd: 'kubectl apply -f shared-volume.yaml', output: 'pod/web created' },
      { cmd: 'kubectl get pods', output: 'NAME   READY   STATUS    RESTARTS   AGE\nweb    2/2     Running   0          20s', note: '2/2 means both containers are running.' },
      { cmd: 'kubectl logs web -c log-shipper', output: 'Mon Jan  6 10:00:05 UTC 2025\nMon Jan  6 10:00:10 UTC 2025', note: 'The shipper sees lines that the app container wrote. -c picks the container.' }
    ]
  },
  tryIt: [
    { task: 'The sandbox cannot mount volumes, but you can see how a pod is an object holding containers. Start a pod:', cmd: 'kubectl run web --image=nginx' },
    { task: 'Describe it and find the Containers section. A real pod lists its Mounts and Volumes here too:', cmd: 'kubectl describe pod web' },
    { task: 'Delete the pod. With a plain pod, anything in its container filesystem is gone for good:', cmd: 'kubectl delete pod web' },
    { task: 'Check that nothing is left:', cmd: 'kubectl get pods' }
  ],
  tryNote: 'Honest limitation: the sandbox has no volume support, so this only demonstrates that pods (and their data) are disposable. On a real cluster you would run <code>kubectl apply -f shared-volume.yaml</code> and <code>kubectl logs web -c log-shipper</code> as shown in the example.',
  mistakes: [
    'Storing important data in the container filesystem or in <code>emptyDir</code>. Both disappear (the first on restart, the second when the pod goes).',
    'Using <code>hostPath</code> in normal apps. The pod only works on the node that has the files, and it can expose the node. Prefer PersistentVolumeClaims.',
    'Declaring a volume but forgetting <code>volumeMounts</code> in the container (or a mismatched <code>name</code>). The container will not see the folder.'
  ],
  quiz: [
    { q: 'A container crashes and is restarted by the kubelet. What happens to files it wrote in its own filesystem?', options: ['They are kept', 'They are lost, since it starts from the clean image', 'They move to another node', 'They are copied to the next pod'], answer: 1, why: 'The container filesystem is ephemeral. Only data in a volume can survive a container restart.' },
    { q: 'When is an emptyDir deleted?', options: ['When the container restarts', 'Every hour', 'When the pod is removed from the node', 'Never'], answer: 2, why: 'emptyDir lasts as long as the pod. It survives container restarts but not pod deletion.' },
    { q: 'How do two containers in the same pod share files?', options: ['They mount the same pod-level volume', 'They copy files with kubectl cp', 'They use different Services', 'They cannot share files'], answer: 0, why: 'A volume belongs to the pod. Each container adds a volumeMounts entry pointing to it.' }
  ],
  docs: [
    { label: 'Volumes', url: 'https://kubernetes.io/docs/concepts/storage/volumes/' }
  ]
});

/* 304 PV, PVC, StorageClass */
window.LESSONS.push({
  id: 'pv-pvc',
  level: 3,
  order: 304,
  title: 'PersistentVolumes, Claims and StorageClasses',
  minutes: 12,
  analogy: 'Renting a storage unit. The facility owner (cluster admin) builds the units (<b>PersistentVolumes</b>). You fill in a rental form saying "I need 10 GB" (a <b>PersistentVolumeClaim</b>). A <b>StorageClass</b> is the price list that says "fast SSD unit" or "cheap slow unit", and lets the facility build a unit for you on demand.',
  concept:
    '<p>Databases need data that survives pod restarts, deletions and moves. Kubernetes splits this job in two so developers do not need to know about disks:</p>' +
    '<ul><li><b>PersistentVolume (PV)</b>: a piece of real storage (a cloud disk, an NFS share) registered in the cluster. Not tied to a namespace.</li>' +
    '<li><b>PersistentVolumeClaim (PVC)</b>: a request for storage by a developer: "I need 5Gi, read-write by one node". It lives in a namespace. Kubernetes <b>binds</b> the claim to a matching PV.</li>' +
    '<li><b>StorageClass</b>: describes a kind of storage ("fast", "standard") and which provisioner creates it.</li></ul>' +
    '<p><b>Dynamic provisioning</b>: if your PVC names a StorageClass (or the cluster has a default one), Kubernetes automatically creates the PV and the underlying disk when the claim is made. Admins no longer pre-create every volume.</p>' +
    '<p><b>Access modes</b> say how the volume may be mounted: <code>ReadWriteOnce</code> (RWO, read-write by a single node), <code>ReadOnlyMany</code> (ROX, read-only by many nodes), <code>ReadWriteMany</code> (RWX, read-write by many nodes, needs storage that supports it such as NFS), and <code>ReadWriteOncePod</code> (one single pod).</p>' +
    '<p><b>Reclaim policy</b> says what happens to the PV when its claim is deleted: <code>Delete</code> (remove the disk too, the usual default for dynamic volumes) or <code>Retain</code> (keep the data for manual cleanup).</p>' +
    '<div class="callout warn"><b>Deleting a PVC can delete data</b><p>With the <code>Delete</code> policy, removing the claim removes the disk. For important data, check the policy first (or use <code>Retain</code>).</p></div>',
  diagram: [
    D.flow([
      { label: 'PVC', sub: 'asks for 5Gi RWO', kind: 'user', arrow: 'names class' },
      { label: 'StorageClass', sub: 'standard', kind: 'control', arrow: 'provisions' },
      { label: 'PV', sub: '5Gi volume', kind: 'store', arrow: 'backed by' },
      { label: 'Disk', sub: 'cloud / NFS', kind: 'node' }
    ], { caption: 'A claim goes through a StorageClass, which creates a PV on a real disk. The pod then mounts the claim.' })
  ],
  example: {
    title: 'Give the shop database durable storage',
    explain: '<p>The PVC asks for 5Gi. The pod mounts the claim at the folder where the database stores data. If the pod is deleted and recreated, the claim (and the data) remains.</p>',
    file: 'db-storage.yaml',
    yaml:
`apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: db-data
spec:
  accessModes:
    - ReadWriteOnce            # one node may mount it read-write
  storageClassName: standard   # omit to use the cluster default class
  resources:
    requests:
      storage: 5Gi             # how much we need
---
apiVersion: v1
kind: Pod
metadata:
  name: db
spec:
  containers:
    - name: db
      image: postgres:16
      env:
        - name: POSTGRES_PASSWORD
          valueFrom:
            secretKeyRef:
              name: db-credentials   # Secret from the previous lesson
              key: password
        - name: PGDATA             # use a sub-folder: a fresh cloud disk has a lost+found folder
          value: /var/lib/postgresql/data/pgdata   # that would stop postgres from starting
      volumeMounts:
        - name: data
          mountPath: /var/lib/postgresql/data
  volumes:
    - name: data
      persistentVolumeClaim:
        claimName: db-data           # use the claim above`,
    notes: [
      '<code>accessModes</code> and <code>resources.requests.storage</code> are the "rental form". <code>storageClassName</code> chooses the type of disk.',
      '<code>persistentVolumeClaim.claimName</code> connects the pod to the claim. The pod never mentions the PV or the disk.',
      'In real use a database would be run by a StatefulSet (next lesson), but a single pod keeps this example short.'
    ],
    commands: [
      { cmd: 'kubectl apply -f db-storage.yaml', output: 'persistentvolumeclaim/db-data created\npod/db created' },
      { cmd: 'kubectl get pvc', output: 'NAME      STATUS   VOLUME                                     CAPACITY   ACCESS MODES   STORAGECLASS   AGE\ndb-data   Bound    pvc-3f1a2b4c-5d6e-7f80-91a2-b3c4d5e6f708   5Gi        RWO            standard       15s', note: 'Bound means the claim found (or created) a matching PV.' },
      { cmd: 'kubectl get pv', output: 'NAME                                       CAPACITY   ACCESS MODES   RECLAIM POLICY   STATUS   CLAIM             STORAGECLASS   AGE\npvc-3f1a2b4c-5d6e-7f80-91a2-b3c4d5e6f708   5Gi        RWO            Delete           Bound    default/db-data   standard       15s' },
      { cmd: 'kubectl get storageclass', output: 'NAME                 PROVISIONER             RECLAIMPOLICY   VOLUMEBINDINGMODE      AGE\nstandard (default)   rancher.io/local-path   Delete          WaitForFirstConsumer   3d', note: 'Names and provisioners differ per cluster (cloud, minikube, kind...).' }
    ]
  },
  tryIt: [
    { task: 'The sandbox cannot create claims. Create a stand-in for the database workload (nginx plays the part of postgres here):', cmd: 'kubectl create deployment db --image=nginx:1.27' },
    { task: 'See the pod. Its name ends in a random suffix, a hint that a plain Deployment pod is disposable:', cmd: 'kubectl get pods' },
    { task: 'Delete that pod (copy its name). The Deployment makes a new one with a new name:', cmd: 'kubectl delete pod <pod-name>' },
    { task: 'Without a volume, the new pod starts with empty storage. A PVC is what would keep the data:', cmd: 'kubectl get pods' }
  ],
  tryNote: 'Honest limitation: there are no PVs, PVCs or StorageClasses in the sandbox, so the steps only show that pods are replaceable. On a real cluster run <code>kubectl apply -f db-storage.yaml</code>, then <code>kubectl get pvc</code>, <code>kubectl get pv</code> and <code>kubectl get storageclass</code>.',
  mistakes: [
    'Expecting <code>ReadWriteOnce</code> to mean "one pod". It means one <i>node</i>; several pods on the same node can share it. Use <code>ReadWriteOncePod</code> for one pod.',
    'Deleting a PVC without checking the reclaim policy. With <code>Delete</code>, the disk and data go too.',
    'A PVC stuck in <code>Pending</code>: usually no matching PV, a wrong <code>storageClassName</code>, or no default StorageClass. Check <code>kubectl describe pvc</code>.'
  ],
  quiz: [
    { q: 'Who creates a PersistentVolumeClaim?', options: ['The cluster admin only', 'The developer who needs storage for an app', 'The kubelet', 'The container runtime'], answer: 1, why: 'Developers claim storage. Admins (or a StorageClass provisioner) supply the actual volumes.' },
    { q: 'What does dynamic provisioning do?', options: ['Resizes pods automatically', 'Copies data between clusters', 'Encrypts all volumes', 'Creates a PV and its disk automatically when a PVC asks for storage'], answer: 3, why: 'The StorageClass provisioner creates the disk on demand, so admins need not pre-create volumes.' },
    { q: 'A PV has reclaim policy Delete. You delete its PVC. What happens?', options: ['The PV and the underlying storage are removed', 'Nothing, the data is kept', 'The pod is restarted', 'The StorageClass is deleted'], answer: 0, why: 'Delete means the volume and its backing storage are removed when the claim goes. Retain keeps them for manual cleanup.' }
  ],
  docs: [
    { label: 'Persistent Volumes', url: 'https://kubernetes.io/docs/concepts/storage/persistent-volumes/' },
    { label: 'Storage Classes', url: 'https://kubernetes.io/docs/concepts/storage/storage-classes/' }
  ]
});

/* 305 StatefulSets */
window.LESSONS.push({
  id: 'statefulsets',
  level: 3,
  order: 305,
  title: 'StatefulSets',
  minutes: 12,
  analogy: 'A Deployment is like a taxi fleet: any taxi will do and if one breaks you get "a" new one. A <b>StatefulSet is like numbered hotel rooms</b>: room 0, room 1, room 2. If room 1 is renovated, the guest comes back to room 1, with their own belongings still inside.',
  concept:
    '<p>Deployments treat pods as <b>interchangeable</b>: random names, any order, shared or no storage. That is perfect for stateless web apps but wrong for things like databases, where each copy has its own data and identity.</p>' +
    '<p>A <b>StatefulSet</b> manages pods that need:</p>' +
    '<ul><li><b>Stable names</b>: pods are called <code>web-0</code>, <code>web-1</code>, <code>web-2</code>. If <code>web-1</code> is recreated it keeps the name <code>web-1</code>.</li>' +
    '<li><b>Stable network identity</b>: through a <b>headless Service</b> (<code>clusterIP: None</code>) each pod gets its own DNS name such as <code>web-0.web.default.svc.cluster.local</code>.</li>' +
    '<li><b>Ordered startup and shutdown</b>: by default pod 0 must be Running and Ready before pod 1 starts; scaling down removes the highest number first.</li>' +
    '<li><b>Their own storage</b>: <code>volumeClaimTemplates</code> creates a separate PVC for each pod (<code>data-web-0</code>, <code>data-web-1</code>). When a pod is rescheduled it reattaches to its own claim.</li></ul>' +
    '<p><b>When to use which:</b> use a <b>Deployment</b> for stateless apps (web servers, APIs). Use a <b>StatefulSet</b> when each replica needs a stable identity and its own persistent data (databases, message brokers, clustered stores).</p>' +
    '<div class="callout tip"><b>Good to know</b><p>Deleting a StatefulSet does <b>not</b> delete its PVCs by default. That protects your data, but you must clean the claims up yourself.</p></div>',
  diagram: [
    D.nest({
      title: 'StatefulSet "db" (3 replicas)',
      groups: [
        { title: 'db-0', kind: 'pod', items: [{ label: 'Pod db-0', sub: 'starts first', kind: 'pod' }, { label: 'PVC data-db-0', sub: 'its own disk', kind: 'store' }] },
        { title: 'db-1', kind: 'pod', items: [{ label: 'Pod db-1', sub: 'starts second', kind: 'pod' }, { label: 'PVC data-db-1', sub: 'its own disk', kind: 'store' }] },
        { title: 'db-2', kind: 'pod', items: [{ label: 'Pod db-2', sub: 'starts third', kind: 'pod' }, { label: 'PVC data-db-2', sub: 'its own disk', kind: 'store' }] }
      ],
      gw: 180,
      caption: 'Each pod has a fixed number and its own claim. Recreated pods keep their name and reattach to the same disk.'
    })
  ],
  example: {
    title: 'A small 3-replica database cluster',
    explain: '<p>A headless Service gives each pod a stable DNS name. The StatefulSet points at it with <code>serviceName</code> and uses <code>volumeClaimTemplates</code> so every pod gets its own 1Gi disk. (The password here is a placeholder read from a Secret.)</p>',
    file: 'db-statefulset.yaml',
    yaml:
`apiVersion: v1
kind: Service
metadata:
  name: db
spec:
  clusterIP: None            # headless: no single IP, DNS per pod
  selector:
    app: db
  ports:
    - port: 5432
---
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: db
spec:
  serviceName: db            # the headless Service above
  replicas: 3                # pods: db-0, db-1, db-2
  selector:
    matchLabels:
      app: db
  template:
    metadata:
      labels:
        app: db
    spec:
      containers:
        - name: db
          image: postgres:16
          env:
            - name: POSTGRES_PASSWORD
              valueFrom:
                secretKeyRef:
                  name: db-credentials
                  key: password
            - name: PGDATA         # sub-folder, because a fresh cloud disk has a lost+found folder
              value: /var/lib/postgresql/data/pgdata
          volumeMounts:
            - name: data
              mountPath: /var/lib/postgresql/data
  volumeClaimTemplates:      # one PVC is created per pod
    - metadata:
        name: data
      spec:
        accessModes: ["ReadWriteOnce"]
        resources:
          requests:
            storage: 1Gi`,
    notes: [
      '<code>clusterIP: None</code> makes the Service headless: DNS returns the individual pod addresses, so <code>db-0.db</code> reaches pod 0.',
      '<code>serviceName</code> tells the StatefulSet which headless Service gives its pods their DNS names.',
      '<code>volumeClaimTemplates</code> is a template, not one claim. You get <code>data-db-0</code>, <code>data-db-1</code>, <code>data-db-2</code>.'
    ],
    commands: [
      { cmd: 'kubectl apply -f db-statefulset.yaml', output: 'service/db created\nstatefulset.apps/db created' },
      { cmd: 'kubectl get pods', output: 'NAME   READY   STATUS    RESTARTS   AGE\ndb-0   1/1     Running   0          40s\ndb-1   1/1     Running   0          25s\ndb-2   1/1     Running   0          10s', note: 'Ordered names, each started after the previous was ready.' },
      { cmd: 'kubectl get pvc', output: 'NAME        STATUS   VOLUME                                     CAPACITY   ACCESS MODES   STORAGECLASS   AGE\ndata-db-0   Bound    pvc-1a2b3c4d-0001-4a5b-8c6d-7e8f9a0b1c2d   1Gi        RWO            standard       40s\ndata-db-1   Bound    pvc-1a2b3c4d-0002-4a5b-8c6d-7e8f9a0b1c2d   1Gi        RWO            standard       25s\ndata-db-2   Bound    pvc-1a2b3c4d-0003-4a5b-8c6d-7e8f9a0b1c2d   1Gi        RWO            standard       10s' }
    ]
  },
  tryIt: [
    { task: 'The sandbox has no StatefulSets. Create a Deployment with 3 replicas for contrast:', cmd: 'kubectl create deployment web --image=nginx --replicas=3' },
    { task: 'Look at the pod names. They have random suffixes, not 0, 1, 2:', cmd: 'kubectl get pods' },
    { task: 'Delete one pod (copy its name):', cmd: 'kubectl delete pod <pod-name>' },
    { task: 'The replacement has a brand-new random name. A StatefulSet would bring back the same name (for example web-1):', cmd: 'kubectl get pods' }
  ],
  tryNote: 'Honest limitation: StatefulSets cannot be created in the sandbox. The steps show how a Deployment behaves so you can contrast it with the stable <code>db-0</code>, <code>db-1</code>, <code>db-2</code> names in the example. On a real cluster use <code>kubectl apply -f db-statefulset.yaml</code>, then <code>kubectl get pods</code> and <code>kubectl get pvc</code>.',
  mistakes: [
    'Using a StatefulSet for a stateless app. It adds ordering and storage overhead you do not need; use a Deployment.',
    'Forgetting the headless Service or a wrong <code>serviceName</code>. The pods run but the per-pod DNS names will not work.',
    'Assuming a StatefulSet replicates your data. It only gives identity and storage. Replication between database pods is the database\'s own job.'
  ],
  quiz: [
    { q: 'A pod named db-1 in a StatefulSet is deleted. What is the replacement called?', options: ['db-1, the same name', 'db-7x9kq, a random name', 'db-3, the next number', 'It depends on the node'], answer: 0, why: 'StatefulSet pods keep stable identities, so the replacement is db-1 and reattaches to its own claim.' },
    { q: 'What do volumeClaimTemplates do?', options: ['Create one shared disk for all pods', 'Create a separate PVC for each pod', 'Delete old volumes', 'Copy data between pods'], answer: 1, why: 'The template is stamped out once per replica, giving data-db-0, data-db-1 and so on.' },
    { q: 'Which workload is best for a stateless REST API with 5 identical copies?', options: ['StatefulSet', 'A bare Pod', 'PersistentVolume', 'Deployment'], answer: 3, why: 'Identical, interchangeable copies are what Deployments are for. StatefulSets suit identity and per-pod data.' }
  ],
  docs: [
    { label: 'StatefulSets', url: 'https://kubernetes.io/docs/concepts/workloads/controllers/statefulset/' }
  ]
});

/* 306 Mini project */
window.LESSONS.push({
  id: 'mini-project-shop',
  level: 3,
  order: 306,
  title: 'Putting it together: a small shop',
  minutes: 15,
  analogy: 'You have learned each tool one by one, like a carpenter learning the saw, the plane and the drill. Now you <b>build a small piece of furniture</b> with all of them: a tiny online shop with a web front and an API behind it.',
  concept:
    '<p>Before the build, a quick recap of everything so far. Tick each one off in your head:</p>' +
    '<table style="width:100%;border-collapse:collapse;font-size:.92em"><thead><tr><th style="text-align:left;padding:6px 8px;border-bottom:1px solid var(--line)">Level</th><th style="text-align:left;padding:6px 8px;border-bottom:1px solid var(--line)">Idea</th><th style="text-align:left;padding:6px 8px;border-bottom:1px solid var(--line)">What it gives you</th></tr></thead><tbody>' +
    '<tr><td style="padding:6px 8px;border-bottom:1px solid var(--line)">0</td><td style="padding:6px 8px;border-bottom:1px solid var(--line)">Desired state, control loop</td><td style="padding:6px 8px;border-bottom:1px solid var(--line)">You declare, Kubernetes fixes reality</td></tr>' +
    '<tr><td style="padding:6px 8px;border-bottom:1px solid var(--line)">1</td><td style="padding:6px 8px;border-bottom:1px solid var(--line)">Pods, ReplicaSets, Deployments, namespaces, labels</td><td style="padding:6px 8px;border-bottom:1px solid var(--line)">Copies of your app, rolling updates, rollback, separated environments</td></tr>' +
    '<tr><td style="padding:6px 8px;border-bottom:1px solid var(--line)">2</td><td style="padding:6px 8px;border-bottom:1px solid var(--line)">Services, Ingress, network policies</td><td style="padding:6px 8px;border-bottom:1px solid var(--line)">Stable addresses, outside access and traffic rules</td></tr>' +
    '<tr><td style="padding:6px 8px;border-bottom:1px solid var(--line)">3</td><td style="padding:6px 8px;border-bottom:1px solid var(--line)">ConfigMaps, Secrets, Volumes, PVCs, StatefulSets</td><td style="padding:6px 8px;border-bottom:1px solid var(--line)">Settings, credentials and durable data</td></tr>' +
    '</tbody></table>' +
    '<p><b>Checklist for a real app:</b></p>' +
    '<ul><li>Put it in its own <b>namespace</b>.</li>' +
    '<li>Run stateless parts (web, api) as <b>Deployments</b> with several replicas.</li>' +
    '<li>Give each a <b>Service</b> so others can reach it by name.</li>' +
    '<li>Keep settings in a <b>ConfigMap</b> and credentials in a <b>Secret</b>.</li>' +
    '<li>Run the database as a <b>StatefulSet</b> with a <b>PVC</b> for its data.</li>' +
    '<li>Update with a <b>rolling update</b>; use <b>rollback</b> if it breaks.</li></ul>' +
    '<p>The sandbox cannot run ConfigMaps, Secrets or storage, so in the exercise below you build the part it <i>can</i> run: the namespace, the two Deployments, the Services, a scale-up, a rolling update and a rollback.</p>',
  diagram: [
    D.nest({
      title: 'Namespace "shop"',
      groups: [
        { title: 'web', kind: 'svc', items: [{ label: 'Service web', sub: 'port 80', kind: 'svc' }, { label: 'Deployment web', sub: '3 replicas', kind: 'control' }, { label: 'ConfigMap', sub: 'shop-config', kind: 'store' }] },
        { title: 'api', kind: 'svc', items: [{ label: 'Service api', sub: 'port 80', kind: 'svc' }, { label: 'Deployment api', sub: '2 replicas', kind: 'control' }, { label: 'Secret', sub: 'db-credentials', kind: 'store' }] },
        { title: 'db', kind: 'node', items: [{ label: 'StatefulSet db', sub: 'db-0', kind: 'control' }, { label: 'PVC data-db-0', sub: 'durable disk', kind: 'store' }, { label: 'Service db', sub: 'headless', kind: 'svc' }] }
      ],
      gw: 190,
      caption: 'The whole shop. In the sandbox you build the web and api Deployments and Services; ConfigMap, Secret and the database use real-cluster features.'
    }),
    D.flow([
      { label: 'Customer', sub: 'browser', kind: 'user', arrow: 'HTTP' },
      { label: 'Service web', sub: 'stable address', kind: 'svc', arrow: 'balances' },
      { label: 'web pods', sub: 'x3', kind: 'pod', arrow: 'calls api' },
      { label: 'Service api', sub: 'stable address', kind: 'svc', arrow: 'balances' },
      { label: 'api pods', sub: 'x2', kind: 'pod' }
    ], { caption: 'A request path through the shop: each hop goes through a Service, never to a pod directly.' })
  ],
  example: {
    title: 'The shop on a real cluster, command by command',
    explain: '<p>These are the same steps you will run in the sandbox, as you would type them against a real cluster. Config, credentials and the database would be added with the YAML from earlier lessons.</p>',
    file: 'shop-setup.sh',
    yaml:
`# 1. Namespace and apps
kubectl create namespace shop
kubectl create deployment web --image=nginx:1.26 --replicas=3 -n shop
kubectl create deployment api --image=nginx:1.26 --replicas=2 -n shop

# 2. Give each a stable address
kubectl expose deployment web --port=80 -n shop
kubectl expose deployment api --port=80 -n shop

# 3. Config and credentials (real cluster only, placeholder values)
kubectl create configmap shop-config --from-literal=CURRENCY=EUR -n shop
kubectl create secret generic db-credentials --from-literal=password=CHANGE-ME-placeholder -n shop`,
    notes: [
      '<code>-n shop</code> puts every object in the <code>shop</code> namespace so it stays apart from other projects.',
      '<code>kubectl expose</code> creates a Service whose selector matches the Deployment\'s pods.',
      'Step 3 is not runnable in the sandbox. Real clusters also need the database StatefulSet and PVC from the previous lessons.'
    ],
    commands: [
      { cmd: 'kubectl get pods,deploy,svc -n shop', output: 'NAME                       READY   STATUS    RESTARTS   AGE\npod/web-6f8d9c7b5-2kq9x    1/1     Running   0          1m\npod/web-6f8d9c7b5-8hj4p    1/1     Running   0          1m\npod/web-6f8d9c7b5-xn7vt    1/1     Running   0          1m\npod/api-5c7b8d9f6-m2w5z    1/1     Running   0          1m\npod/api-5c7b8d9f6-t9r8d    1/1     Running   0          1m\n\nNAME                  READY   UP-TO-DATE   AVAILABLE   AGE\ndeployment.apps/web   3/3     3            3           1m\ndeployment.apps/api   2/2     2            2           1m\n\nNAME          TYPE        CLUSTER-IP      EXTERNAL-IP   PORT(S)   AGE\nservice/web   ClusterIP   10.96.120.14    <none>        80/TCP    50s\nservice/api   ClusterIP   10.96.201.77    <none>        80/TCP    45s', note: 'Real kubectl can list several resource types in one command with commas. The sandbox needs one get per type (see the exercise).' }
    ]
  },
  tryIt: [
    { task: 'Create the namespace for the shop:', cmd: 'kubectl create namespace shop' },
    { task: 'Create the web and api Deployments in it (run both):', cmd: 'kubectl create deployment web --image=nginx:1.26 --replicas=2 -n shop' },
    { task: 'Now the api:', cmd: 'kubectl create deployment api --image=nginx:1.26 --replicas=2 -n shop' },
    { task: 'Expose both with Services (run the web one, then the api one):', cmd: 'kubectl expose deployment web --port=80 -n shop' },
    { task: 'Expose the api:', cmd: 'kubectl expose deployment api --port=80 -n shop' },
    { task: 'Black Friday! Scale web up to 4 copies:', cmd: 'kubectl scale deployment web --replicas=4 -n shop' },
    { task: 'Roll out a new web version (<code>kubectl create deployment</code> names the container after the image, so here it is <code>nginx</code>):', cmd: 'kubectl set image deployment/web nginx=nginx:1.27 -n shop' },
    { task: 'Check the rollout finished:', cmd: 'kubectl rollout status deployment/web -n shop' },
    { task: 'Oops, version 1.27 misbehaves. Roll back:', cmd: 'kubectl rollout undo deployment/web -n shop' },
    { task: 'View everything: pods, then deployments, then services:', cmd: 'kubectl get pods -n shop' },
    { task: 'Deployments in the shop:', cmd: 'kubectl get deployments -n shop' },
    { task: 'Services in the shop:', cmd: 'kubectl get services -n shop' }
  ],
  tryNote: 'You are using the sandbox\'s limited command set, so <code>kubectl get pods,deploy,svc -n shop</code> is replaced by three separate <code>get</code> commands. ConfigMaps, Secrets, PVCs and the StatefulSet database from this level cannot run here, so use the example commands and earlier lessons\' YAML on a real cluster (for example minikube or kind).',
  mistakes: [
    'Forgetting <code>-n shop</code> and creating things in the <code>default</code> namespace. Commands then say "not found" when you look in <code>shop</code>.',
    'Running the database as a normal Deployment with no PVC. Data vanishes whenever the pod is replaced.',
    'Treating the checklist as optional. Without Services the pods cannot be found reliably, and without a rollback plan a bad release hurts customers.'
  ],
  quiz: [
    { q: 'Which object gives the web pods a stable address that survives pod replacement?', options: ['A Deployment', 'A Service', 'A ConfigMap', 'A namespace'], answer: 1, why: 'Pods come and go with new IPs. A Service gives one stable name and IP that load-balances to the current pods.' },
    { q: 'In the shop, which part should run as a StatefulSet with a PVC?', options: ['The web front end', 'The api', 'The database', 'The namespace'], answer: 2, why: 'The database needs stable identity and durable storage. Web and api are stateless and fit Deployments.' },
    { q: 'You roll out web 1.27 and it breaks. What is the fastest safe fix?', options: ['Delete the namespace', 'Edit every pod by hand', 'Scale to 0 and give up', 'kubectl rollout undo deployment/web -n shop'], answer: 3, why: 'Deployments keep revision history. rollout undo returns to the previous working ReplicaSet with a rolling update.' }
  ],
  docs: [
    { label: 'Kubernetes Basics tutorial', url: 'https://kubernetes.io/docs/tutorials/kubernetes-basics/' },
    { label: 'kubectl quick reference', url: 'https://kubernetes.io/docs/reference/kubectl/quick-reference/' }
  ]
});
