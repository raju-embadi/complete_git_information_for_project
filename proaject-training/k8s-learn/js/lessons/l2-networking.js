/* Level 2: Networking. Services, service types, DNS, Ingress, NetworkPolicy. */

/* ---------- 201: Services ---------- */
window.LESSONS.push({
  id: 'services',
  level: 2,
  order: 201,
  title: 'Services',
  minutes: 10,
  analogy: 'Think of a pizza shop with several delivery drivers. Drivers come and go, and each has a different phone number. You do not call a driver. You call the <b>shop\'s one phone number</b>, and the shop passes your order to a driver who is free. <b>A Service is that one stable phone number</b> for a group of pods that keep changing.',
  concept:
    '<p>Pods are <b>ephemeral</b>: they can be killed, replaced or moved at any time. Every new pod gets a <b>new IP address</b>. If your web pod talked to an API pod by IP, it would break the first time the API pod was replaced.</p>' +
    '<p>A <b>Service</b> fixes this. It gives a group of pods one <b>stable virtual IP</b> (called the <b>ClusterIP</b>) and a stable name. Clients talk to the Service. Kubernetes passes each request on to one of the healthy pods behind it, which spreads the load.</p>' +
    '<p>How does a Service know which pods belong to it? Through a <b>label selector</b>, the same labels you met earlier. A Service with <code>selector: app: api</code> sends traffic to every pod labelled <code>app=api</code>.</p>' +
    '<ul><li><b>Endpoints</b> are the list of pod IP:port pairs that currently match the selector and are ready. Kubernetes keeps this list up to date for you (internally as EndpointSlice objects, which <code>kubectl describe service</code> shows as Endpoints).</li>' +
    '<li>When a pod dies and a new one starts, the Endpoints change. The Service address does <b>not</b>.</li>' +
    '<li>A pod that is not <b>Ready</b> is left out of the Endpoints, so it gets no traffic.</li></ul>' +
    '<div class="callout tip"><b>Remember</b><p>Pods come and go. The Service stays. Always point clients at the Service, never at a pod IP.</p></div>',
  diagram: [
    D.flow([
      { label: 'Client', sub: 'a web pod', kind: 'user', arrow: 'calls one IP' },
      { label: 'Service', sub: 'api  10.96.0.20', kind: 'svc', arrow: 'selector app=api' },
      { label: 'Endpoints', sub: 'live pod list', kind: 'store', arrow: 'picks one' },
      { label: 'Pod api-1', sub: '10.244.1.7', kind: 'pod' }
    ], { caption: 'The client only knows the Service IP. Kubernetes picks a matching, ready pod for each connection.' }),
    D.nest({
      title: 'One Service, three pods behind it',
      groups: [
        { title: 'Service: api', kind: 'svc', items: [{ label: 'ClusterIP', sub: '10.96.0.20:80', kind: 'svc' }, { label: 'selector', sub: 'app=api', kind: 'store' }] },
        { title: 'Matching pods', kind: 'node', items: [{ label: 'api-a', sub: '10.244.1.7', kind: 'pod' }, { label: 'api-b', sub: '10.244.2.4', kind: 'pod' }, { label: 'api-c', sub: '10.244.1.9', kind: 'pod' }] }
      ],
      caption: 'The Service address never changes. The pod IPs on the right can change at any time.'
    })
  ],
  example: {
    title: 'A Service for the shop API',
    explain: '<p>This Service gives every pod labelled <code>app: api</code> one stable address. Other pods can reach it at <code>api</code> on port 80.</p>',
    file: 'api-service.yaml',
    yaml:
`apiVersion: v1
kind: Service
metadata:
  name: api               # the stable name clients use
spec:
  selector:
    app: api              # send traffic to pods with this label
  ports:
    - port: 80            # the port the Service listens on
      targetPort: 8080    # the port the container listens on`,
    notes: [
      '<code>selector</code> is how the Service finds its pods. If no pod has this label, the Service has no endpoints.',
      '<code>port</code> is what clients connect to. <code>targetPort</code> is where the container really listens.',
      'No <code>type</code> is given, so it defaults to <code>ClusterIP</code>: reachable only inside the cluster.'
    ],
    commands: [
      { cmd: 'kubectl apply -f api-service.yaml', output: 'service/api created' },
      { cmd: 'kubectl get endpoints api', output: 'NAME   ENDPOINTS                                      AGE\napi    10.244.1.7:8080,10.244.1.9:8080,10.244.2.4:8080   20s', note: 'One entry per ready pod. These change as pods come and go.' }
    ]
  },
  tryIt: [
    { task: 'Create a deployment with 3 pods:', cmd: 'kubectl create deployment api --image=nginx --replicas=3' },
    { task: 'Put a Service in front of it:', cmd: 'kubectl expose deployment api --port=80' },
    { task: 'List the Service and note its stable CLUSTER-IP:', cmd: 'kubectl get services' },
    { task: 'Describe it and look at the Endpoints line (three pod IPs):', cmd: 'kubectl describe service api' },
    { task: 'List the pods, then delete one by name. Describe the Service again: Endpoints changed, the Service IP did not:', cmd: 'kubectl delete pod <pod-name>' }
  ],
  tryNote: 'On a real cluster you would run <code>kubectl apply -f api-service.yaml</code>, and <code>kubectl get endpoints api</code> shows the live pod list. <code>kubectl expose</code> builds the same Service from the deployment\'s labels.',
  mistakes: [
    'A selector that does not match the pod labels. The Service is created but has <b>no endpoints</b>, so connections fail. Compare the selector with the pod labels first.',
    'Using a pod IP instead of the Service. The pod IP is gone as soon as the pod is replaced.',
    'Mixing up <code>port</code> and <code>targetPort</code>. If the container listens on 8080 but <code>targetPort</code> is 80, requests go nowhere.'
  ],
  quiz: [
    { q: 'Why do we put a Service in front of pods?', options: ['Pods cannot run without one', 'Pod IPs change, and a Service gives a stable address', 'It makes pods start faster', 'It stores the pod data'], answer: 1, why: 'Pods are replaced often and get new IPs. The Service address stays the same and forwards to whichever pods are ready.' },
    { q: 'How does a Service choose which pods to send traffic to?', options: ['By pod name', 'By the node they run on', 'By a label selector', 'Randomly across the whole cluster'], answer: 2, why: 'The selector matches pod labels. Only matching, ready pods become endpoints.' },
    { q: 'A Service shows <none> for Endpoints. What is the most likely cause?', options: ['The selector matches no ready pods', 'The cluster is out of memory', 'The Service is too old', 'The port is above 1000'], answer: 0, why: 'Empty endpoints mean no ready pod matches the selector. Check labels and pod readiness.' }
  ],
  docs: [
    { label: 'Service', url: 'https://kubernetes.io/docs/concepts/services-networking/service/' },
    { label: 'Labels and selectors', url: 'https://kubernetes.io/docs/concepts/overview/working-with-objects/labels/' }
  ]
});

/* ---------- 202: Service types ---------- */
window.LESSONS.push({
  id: 'service-types',
  level: 2,
  order: 202,
  title: 'Service Types',
  minutes: 10,
  analogy: 'An office building has three kinds of doors. The <b>internal door</b> only staff can use (ClusterIP). A <b>side door</b> with a number on it that anyone who knows the building can knock on (NodePort). And a <b>public front entrance with a reception desk</b> run by the city (LoadBalancer). Same offices inside, different ways in.',
  concept:
    '<p>Every Service has a <b>type</b> that decides who can reach it.</p>' +
    '<ul><li><b>ClusterIP</b> (default): a virtual IP reachable <b>only inside the cluster</b>. Use it for internal parts such as a database or an internal API.</li>' +
    '<li><b>NodePort</b>: also opens the same port (default range 30000-32767) on <b>every node</b>. Outside traffic to <code>nodeIP:nodePort</code> reaches the Service. Handy for tests and simple setups.</li>' +
    '<li><b>LoadBalancer</b>: asks your cloud provider for an external load balancer with a public address that points at the Service. It builds on NodePort. This is the usual way to expose one app on a cloud. On a local cluster the external IP often stays <code>&lt;pending&gt;</code> unless you add something that provides load balancers.</li>' +
    '<li><b>ExternalName</b>: a different kind. It has no pods. It simply makes a Service name resolve to another DNS name, such as <code>db.example.com</code>. Brief mention only.</li></ul>' +
    '<p>Three port fields confuse everyone at first:</p>' +
    '<ul><li><code>port</code>: the port the <b>Service</b> listens on.</li>' +
    '<li><code>targetPort</code>: the port the <b>container</b> listens on. If you leave it out, it defaults to the same value as <code>port</code>.</li>' +
    '<li><code>nodePort</code>: the port opened on each <b>node</b> (NodePort and LoadBalancer only). Kubernetes picks one if you do not.</li></ul>' +
    '<div class="callout tip"><b>Rule of thumb</b><p>Start with ClusterIP. Expose to the outside only what must be public. Each type includes the one before it: LoadBalancer contains NodePort, which contains ClusterIP.</p></div>',
  diagram: [
    D.nest({
      title: 'Each type builds on the previous one',
      groups: [
        { title: 'ClusterIP', kind: 'svc', items: [{ label: 'cluster IP', sub: 'inside only', kind: 'svc' }] },
        { title: 'NodePort', kind: 'node', items: [{ label: 'cluster IP', sub: 'inside', kind: 'svc' }, { label: 'node port', sub: '30000-32767', kind: 'node' }] },
        { title: 'LoadBalancer', kind: 'control', items: [{ label: 'cluster IP', sub: 'inside', kind: 'svc' }, { label: 'node port', sub: 'on each node', kind: 'node' }, { label: 'external IP', sub: 'from the cloud', kind: 'user' }] }
      ],
      caption: 'LoadBalancer = NodePort + ClusterIP + a cloud load balancer in front.'
    }),
    D.flow([
      { label: 'Outside user', sub: 'browser', kind: 'user', arrow: 'port 80' },
      { label: 'Cloud LB', sub: 'external IP', kind: 'control', arrow: 'nodePort 31080' },
      { label: 'Service', sub: 'port 80', kind: 'svc', arrow: 'targetPort 8080' },
      { label: 'Pod', sub: 'listens on 8080', kind: 'pod' }
    ], { caption: 'Follow the three port fields along the path of one request.' })
  ],
  example: {
    title: 'A Service for the public shop website',
    explain: '<p>This exposes the <code>shop-web</code> pods through a cloud load balancer. Change <code>type</code> to <code>NodePort</code> or remove it (ClusterIP) to change who can reach it.</p>',
    file: 'shop-web-service.yaml',
    yaml:
`apiVersion: v1
kind: Service
metadata:
  name: shop-web
spec:
  type: LoadBalancer      # ClusterIP (default) | NodePort | LoadBalancer
  selector:
    app: shop-web
  ports:
    - port: 80            # Service port (what users and pods connect to)
      targetPort: 8080    # container port inside the pod
      # nodePort: 31080   # optional, only for NodePort/LoadBalancer`,
    notes: [
      '<code>type: LoadBalancer</code> asks the cloud for a public address. The address appears under <code>EXTERNAL-IP</code> after a short wait.',
      '<code>nodePort</code> is commented out: Kubernetes will choose a free port in 30000-32767 for you.',
      'An <code>ExternalName</code> Service would use <code>spec.externalName: db.example.com</code> instead of a selector.'
    ],
    commands: [
      { cmd: 'kubectl apply -f shop-web-service.yaml', output: 'service/shop-web created' },
      { cmd: 'kubectl get service shop-web', output: 'NAME       TYPE           CLUSTER-IP     EXTERNAL-IP     PORT(S)        AGE\nshop-web   LoadBalancer   10.96.14.200   203.0.113.25    80:31080/TCP   45s', note: 'PORT(S) reads service-port:node-port. The EXTERNAL-IP is the public address.' }
    ]
  },
  tryIt: [
    { task: 'Create a deployment:', cmd: 'kubectl create deployment shop-web --image=nginx --replicas=2' },
    { task: 'Expose it as a NodePort Service:', cmd: 'kubectl expose deployment shop-web --port=80 --type=NodePort --name=shop-nodeport' },
    { task: 'Create a second deployment and expose it as a LoadBalancer:', cmd: 'kubectl create deployment shop-api --image=nginx' },
    { task: 'Expose the second one:', cmd: 'kubectl expose deployment shop-api --port=80 --type=LoadBalancer' },
    { task: 'Compare the TYPE, CLUSTER-IP, EXTERNAL-IP and PORT(S) columns of both Services:', cmd: 'kubectl get services' }
  ],
  tryNote: 'In a real cloud cluster the LoadBalancer gets a public IP after a minute or two. On a local cluster (such as minikube or kind) EXTERNAL-IP may stay <code>&lt;pending&gt;</code>. Read the PORT(S) column as <code>port:nodePort/protocol</code>, for example <code>80:31080/TCP</code>.',
  mistakes: [
    'Using LoadBalancer for every app. Each one can create a separate cloud load balancer, which costs money. Ingress (next lessons) shares one.',
    'Confusing <code>port</code>, <code>targetPort</code> and <code>nodePort</code>. Only <code>targetPort</code> must match what the container really listens on.',
    'Exposing databases with NodePort or LoadBalancer. Keep internal things on ClusterIP so they are not reachable from outside.'
  ],
  quiz: [
    { q: 'Which type should an internal database Service normally use?', options: ['LoadBalancer', 'NodePort', 'ClusterIP', 'ExternalName'], answer: 2, why: 'ClusterIP is reachable only inside the cluster, which is exactly what an internal database needs.' },
    { q: 'What does targetPort mean?', options: ['The port opened on every node', 'The port the Service listens on', 'The port the container listens on', 'The port of the cloud load balancer'], answer: 2, why: 'targetPort is the container side. port is the Service side. nodePort is the node side.' },
    { q: 'A LoadBalancer Service stays at EXTERNAL-IP <pending> on your laptop cluster. Why?', options: ['The pods are broken', 'Nothing in the cluster provides external load balancers', 'The Service name is too long', 'You forgot the selector'], answer: 1, why: 'The external IP comes from a cloud (or an add-on). A plain local cluster has none, so the request waits.' }
  ],
  docs: [
    { label: 'Service types', url: 'https://kubernetes.io/docs/concepts/services-networking/service/' }
  ]
});

/* ---------- 203: DNS and service discovery ---------- */
window.LESSONS.push({
  id: 'dns-discovery',
  level: 2,
  order: 203,
  title: 'DNS and Service Discovery',
  minutes: 10,
  analogy: 'Your phone has a contacts list. You tap "Mum" instead of memorising a number, and if she changes numbers the contact is updated. <b>Cluster DNS is the contacts list for your services.</b> Your app asks for the name <code>db</code> and gets the current address.',
  concept:
    '<p>Apps should not hard-code IP addresses. Kubernetes runs a DNS server inside the cluster (<b>CoreDNS</b> in most clusters). Every Service automatically gets a DNS name. This is <b>service discovery</b>: apps find each other by name.</p>' +
    '<p>The full name of a Service looks like this:</p>' +
    '<p><code>&lt;service&gt;.&lt;namespace&gt;.svc.cluster.local</code></p>' +
    '<p>For example, a Service <code>db</code> in the namespace <code>shop</code> is <code>db.shop.svc.cluster.local</code>. You rarely type all of it:</p>' +
    '<ul><li><b>Same namespace:</b> the short name <code>db</code> works.</li>' +
    '<li><b>Different namespace:</b> use <code>db.shop</code> (service plus namespace), or the full name.</li></ul>' +
    '<p>This works because every pod\'s DNS settings include <b>search domains</b> for its own namespace, so <code>db</code> is expanded to <code>db.shop.svc.cluster.local</code> automatically.</p>' +
    '<p><b>How an app finds its database:</b> the shop API is configured with <code>DB_HOST=db</code>. At runtime it asks CoreDNS for <code>db</code>, gets the Service\'s ClusterIP, and connects. If the database pods are replaced, the name and IP stay the same.</p>' +
    '<div class="callout warn"><b>Namespaces separate names</b><p>A Service called <code>db</code> in <code>staging</code> and another in <code>prod</code> do not clash. A short name always resolves inside the caller\'s own namespace.</p></div>',
  diagram: [
    D.flow([
      { label: 'API pod', sub: 'wants "db"', kind: 'pod', arrow: 'asks name' },
      { label: 'CoreDNS', sub: 'cluster DNS', kind: 'control', arrow: 'answers IP' },
      { label: 'Service db', sub: '10.96.0.50', kind: 'svc', arrow: 'forwards' },
      { label: 'DB pod', sub: 'one ready pod', kind: 'pod' }
    ], { caption: 'The pod looks up "db" (expanded to db.shop.svc.cluster.local), gets the Service IP, then connects.' })
  ],
  example: {
    title: 'Resolving a name from inside a pod',
    explain: '<p>These commands run on a real cluster. They start a throwaway pod and look up Services by name. The sandbox cannot run them, but reading the output is a good way to see how names expand.</p>',
    file: 'dns-check.sh',
    yaml:
`# Not a manifest: commands to run against a real cluster.
# 1. Same namespace, short name:
#      nslookup db
# 2. Another namespace, service.namespace:
#      nslookup db.staging
# 3. Full name (works everywhere in the cluster):
#      nslookup db.staging.svc.cluster.local`,
    notes: [
      'The short name only works inside the same namespace as the caller.',
      '<code>svc</code> says it is a Service. <code>cluster.local</code> is the default cluster domain (it can be changed by the cluster admin).',
      'Pods also get DNS records, but apps almost always use Service names.'
    ],
    commands: [
      { cmd: 'kubectl run dns-test --image=busybox:1.36 --rm -it --restart=Never -- nslookup db.shop', output: 'Server:    10.96.0.10\nAddress:   10.96.0.10:53\n\nName:      db.shop.svc.cluster.local\nAddress:   10.96.0.50\n\npod "dns-test" deleted', note: '10.96.0.10 is the CoreDNS Service. 10.96.0.50 is the db Service.' },
      { cmd: 'kubectl get pods -n kube-system -l k8s-app=kube-dns', output: 'NAME                       READY   STATUS    RESTARTS   AGE\ncoredns-5d78c9869d-8xk4q   1/1     Running   0          3d\ncoredns-5d78c9869d-tz2lm   1/1     Running   0          3d', note: 'CoreDNS itself runs as pods in the kube-system namespace.' }
    ]
  },
  tryIt: [
    { task: 'Create two namespaces, one for each environment:', cmd: 'kubectl create namespace staging' },
    { task: 'And the second:', cmd: 'kubectl create namespace prod' },
    { task: 'Deploy a db into staging and expose it:', cmd: 'kubectl create deployment db --image=nginx -n staging' },
    { task: 'Expose it as a Service named db:', cmd: 'kubectl expose deployment db --port=80 -n staging' },
    { task: 'Deploy a db into prod:', cmd: 'kubectl create deployment db --image=nginx -n prod' },
    { task: 'Expose it too:', cmd: 'kubectl expose deployment db --port=80 -n prod' },
    { task: 'List Services in every namespace. Two Services named db, no clash:', cmd: 'kubectl get services -A' }
  ],
  tryNote: 'The sandbox has no DNS tool, so it cannot run <code>nslookup</code>. On a real cluster you would run the commands from the example from a temporary pod: <code>db</code> resolves in its own namespace, <code>db.staging</code> reaches across namespaces. Seeing two Services both named <code>db</code> in different namespaces is the point: DNS names include the namespace.',
  mistakes: [
    'Using the short name across namespaces. From <code>prod</code>, <code>db</code> means the <code>db</code> in <code>prod</code>. Use <code>db.staging</code> to reach the other one.',
    'Hard-coding Service ClusterIPs in config. Use the name so a re-created Service still works.',
    'Assuming DNS is broken when a name fails. Often the Service has no endpoints or lives in a different namespace. Check <code>kubectl get svc -A</code> first.'
  ],
  quiz: [
    { q: 'What is the full DNS name of Service "db" in namespace "shop"?', options: ['db.shop', 'shop.db.svc.cluster.local', 'db.shop.svc.cluster.local', 'db.cluster.local.shop'], answer: 2, why: 'The pattern is service.namespace.svc.cluster.local (cluster.local is the default domain).' },
    { q: 'A pod in namespace "web" needs the Service "db" in namespace "data". What should it use?', options: ['db', 'db.data', 'data', 'web.db'], answer: 1, why: 'The short name resolves only in the caller\'s own namespace. Add the namespace: db.data.' },
    { q: 'Which component answers DNS questions inside the cluster?', options: ['kubectl', 'The scheduler', 'CoreDNS', 'The Docker daemon'], answer: 2, why: 'CoreDNS is the cluster DNS server, running as pods in kube-system.' }
  ],
  docs: [
    { label: 'DNS for Services and Pods', url: 'https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/' },
    { label: 'Namespaces', url: 'https://kubernetes.io/docs/concepts/overview/working-with-objects/namespaces/' }
  ]
});

/* ---------- 204: Ingress ---------- */
window.LESSONS.push({
  id: 'ingress',
  level: 2,
  order: 204,
  title: 'Ingress',
  minutes: 12,
  analogy: 'A big office building has <b>one front desk</b>. Visitors say who they are visiting ("Sales, 3rd floor") and the receptionist sends them to the right place. Without it, every team would need its own street entrance. <b>Ingress is the front desk</b>: one public entrance that routes visitors to the right Service by <b>host name and path</b>.',
  concept:
    '<p>Imagine your shop has a website, an API and an admin page. With LoadBalancer Services you would pay for three public load balancers. <b>Ingress</b> lets you use <b>one</b> entry point and route HTTP/HTTPS requests to different Services by rules:</p>' +
    '<ul><li><b>By host:</b> <code>shop.example.com</code> goes to the web Service, <code>admin.example.com</code> to the admin Service.</li>' +
    '<li><b>By path:</b> <code>/</code> goes to web, <code>/api</code> goes to the api Service.</li></ul>' +
    '<p>An Ingress is only a <b>set of rules</b> (an object). It does nothing by itself. You also need an <b>Ingress controller</b>, a program running in the cluster that reads the rules and does the real routing (for example ingress-nginx, Traefik or a cloud provider\'s controller). Kubernetes does not ship one by default. The controller is usually exposed with a single LoadBalancer Service.</p>' +
    '<ul><li><code>ingressClassName</code> says which controller should handle this Ingress.</li>' +
    '<li><code>pathType</code> says how paths match: <code>Prefix</code> (matches <code>/api</code> and <code>/api/orders</code>), <code>Exact</code> (only that exact path), or <code>ImplementationSpecific</code> (the controller decides how to match).</li>' +
    '<li><b>TLS (HTTPS):</b> an Ingress can reference a Secret that holds the certificate and key, so the controller serves HTTPS for your host.</li></ul>' +
    '<div class="callout warn"><b>Ingress only handles HTTP and HTTPS</b><p>For other protocols (like a database port) use a Service type instead. Ingress also needs a working controller: without one, your rules are saved but nothing happens.</p></div>' +
    '<div class="callout tip"><b>Honest note about this sandbox</b><p>The sandbox cannot create Ingress objects or run a controller. You will build the backend Services an Ingress would route to, and read the real commands below.</p></div>',
  diagram: [
    D.flow([
      { label: 'Internet', sub: 'shop.example.com', kind: 'user', arrow: 'HTTPS' },
      { label: 'Load balancer', sub: 'one public IP', kind: 'control', arrow: 'forward' },
      { label: 'Ingress ctrl', sub: 'reads the rules', kind: 'control', arrow: 'by host/path' },
      { label: 'Services', sub: 'web and api', kind: 'svc', arrow: 'select' },
      { label: 'Pods', sub: 'web, api', kind: 'pod' }
    ], { caption: 'One public entry point. The controller routes /api to the api Service and / to the web Service.' })
  ],
  example: {
    title: 'Route one host to two Services',
    explain: '<p>This Ingress sends <code>shop.example.com/api</code> to the <code>api</code> Service and everything else to <code>web</code>. It assumes an NGINX Ingress controller is installed.</p>',
    file: 'shop-ingress.yaml',
    yaml:
`apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: shop
spec:
  ingressClassName: nginx        # which Ingress controller handles this
  rules:
    - host: shop.example.com     # match this host name
      http:
        paths:
          - path: /api           # requests starting with /api
            pathType: Prefix
            backend:
              service:
                name: api        # send them to the api Service
                port:
                  number: 80
          - path: /              # everything else
            pathType: Prefix
            backend:
              service:
                name: web        # send it to the web Service
                port:
                  number: 80`,
    notes: [
      '<code>ingressClassName: nginx</code> must match an IngressClass that exists in your cluster.',
      '<code>pathType: Prefix</code> matches by path segments. The longer, more specific <code>/api</code> wins over <code>/</code>.',
      '<code>backend.service</code> points at a normal Service by name and port. The Services must be in the same namespace as the Ingress.'
    ],
    commands: [
      { cmd: 'kubectl apply -f shop-ingress.yaml', output: 'ingress.networking.k8s.io/shop created' },
      { cmd: 'kubectl get ingress', output: 'NAME   CLASS   HOSTS              ADDRESS        PORTS   AGE\nshop   nginx   shop.example.com   203.0.113.40   80      1m', note: 'ADDRESS is the controller\'s public IP. Point your DNS record for the host at it.' },
      { cmd: 'kubectl describe ingress shop', output: 'Name:             shop\nNamespace:        default\nAddress:          203.0.113.40\nIngress Class:    nginx\nRules:\n  Host              Path  Backends\n  ----              ----  --------\n  shop.example.com\n                    /api   api:80 (10.244.1.7:8080,10.244.2.4:8080)\n                    /      web:80 (10.244.1.5:80)', note: 'The backends list the live pod endpoints behind each Service.' }
    ]
  },
  tryIt: [
    { task: 'Create the web backend:', cmd: 'kubectl create deployment web --image=nginx --replicas=2' },
    { task: 'Create the api backend:', cmd: 'kubectl create deployment api --image=nginx --replicas=2' },
    { task: 'Expose web as a Service (an Ingress would point at this):', cmd: 'kubectl expose deployment web --port=80' },
    { task: 'Expose api the same way:', cmd: 'kubectl expose deployment api --port=80' },
    { task: 'See both Services. These are the two backends the Ingress above would route to:', cmd: 'kubectl get services' }
  ],
  tryNote: 'The sandbox cannot run <code>apply -f</code>, create Ingress objects, or run an Ingress controller, so you cannot see routing here. What you built, two ClusterIP Services named <code>web</code> and <code>api</code>, is exactly what the example Ingress needs behind it. On a real cluster you would first install an Ingress controller, then run <code>kubectl apply -f shop-ingress.yaml</code>. Note that backends are ClusterIP Services: the Ingress controller is the only thing exposed publicly.',
  mistakes: [
    'Creating an Ingress but never installing an Ingress controller. The object exists, but no traffic is routed.',
    'Pointing the backend at a Service name or port that does not exist, or in a different namespace. Check <code>kubectl describe ingress</code> for backend errors.',
    'Using Ingress for non-HTTP traffic. Ingress is for HTTP and HTTPS only.'
  ],
  quiz: [
    { q: 'Why use one Ingress instead of a LoadBalancer Service per app?', options: ['One public entry point can route to many Services by host and path', 'Ingress is faster at running containers', 'LoadBalancer Services are not allowed', 'Ingress stores application data'], answer: 0, why: 'A single shared entry point is cheaper and simpler than one cloud load balancer per app.' },
    { q: 'You applied an Ingress but nothing is routed. What is the most likely missing piece?', options: ['A bigger node', 'An Ingress controller', 'A second namespace', 'A NodePort'], answer: 1, why: 'An Ingress is just rules. A controller running in the cluster must read them and do the routing.' },
    { q: 'What does pathType: Prefix with path /api match?', options: ['Only exactly /api', 'Only /orders', 'Every path in the site', '/api and /api/orders'], answer: 3, why: 'Prefix matches the path and anything beneath it, split on "/" boundaries.' }
  ],
  docs: [
    { label: 'Ingress', url: 'https://kubernetes.io/docs/concepts/services-networking/ingress/' },
    { label: 'Service', url: 'https://kubernetes.io/docs/concepts/services-networking/service/' }
  ]
});

/* ---------- 205: Network policies ---------- */
window.LESSONS.push({
  id: 'network-policies',
  level: 2,
  order: 205,
  title: 'Network Policies',
  minutes: 12,
  analogy: 'By default a new office has <b>no locked doors</b>: anyone inside can walk into any room. A <b>NetworkPolicy is a set of door rules</b>: "only the front-desk staff may enter the vault room." You first lock everything (default deny), then open specific doors.',
  concept:
    '<p>In Kubernetes, <b>every pod can talk to every other pod</b> by default, in any namespace. That is convenient but risky: if the web frontend is hacked, it can reach your database directly.</p>' +
    '<p>A <b>NetworkPolicy</b> restricts which pods may talk to which. It selects pods with labels and lists what traffic is allowed:</p>' +
    '<ul><li><b>Ingress rules</b>: who may connect <b>to</b> the selected pods.</li>' +
    '<li><b>Egress rules</b>: where the selected pods may connect <b>out</b> to.</li>' +
    '<li>Rules match other pods by <code>podSelector</code>, namespaces by <code>namespaceSelector</code>, or IP ranges by <code>ipBlock</code>.</li></ul>' +
    '<p>Key behaviours:</p>' +
    '<ul><li>Pods with <b>no policy</b> selecting them accept everything.</li>' +
    '<li>Once a policy selects a pod for a direction (ingress or egress), <b>only what the policies allow</b> is permitted in that direction. Policies only add allows, they never subtract.</li>' +
    '<li>The common pattern is <b>default deny</b>: a policy that selects all pods and allows nothing, then small policies that open exactly what is needed.</li></ul>' +
    '<div class="callout warn"><b>You need a CNI plugin that enforces policies</b><p>NetworkPolicy is just an object. The network plugin (CNI) must enforce it. Calico and Cilium do. Some simple setups do not, and then the policy is silently ignored. Check your cluster before relying on it.</p></div>',
  diagram: [
    D.nest({
      title: 'Policy: only the frontend may reach the backend',
      groups: [
        { title: 'frontend pods', kind: 'node', items: [{ label: 'frontend', sub: 'role=frontend', kind: 'pod' }] },
        { title: 'backend pods', kind: 'svc', items: [{ label: 'backend', sub: 'role=backend', kind: 'pod' }, { label: 'allowed', sub: 'from frontend: 8080', kind: 'store' }] },
        { title: 'other pods', kind: 'control', items: [{ label: 'intruder', sub: 'role=other', kind: 'user' }, { label: 'blocked', sub: 'dropped by policy', kind: 'user' }] }
      ],
      caption: 'frontend to backend is allowed. Any other pod trying to reach backend is blocked.'
    })
  ],
  example: {
    title: 'Default deny, then allow the frontend',
    explain: '<p>Two policies. The first denies all incoming traffic to every pod in the namespace. The second opens one door: pods labelled <code>role: frontend</code> may reach pods labelled <code>role: backend</code> on port 8080.</p>',
    file: 'policies.yaml',
    yaml:
`apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny-ingress
spec:
  podSelector: {}               # empty = every pod in this namespace
  policyTypes:
    - Ingress                   # no ingress rules listed = deny all incoming
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: allow-frontend-to-backend
spec:
  podSelector:
    matchLabels:
      role: backend             # the pods being protected
  policyTypes:
    - Ingress
  ingress:
    - from:
        - podSelector:
            matchLabels:
              role: frontend    # who is allowed in
      ports:
        - protocol: TCP
          port: 8080            # and only on this port`,
    notes: [
      '<code>podSelector: {}</code> with no <code>ingress</code> rules is the classic default-deny.',
      'The second policy adds an allow. Allows from all policies are combined (added together).',
      'Without a CNI that enforces NetworkPolicy, these objects are accepted but do nothing.'
    ],
    commands: [
      { cmd: 'kubectl apply -f policies.yaml', output: 'networkpolicy.networking.k8s.io/default-deny-ingress created\nnetworkpolicy.networking.k8s.io/allow-frontend-to-backend created' },
      { cmd: 'kubectl get networkpolicy', output: 'NAME                        POD-SELECTOR   AGE\ndefault-deny-ingress        <none>         8s\nallow-frontend-to-backend   role=backend   8s', note: 'Policies are namespaced, like most objects.' }
    ]
  },
  tryIt: [
    { task: 'Create the backend pods the policy would protect:', cmd: 'kubectl create deployment backend --image=nginx --replicas=2' },
    { task: 'Create the frontend pods that are allowed in:', cmd: 'kubectl create deployment frontend --image=nginx --replicas=2' },
    { task: 'Give the backend a Service on port 8080. nginx listens on port 80, so send it there with --target-port:', cmd: 'kubectl expose deployment backend --port=8080 --target-port=80' },
    { task: 'Give the frontend a Service:', cmd: 'kubectl expose deployment frontend --port=80' },
    { task: 'List everything. By default all of these can talk to each other:', cmd: 'kubectl get pods -o wide' }
  ],
  tryNote: 'The sandbox cannot create NetworkPolicy objects or enforce traffic rules, so you only build the workloads the policy would protect. In the sandbox every pod can reach every other pod, which is the real default too. On a real cluster with an enforcing CNI you would run <code>kubectl apply -f policies.yaml</code>, then test from a frontend pod and from an unrelated pod to see one succeed and one time out.',
  mistakes: [
    'Writing policies on a cluster whose network plugin does not enforce them. They appear to work but block nothing.',
    'Adding a default-deny <b>egress</b> policy without allowing DNS. Pods then cannot resolve Service names. Allow port 53 (UDP and TCP) to the cluster DNS pods (kube-dns in <code>kube-system</code>). The ingress-only default-deny in this lesson does not have this problem.',
    'Expecting a policy to block traffic by itself. Policies only apply to the pods their <code>podSelector</code> selects. Check labels.'
  ],
  quiz: [
    { q: 'With no NetworkPolicy at all, which pods can reach a pod?', options: ['Only pods in the same namespace', 'Only pods on the same node', 'Any pod in the cluster', 'None'], answer: 2, why: 'The default is allow-all pod traffic. Restrictions only appear when you add policies.' },
    { q: 'What does a policy with podSelector: {} and no ingress rules do?', options: ['Allows all incoming traffic', 'Denies all incoming traffic to every pod in the namespace', 'Deletes all pods', 'Allows only DNS'], answer: 1, why: 'An empty selector picks all pods. Listing Ingress with no rules means nothing is allowed in: default deny.' },
    { q: 'You applied a NetworkPolicy but traffic is still not blocked. What could be wrong?', options: ['The pods are too small', 'The Service is ClusterIP', 'YAML needs the word "deny"', 'The CNI plugin does not enforce NetworkPolicy'], answer: 3, why: 'Enforcement is done by the network plugin. If it does not support policies, they are silently ignored.' }
  ],
  docs: [
    { label: 'Network Policies', url: 'https://kubernetes.io/docs/concepts/services-networking/network-policies/' },
    { label: 'Labels and selectors', url: 'https://kubernetes.io/docs/concepts/overview/working-with-objects/labels/' }
  ]
});
