/* REFERENCE LESSON: match this depth, tone and structure. */
window.LESSONS.push({
  id: 'why-kubernetes',
  level: 0,
  order: 1,
  title: 'Why Kubernetes?',
  minutes: 8,
  analogy: 'Imagine a busy restaurant kitchen. You do not tell each cook what to do every second. You hang up the order ("3 burgers, 2 salads") and a head chef makes sure it all gets cooked, replaces a cook who goes home sick, and adds more cooks when the rush starts. <b>Kubernetes is the head chef for your applications.</b>',
  concept:
    '<p>Modern apps are packaged into <b>containers</b>, small boxes that hold your code and everything it needs to run. One container is easy. But a real product may have <b>hundreds of containers</b> spread over many machines, and that raises hard questions:</p>' +
    '<ul><li>A machine crashes at 3 a.m. Who restarts the containers that were on it?</li>' +
    '<li>Traffic doubles on Black Friday. Who starts more copies?</li>' +
    '<li>You ship a new version. How do you update without downtime, and undo it if it is broken?</li>' +
    '<li>How do the containers find and talk to each other when they keep moving?</li></ul>' +
    '<p><b>Kubernetes</b> (often written <b>K8s</b>) is an open-source system that answers all of these. You describe the <b>desired state</b> ("I want 3 copies of my web app running version 2"). Kubernetes continuously compares that wish with reality and fixes any difference. This loop is the heart of everything you will learn.</p>' +
    '<div class="callout tip"><b>The key mindset</b><p>You do not say <i>how</i> ("start container A on machine 2"). You say <i>what</i> ("keep 3 copies running"). Kubernetes figures out the how.</p></div>',
  diagram: [
    D.flow([
      { label: 'You', sub: '"I want 3 copies"', kind: 'user', arrow: 'declare' },
      { label: 'API Server', sub: 'stores desired state', kind: 'control', arrow: 'watch' },
      { label: 'Controllers', sub: 'compare wish vs reality', kind: 'control', arrow: 'create / fix' },
      { label: 'Pods running', sub: '3 of 3 ✓', kind: 'pod' }
    ], { caption: 'The control loop: declare what you want, Kubernetes keeps reality matching it.' })
  ],
  example: {
    title: 'What "telling Kubernetes what you want" looks like',
    explain: '<p>This short file says: "run 3 copies of the nginx web server". Do not worry about every line yet. You will learn each part in the next lessons.</p>',
    file: 'web.yaml',
    yaml:
`apiVersion: apps/v1
kind: Deployment          # what we are asking for
metadata:
  name: web               # a name for it
spec:
  replicas: 3             # DESIRED STATE: keep 3 copies running
  selector:
    matchLabels:
      app: web
  template:               # the blueprint for each copy
    metadata:
      labels:
        app: web
    spec:
      containers:
        - name: web
          image: nginx:1.27   # the container image to run`,
    notes: [
      '<code>kind: Deployment</code> is the type of object. Deployments keep copies of an app running and update them safely.',
      '<code>replicas: 3</code> is the wish. Change it to 5 and Kubernetes starts two more.',
      '<code>image: nginx:1.27</code> is the packaged app to run in each copy.'
    ],
    commands: [
      { cmd: 'kubectl apply -f web.yaml', output: 'deployment.apps/web created' },
      { cmd: 'kubectl get pods', output: 'NAME                   READY   STATUS    RESTARTS   AGE\nweb-7d9c6b8f5d-4xk2p   1/1     Running   0          12s\nweb-7d9c6b8f5d-9mtrq   1/1     Running   0          12s\nweb-7d9c6b8f5d-hz6vw   1/1     Running   0          12s', note: 'Three pods, exactly what we asked for.' }
    ]
  },
  tryIt: [
    { task: 'Ask for 3 copies of a web server:', cmd: 'kubectl create deployment web --image=nginx --replicas=3' },
    { task: 'See the pods appear (run it twice):', cmd: 'kubectl get pods' },
    { task: 'Now "crash" one pod. Copy a pod name from above and delete it:', cmd: 'kubectl delete pod <pod-name>' },
    { task: 'Check again. A replacement appeared on its own:', cmd: 'kubectl get pods' }
  ],
  tryNote: 'On a real cluster you would run <code>kubectl apply -f web.yaml</code> with the file above. The sandbox cannot read files, so it uses <code>create deployment</code> instead.',
  mistakes: [
    'Thinking Kubernetes <i>is</i> a container. It is the system that <i>manages</i> containers across many machines.',
    'Trying to start and fix containers by hand. In Kubernetes you change the desired state and let it do the work.',
    'Assuming you need Kubernetes for every app. A single small app on one server often does not.'
  ],
  quiz: [
    { q: 'What does it mean to declare "desired state"?', options: ['Listing every command to run in order', 'Describing what you want running and letting Kubernetes make it so', 'Restarting containers manually', 'Choosing which machine runs each container'], answer: 1, why: 'You describe the end result. Kubernetes continuously works to match reality to it.' },
    { q: 'A machine fails and its containers disappear. What does Kubernetes do?', options: ['Nothing, you must restart them', 'Emails you and waits', 'Notices reality differs from the wish and starts replacements elsewhere', 'Deletes the application'], answer: 2, why: 'This self-healing comes from the control loop that compares desired and actual state.' },
    { q: 'What is "K8s"?', options: ['A container image', 'A shorthand for Kubernetes (K, 8 letters, s)', 'A command-line tool', 'A cloud provider'], answer: 1, why: 'K, then 8 letters, then s. It is just a nickname for Kubernetes.' }
  ],
  docs: [
    { label: 'What is Kubernetes?', url: 'https://kubernetes.io/docs/concepts/overview/' },
    { label: 'Kubernetes Components', url: 'https://kubernetes.io/docs/concepts/overview/components/' }
  ]
});
