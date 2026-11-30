/* Level 5: Security & Access */

/* ---------- 501 ---------- */
window.LESSONS.push({
  id: 'rbac-intro',
  level: 5,
  order: 501,
  title: 'Who Can Do What? (RBAC Intro)',
  minutes: 10,
  analogy: 'Think of an office building. At the front desk a guard checks your <b>ID badge</b> (who are you?). Then your badge opens only <b>some doors</b> (what may you enter?). Finally, if you carry a big box, the guard checks it against the <b>building rules</b> before letting it in. Kubernetes does the same three checks for every request: <b>authentication</b>, <b>authorization</b> and <b>admission</b>.',
  concept:
    '<p>Every action in Kubernetes, from <code>kubectl get pods</code> to a CI robot deploying a new version, is an <b>HTTP request to the API server</b>. Before anything is stored, the request passes through a short pipeline:</p>' +
    '<ul><li><b>Authentication (authn)</b>: <i>who are you?</i> A person (certificate, login token) or a program (a ServiceAccount token). Failing here gives <code>401 Unauthorized</code>.</li>' +
    '<li><b>Authorization (authz)</b>: <i>are you allowed to do this?</i> The most common authorizer is <b>RBAC</b> (Role-Based Access Control). Failing here gives <code>403 Forbidden</code>.</li>' +
    '<li><b>Admission</b>: <i>does this request follow the cluster rules?</i> Admission controllers can reject or even modify a request, for example "no privileged containers" or "add default limits".</li></ul>' +
    '<p>Only after all three does the API server save the object in <b>etcd</b>, the cluster database.</p>' +
    '<p>RBAC rules are built from three simple ideas:</p>' +
    '<ul><li><b>Subject</b>: who asks (a user, a group, or a ServiceAccount).</li>' +
    '<li><b>Verb</b>: what they want to do (<code>get</code>, <code>list</code>, <code>create</code>, <code>delete</code>...).</li>' +
    '<li><b>Resource</b>: what they act on (<code>pods</code>, <code>deployments</code>, <code>secrets</code>...).</li></ul>' +
    '<div class="callout tip"><b>Deny by default</b><p>RBAC has only <i>allow</i> rules. If nothing allows an action, it is refused. You never write "deny"; you simply do not grant. Grant the <b>least privilege</b> needed: the smallest set of verbs on the smallest set of resources, for the shortest time.</p></div>',
  diagram: [
    D.flow([
      { label: 'Request', sub: 'kubectl or a pod', kind: 'user', arrow: 'who are you?' },
      { label: 'Authn', sub: 'prove identity', kind: 'control', arrow: 'allowed?' },
      { label: 'Authz (RBAC)', sub: 'roles say yes/no', kind: 'control', arrow: 'valid?' },
      { label: 'Admission', sub: 'cluster rules', kind: 'control', arrow: 'save' },
      { label: 'etcd', sub: 'object stored', kind: 'store' }
    ], { caption: 'The API request path. A request must pass every gate; failing any one stops it.' })
  ],
  example: {
    title: 'Asking the cluster "may I?"',
    explain: '<p>You can test permissions without trying the action. <code>kubectl auth can-i</code> asks the authorizer a yes/no question. Adding <code>--as</code> asks it on behalf of someone else (you need the right to impersonate).</p>',
    file: 'terminal',
    yaml:
`# No YAML needed to ask a permission question.
# The request path for "kubectl delete pod web-1":
#   1. authn: the client certificate says you are "admin"
#   2. authz: is there a Role that allows verb=delete on pods?
#   3. admission: any rule that blocks it? (usually not for delete)
#   4. etcd: the Pod object is removed`,
    notes: [
      '<code>auth can-i VERB RESOURCE</code> answers just <code>yes</code> or <code>no</code>.',
      '<code>--as=system:serviceaccount:NAMESPACE:NAME</code> is how a ServiceAccount is written as a user name.',
      'A <code>403 Forbidden</code> message tells you authn worked but authz said no. A <code>401</code> means the cluster does not know who you are.'
    ],
    commands: [
      { cmd: 'kubectl auth can-i delete pods', output: 'yes', note: 'You are cluster admin on your own cluster, so this is yes.' },
      { cmd: 'kubectl auth can-i delete pods --as=system:serviceaccount:default:web', output: 'no', note: 'A brand-new ServiceAccount has no permissions: deny by default.' },
      { cmd: 'kubectl get pods --as=system:serviceaccount:default:web', output: 'Error from server (Forbidden): pods is forbidden: User "system:serviceaccount:default:web" cannot list resource "pods" in API group "" in the namespace "default"', note: 'This is what a refused request looks like.' }
    ]
  },
  tryIt: [
    { task: 'You are the cluster admin here. Ask if you may delete pods (no --as, so it answers for you):', cmd: 'kubectl auth can-i delete pods' },
    { task: 'Look at who exists. ServiceAccounts are identities for programs:', cmd: 'kubectl get sa' },
    { task: 'Check for any Roles (permission bundles). A fresh cluster has none in this namespace:', cmd: 'kubectl get roles' },
    { task: 'Create a new identity with no permissions:', cmd: 'kubectl create serviceaccount reader' },
    { task: 'Ask on its behalf. Deny by default, so the answer is no:', cmd: 'kubectl auth can-i get pods --as=system:serviceaccount:default:reader' }
  ],
  tryNote: 'In the sandbox, <code>auth can-i</code> without <code>--as</code> always says yes (you are admin). With <code>--as</code> it checks only the roles and bindings you created in the sandbox. A real cluster also has many built-in system roles, and the answer comes from the real RBAC authorizer.',
  mistakes: [
    'Mixing up authentication and authorization. Authn proves <i>who</i> you are; authz decides <i>what</i> you may do. Being logged in does not mean being allowed.',
    'Testing with your own admin account and assuming the app will work. Always check with <code>--as</code> using the identity the app really uses.',
    'Giving broad rights "to make it work". Start with nothing, add only the verbs and resources that are needed.'
  ],
  quiz: [
    { q: 'A request reaches the API server. In which order are the checks done?', options: ['Admission, authorization, authentication', 'Authentication, authorization, admission', 'Authorization, authentication, admission', 'Authentication, admission, authorization'], answer: 1, why: 'First prove who you are (authn), then see if you are allowed (authz), then check cluster rules (admission). Then the object is stored in etcd.' },
    { q: 'A new ServiceAccount has no Role bound to it. What happens when it tries to list pods?', options: ['It is allowed, because pods are harmless', 'It is allowed in its own namespace only', 'It is refused, because RBAC denies by default', 'It is asked to log in again'], answer: 2, why: 'RBAC only has allow rules. With nothing allowing the action, the request is refused with 403 Forbidden.' },
    { q: 'What does "least privilege" mean?', options: ['Give every app cluster-admin so nothing breaks', 'Give only the verbs and resources an identity truly needs', 'Give permissions to users but never to programs', 'Remove all roles from the cluster'], answer: 1, why: 'Smaller permissions mean a smaller blast radius if a password, token or pod is ever compromised.' }
  ],
  docs: [
    { label: 'Controlling Access to the Kubernetes API', url: 'https://kubernetes.io/docs/concepts/security/controlling-access/' },
    { label: 'Using RBAC Authorization', url: 'https://kubernetes.io/docs/reference/access-authn-authz/rbac/' }
  ]
});

/* ---------- 502 ---------- */
window.LESSONS.push({
  id: 'roles-rolebindings',
  level: 5,
  order: 502,
  title: 'Roles and RoleBindings',
  minutes: 12,
  analogy: 'A <b>Role</b> is a <b>keycard template</b>: "may open the supply room and the printer room". A <b>RoleBinding</b> is the act of <b>handing that card to a specific person</b>. The template alone opens nothing; the person alone has no access. You need both.',
  concept:
    '<p>RBAC has four object types, in two pairs:</p>' +
    '<ul><li><b>Role</b>: a list of permissions inside <b>one namespace</b>.</li>' +
    '<li><b>ClusterRole</b>: the same, but cluster-wide. It can cover cluster-level things like nodes, or be reused in many namespaces.</li>' +
    '<li><b>RoleBinding</b>: gives a Role (or ClusterRole) to subjects <b>in one namespace</b>.</li>' +
    '<li><b>ClusterRoleBinding</b>: gives a ClusterRole to subjects <b>across the whole cluster</b>.</li></ul>' +
    '<p>Each permission rule in a Role has three parts:</p>' +
    '<ul><li><code>apiGroups</code>: which API family. <code>""</code> (empty) is the core group (pods, services, secrets). <code>"apps"</code> holds deployments.</li>' +
    '<li><code>resources</code>: which object types, such as <code>pods</code> or <code>deployments</code>.</li>' +
    '<li><code>verbs</code>: allowed actions. Read-only is <code>get</code>, <code>list</code>, <code>watch</code>. Writes are <code>create</code>, <code>update</code>, <code>patch</code>, <code>delete</code>.</li></ul>' +
    '<div class="callout warn"><b>Common pitfalls</b><ul><li><b>Wildcards</b>: <code>verbs: ["*"]</code> or <code>resources: ["*"]</code> grants far more than you think, including future resource types.</li><li><b>Binding <code>cluster-admin</code></b> to an app or a whole group gives total control of the cluster. Avoid it.</li><li>A <b>Secrets</b> read permission lets someone see every password in the namespace. Treat <code>get</code>, <code>list</code> and <code>watch</code> on secrets as sensitive, because all three return the contents.</li><li>A ClusterRole bound with a <i>RoleBinding</i> only applies in that one namespace. A ClusterRoleBinding applies everywhere.</li></ul></div>',
  diagram: [
    D.flow([
      { label: 'Subject', sub: 'user / ServiceAccount', kind: 'user', arrow: 'named in' },
      { label: 'RoleBinding', sub: 'links who to what', kind: 'control', arrow: 'points to' },
      { label: 'Role', sub: 'verbs + resources', kind: 'control', arrow: 'grants' },
      { label: 'Permissions', sub: 'get/list pods', kind: 'pod' }
    ], { caption: 'A binding connects a subject to a role. The role lists the permissions.' })
  ],
  example: {
    title: 'A read-only pod viewer for the shop',
    explain: '<p>A monitoring tool running in the cluster needs to see pods in the <code>shop</code> namespace but must not change anything. The Role lists read-only verbs on pods. The RoleBinding gives it to the tool\'s ServiceAccount, named <code>pod-viewer</code>. (For human support staff you would bind a <code>Group</code> or <code>User</code> from your login system instead, so actions are tied to real people in audit logs.)</p>',
    file: 'pod-viewer.yaml',
    yaml:
`apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: pod-reader
  namespace: shop
rules:
  - apiGroups: [""]            # "" = the core API group
    resources: ["pods"]        # only pods
    verbs: ["get", "list", "watch"]   # read-only
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: read-pods
  namespace: shop
subjects:
  - kind: ServiceAccount
    name: pod-viewer           # who receives the permissions
    namespace: shop
roleRef:
  kind: Role                   # what they receive
  name: pod-reader
  apiGroup: rbac.authorization.k8s.io`,
    notes: [
      '<code>rules</code> is a list. Each rule combines <code>apiGroups</code>, <code>resources</code> and <code>verbs</code>.',
      '<code>subjects</code> says who gets access. Kinds are <code>User</code>, <code>Group</code> and <code>ServiceAccount</code>.',
      '<code>roleRef</code> points to the Role. It cannot be changed after creation; to switch roles, delete and recreate the binding.'
    ],
    commands: [
      { cmd: 'kubectl apply -f pod-viewer.yaml', output: 'role.rbac.authorization.k8s.io/pod-reader created\nrolebinding.rbac.authorization.k8s.io/read-pods created' },
      { cmd: 'kubectl auth can-i list pods -n shop --as=system:serviceaccount:shop:pod-viewer', output: 'yes' },
      { cmd: 'kubectl auth can-i delete pods -n shop --as=system:serviceaccount:shop:pod-viewer', output: 'no', note: 'Read-only really means read-only.' }
    ]
  },
  tryIt: [
    { task: 'Create the identity that will receive permissions (a monitoring tool\'s ServiceAccount):', cmd: 'kubectl create serviceaccount pod-viewer' },
    { task: 'Create a Role allowing only get and list on pods:', cmd: 'kubectl create role pod-reader --verb=get,list --resource=pods' },
    { task: 'Bind the Role to the ServiceAccount (format NAMESPACE:NAME):', cmd: 'kubectl create rolebinding read-pods --role=pod-reader --serviceaccount=default:pod-viewer' },
    { task: 'Can it list pods? Expect yes:', cmd: 'kubectl auth can-i list pods --as=system:serviceaccount:default:pod-viewer' },
    { task: 'Can it delete pods? Expect no:', cmd: 'kubectl auth can-i delete pods --as=system:serviceaccount:default:pod-viewer' },
    { task: 'List the bindings to see who is linked to what:', cmd: 'kubectl get rolebindings' }
  ],
  tryNote: 'The sandbox cannot read files, so it uses <code>kubectl create role</code> and <code>create rolebinding</code> instead of <code>kubectl apply -f pod-viewer.yaml</code>. It only models Roles and RoleBindings (no ClusterRoles or ClusterRoleBindings), and it only checks verb and resource, not apiGroups or resource names.',
  mistakes: [
    'Creating a Role but forgetting the RoleBinding. The Role by itself grants nothing to anyone.',
    'Using <code>"*"</code> for verbs or resources "just to get going" and never tightening it.',
    'Binding <code>cluster-admin</code> to an app because it is quick. A single compromised pod then controls the whole cluster.'
  ],
  quiz: [
    { q: 'What is the difference between a Role and a RoleBinding?', options: ['A Role lists permissions; a RoleBinding gives them to subjects', 'A Role is for users; a RoleBinding is for pods', 'They are the same, only the name differs', 'A RoleBinding lists permissions; a Role gives them to subjects'], answer: 0, why: 'The Role is the template of allowed actions. The RoleBinding attaches it to one or more subjects.' },
    { q: 'You bind a ClusterRole using a RoleBinding in namespace "shop". Where do the permissions apply?', options: ['Across the whole cluster', 'Only in the "shop" namespace', 'Only on nodes', 'Nowhere, it is an error'], answer: 1, why: 'A RoleBinding always limits the grant to its own namespace, even if it refers to a ClusterRole. This is a handy way to reuse one ClusterRole in many namespaces.' },
    { q: 'Which rule is the safest for a pod-monitoring tool?', options: ['verbs: ["*"] on resources: ["*"]', 'verbs: ["get","list","watch"] on resources: ["pods"]', 'Bind cluster-admin so it never fails', 'verbs: ["delete"] on pods'], answer: 1, why: 'Read-only verbs on the one resource it needs is least privilege. The wildcard and cluster-admin choices are far too broad.' }
  ],
  docs: [
    { label: 'Using RBAC Authorization', url: 'https://kubernetes.io/docs/reference/access-authn-authz/rbac/' },
    { label: 'Controlling Access to the Kubernetes API', url: 'https://kubernetes.io/docs/concepts/security/controlling-access/' }
  ]
});

/* ---------- 503 ---------- */
window.LESSONS.push({
  id: 'service-accounts',
  level: 5,
  order: 503,
  title: 'ServiceAccounts',
  minutes: 10,
  analogy: 'People have ID badges. <b>Programs running in pods need a badge too.</b> A <b>ServiceAccount</b> is the badge for a pod: when the app talks to the Kubernetes API, it shows this badge, and RBAC decides which doors it opens.',
  concept:
    '<p>A <b>ServiceAccount</b> is an identity for processes running in pods. Unlike a human user, it lives <i>inside</i> Kubernetes, in a namespace, and you create it like any other object.</p>' +
    '<ul><li>Every namespace has a <b>default</b> ServiceAccount. A pod that names no ServiceAccount uses it.</li>' +
    '<li>By default Kubernetes mounts a token for that account inside the pod, so the app can call the API. Modern clusters use <b>projected tokens</b>: short-lived, automatically refreshed and tied to the pod. (Older clusters used long-lived token Secrets.)</li>' +
    '<li>The identity name looks like <code>system:serviceaccount:NAMESPACE:NAME</code>. This is what you bind roles to.</li></ul>' +
    '<p>Good habits:</p>' +
    '<ul><li><b>One ServiceAccount per app</b>, so each app gets only its own permissions. Do not share the default one.</li>' +
    '<li>Most apps never talk to the Kubernetes API. For those, set <code>automountServiceAccountToken: false</code> so no token is placed in the pod. Nothing to steal.</li>' +
    '<li>Bind roles to the ServiceAccount with a RoleBinding, as in the previous lesson.</li></ul>' +
    '<div class="callout tip"><b>Remember</b><p>A ServiceAccount is only an identity. By itself it can do almost nothing. Its power comes entirely from the roles you bind to it.</p></div>',
  diagram: [
    D.nest({
      title: 'Namespace "shop"',
      groups: [
        { title: 'Identity', kind: 'control', items: [
          { label: 'api-sa', sub: 'ServiceAccount', kind: 'control' },
          { label: 'read-config', sub: 'RoleBinding', kind: 'control' }
        ] },
        { title: 'Workload', kind: 'pod', items: [
          { label: 'Pod: api', sub: 'serviceAccountName', kind: 'pod' },
          { label: 'token', sub: 'short-lived, mounted', kind: 'store' }
        ] }
      ],
      caption: 'The pod runs as api-sa and gets a short-lived token. The RoleBinding decides what that identity may do.'
    })
  ],
  example: {
    title: 'Giving the shop API its own identity',
    explain: '<p>The <code>api</code> app only needs to read ConfigMaps in its own namespace (for example, to find feature flags). We create a dedicated ServiceAccount, run the pod as it, and keep the token mounted because this app really calls the API.</p>',
    file: 'api-sa.yaml',
    yaml:
`apiVersion: v1
kind: ServiceAccount
metadata:
  name: api-sa
  namespace: shop
automountServiceAccountToken: true   # this app calls the API
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api
  namespace: shop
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
      serviceAccountName: api-sa     # run as this identity, not "default"
      containers:
        - name: api
          image: nginx:1.27
# For an app that never calls the API, use on the pod spec:
#   automountServiceAccountToken: false`,
    notes: [
      '<code>serviceAccountName</code> sets which identity the pod uses. Leave it out and the pod uses <code>default</code>.',
      '<code>automountServiceAccountToken: false</code> (on the ServiceAccount or the pod spec) means no API token is mounted. Use it for apps that do not need the API.',
      'The token is projected into the pod and rotated automatically. It stops working when the pod is deleted.'
    ],
    commands: [
      { cmd: 'kubectl create serviceaccount api-sa -n shop', output: 'serviceaccount/api-sa created' },
      { cmd: 'kubectl get sa -n shop', output: 'NAME     SECRETS   AGE\napi-sa   0         5s\ndefault  0         2m', note: 'Every namespace comes with a default account.' },
      { cmd: 'kubectl auth can-i get configmaps -n shop --as=system:serviceaccount:shop:api-sa', output: 'no', note: 'Until a RoleBinding is added, the answer is no.' }
    ]
  },
  tryIt: [
    { task: 'Make a separate namespace for the shop API:', cmd: 'kubectl create namespace shop' },
    { task: 'Create a dedicated ServiceAccount inside it:', cmd: 'kubectl create serviceaccount api-sa -n shop' },
    { task: 'Create a Role in that namespace allowing get and list on pods:', cmd: 'kubectl create role pod-reader --verb=get,list --resource=pods -n shop' },
    { task: 'Bind the Role to the ServiceAccount:', cmd: 'kubectl create rolebinding api-reads-pods --role=pod-reader --serviceaccount=shop:api-sa -n shop' },
    { task: 'Check it works in "shop" (yes), then repeat with -n default and see it is no:', cmd: 'kubectl auth can-i list pods -n shop --as=system:serviceaccount:shop:api-sa' },
    { task: 'Clean up. Deleting a namespace removes everything in it:', cmd: 'kubectl delete namespace shop' }
  ],
  tryNote: 'The sandbox cannot run a pod under a chosen ServiceAccount, mount tokens or read YAML, so it only shows the identity and permission side. On a real cluster use <code>kubectl apply -f api-sa.yaml</code> and set <code>serviceAccountName</code> in the pod spec. Also try the same <code>can-i</code> with <code>-n default</code>: the role only exists in "shop", so the answer there is no.',
  mistakes: [
    'Letting every pod use the <code>default</code> ServiceAccount, then adding permissions to it. All pods in the namespace silently inherit them.',
    'Leaving the API token mounted in pods that never use the API. If the pod is compromised, the attacker gets a ready-made credential.',
    'Binding a ServiceAccount from the wrong namespace in the subject. The namespace is part of the identity.'
  ],
  quiz: [
    { q: 'A pod spec has no serviceAccountName. Which identity does it use?', options: ['None, it is anonymous', 'The namespace\'s "default" ServiceAccount', 'cluster-admin', 'The node\'s account'], answer: 1, why: 'Pods without an explicit ServiceAccount run as the "default" account of their namespace.' },
    { q: 'Your web frontend never calls the Kubernetes API. What is the best setting?', options: ['automountServiceAccountToken: false', 'Bind cluster-admin just in case', 'Share one token across all apps', 'Delete the default ServiceAccount'], answer: 0, why: 'If the app does not need API access, do not mount a token. There is nothing to leak.' },
    { q: 'What gives a ServiceAccount its permissions?', options: ['Its name', 'The namespace it lives in', 'RoleBindings (or ClusterRoleBindings) that point to roles', 'The container image'], answer: 2, why: 'A ServiceAccount is only an identity. Permissions come from roles bound to it.' }
  ],
  docs: [
    { label: 'Service Accounts', url: 'https://kubernetes.io/docs/concepts/security/service-accounts/' },
    { label: 'Using RBAC Authorization', url: 'https://kubernetes.io/docs/reference/access-authn-authz/rbac/' }
  ]
});

/* ---------- 504 ---------- */
window.LESSONS.push({
  id: 'pod-security',
  level: 5,
  order: 504,
  title: 'Pod Security',
  minutes: 12,
  analogy: 'RBAC controls <b>who may enter the building</b>. Pod security controls <b>how safely each tenant behaves inside</b>: no leaving the front door open, no running as the landlord, no tampering with the walls. A container running as root with full powers is like a tenant with the master key.',
  concept:
    '<p>By default a container may run as <b>root</b>, write anywhere in its filesystem and use many Linux powers. If an attacker breaks into such a container, they have a head start. You tighten this with a <b>securityContext</b> in the pod spec.</p>' +
    '<ul><li><code>runAsNonRoot: true</code>: refuse to start if the container would run as user 0 (root).</li>' +
    '<li><code>readOnlyRootFilesystem: true</code>: the container cannot change its own files. Give it an <code>emptyDir</code> for any folder it must write to.</li>' +
    '<li><code>allowPrivilegeEscalation: false</code>: a process cannot gain more rights than it started with.</li>' +
    '<li><code>capabilities: drop: ["ALL"]</code>: remove all special Linux powers, add back only what is needed.</li>' +
    '<li><code>seccompProfile: RuntimeDefault</code>: block dangerous system calls with the runtime\'s default filter.</li></ul>' +
    '<p>Doing this per pod relies on every developer remembering. So Kubernetes has <b>Pod Security Standards</b>, three ready-made policy levels:</p>' +
    '<ul><li><b>privileged</b>: no restrictions. For trusted system components only.</li>' +
    '<li><b>baseline</b>: blocks the known dangerous settings (privileged containers, host networking...). A sensible minimum.</li>' +
    '<li><b>restricted</b>: follows current hardening best practice (non-root, no escalation, dropped capabilities, seccomp).</li></ul>' +
    'The built-in <b>Pod Security Admission</b> controller enforces a level for a whole namespace through <b>labels</b>. It is an admission step: a pod that breaks the rule is rejected before it is stored.' +
    '<div class="callout tip"><b>Three modes</b><p>The label <code>pod-security.kubernetes.io/enforce</code> rejects bad pods. <code>warn</code> only shows a warning to the user. <code>audit</code> only records it in the audit log. Start with <code>warn</code> on an existing namespace to see what would break.</p></div>',
  diagram: [
    D.flow([
      { label: 'You', sub: 'kubectl create', kind: 'user', arrow: 'pod spec' },
      { label: 'API Server', sub: 'authn + RBAC pass', kind: 'control', arrow: 'admission' },
      { label: 'Pod Security', sub: 'reads ns label', kind: 'control', arrow: 'compliant?' },
      { label: 'Pod stored', sub: 'or rejected', kind: 'pod' }
    ], { caption: 'Pod Security Admission checks each new pod against the level set on its namespace.' })
  ],
  example: {
    title: 'A hardened shop web pod in a restricted namespace',
    explain: '<p>First the namespace opts in to the <code>restricted</code> level with labels. Then the Deployment sets every securityContext field that the restricted level needs.</p>',
    file: 'secure-web.yaml',
    yaml:
`apiVersion: v1
kind: Namespace
metadata:
  name: secure-shop
  labels:
    pod-security.kubernetes.io/enforce: restricted   # reject non-compliant pods
    pod-security.kubernetes.io/warn: restricted      # also warn the user
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
  namespace: secure-shop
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
      securityContext:
        runAsNonRoot: true            # never run as root
        runAsUser: 10001              # a non-root user id
        seccompProfile:
          type: RuntimeDefault        # default syscall filter
      containers:
        - name: web
          image: nginxinc/nginx-unprivileged:1.27   # image built to run as non-root
          ports:
            - containerPort: 8080
          securityContext:
            allowPrivilegeEscalation: false
            readOnlyRootFilesystem: true
            capabilities:
              drop: ["ALL"]
          volumeMounts:
            - name: tmp
              mountPath: /tmp         # a writable spot, since root fs is read-only
      volumes:
        - name: tmp
          emptyDir: {}`,
    notes: [
      'The two <code>pod-security.kubernetes.io/...</code> labels set the level for every pod in that namespace.',
      'Pod-level <code>securityContext</code> sets defaults for all containers; container-level fields (like <code>capabilities</code>) apply to one container.',
      'With <code>readOnlyRootFilesystem</code> the app cannot write to disk, so mount an <code>emptyDir</code> where it needs to (here <code>/tmp</code>). Some images need more writable folders.'
    ],
    commands: [
      { cmd: 'kubectl label namespace secure-shop pod-security.kubernetes.io/enforce=restricted pod-security.kubernetes.io/warn=restricted', output: 'namespace/secure-shop labeled', note: 'The command-line alternative to the Namespace YAML above, for a namespace that does not have these labels yet. If you already applied the YAML, add --overwrite.' },
      { cmd: 'kubectl run root-test --image=nginx -n secure-shop', output: 'Error from server (Forbidden): pods "root-test" is forbidden: violates PodSecurity "restricted:latest": allowPrivilegeEscalation != false, unrestricted capabilities, runAsNonRoot != true, seccompProfile', note: 'A pod with default settings is rejected by the restricted level.' },
      { cmd: 'kubectl get ns secure-shop --show-labels', output: 'NAME          STATUS   AGE   LABELS\nsecure-shop   Active   1m    kubernetes.io/metadata.name=secure-shop,pod-security.kubernetes.io/enforce=restricted,pod-security.kubernetes.io/warn=restricted' }
    ]
  },
  tryIt: [
    { task: 'Create the namespace that you would label as restricted:', cmd: 'kubectl create namespace secure-shop' },
    { task: 'Create a web deployment in it:', cmd: 'kubectl create deployment web --image=nginx --replicas=2 -n secure-shop' },
    { task: 'Watch the pods start:', cmd: 'kubectl get pods -n secure-shop' },
    { task: 'Inspect the deployment. Look for the image and Replicas lines (a real cluster would also show the securityContext here):', cmd: 'kubectl describe deployment web -n secure-shop' },
    { task: 'Clean up:', cmd: 'kubectl delete namespace secure-shop' }
  ],
  tryNote: 'Honest limitation: the sandbox cannot enforce Pod Security Standards, cannot set labels, and cannot read YAML, so the pod created above is not checked at all. On a real cluster, run <code>kubectl label namespace secure-shop pod-security.kubernetes.io/enforce=restricted</code> (or apply the YAML in the example instead; if you already applied it, add <code>--overwrite</code>) and then try to create a plain nginx pod. It will be rejected until its securityContext is hardened.',
  mistakes: [
    'Setting <code>runAsNonRoot: true</code> but using an image that only works as root. The pod fails to start. Pick an image built for non-root, such as the "unprivileged" variants, and set a numeric <code>runAsUser</code>.',
    'Turning on <code>readOnlyRootFilesystem</code> without giving the app a writable <code>emptyDir</code> for temp or cache folders. The app then crashes on first write.',
    'Enforcing <code>restricted</code> on a busy namespace without testing. Existing pods keep running, but the next restart or rollout may be rejected. Try <code>warn</code> first.'
  ],
  quiz: [
    { q: 'Where is the Pod Security level for a namespace configured?', options: ['In each container image', 'In a ConfigMap in kube-system', 'Through labels on the namespace', 'In the Service object'], answer: 2, why: 'Pod Security Admission reads labels such as pod-security.kubernetes.io/enforce on the namespace.' },
    { q: 'Which Pod Security Standard follows current hardening best practice?', options: ['privileged', 'baseline', 'restricted', 'default'], answer: 2, why: 'Restricted is the strictest: non-root, no privilege escalation, dropped capabilities, seccomp profile.' },
    { q: 'What does allowPrivilegeEscalation: false do?', options: ['Stops a process from gaining more privileges than its parent', 'Blocks all network traffic', 'Prevents the pod from being scheduled', 'Forces the pod to run as root'], answer: 0, why: 'It prevents tricks such as setuid binaries from raising a process above its starting rights.' }
  ],
  docs: [
    { label: 'Pod Security Standards', url: 'https://kubernetes.io/docs/concepts/security/pod-security-standards/' },
    { label: 'Pod Security Admission', url: 'https://kubernetes.io/docs/concepts/security/pod-security-admission/' },
    { label: 'Configure a Security Context', url: 'https://kubernetes.io/docs/tasks/configure-pod-container/security-context/' }
  ]
});

/* ---------- 505 ---------- */
window.LESSONS.push({
  id: 'security-checklist',
  level: 5,
  order: 505,
  title: 'Security Checklist',
  minutes: 10,
  analogy: 'A safe house is not one strong lock. It has a fence, a locked door, locked cupboards and an alarm. If one fails, the next still protects you. This is <b>defence in depth</b>: security in layers, from the image up to the cluster.',
  concept:
    '<p>You do not need to be a security expert to avoid the common mistakes. Walk through these layers, from the inside out.</p>' +
    '<p><b>1. Image</b></p>' +
    '<ul><li>Pin versions: use <code>nginx:1.27</code> or better a digest (<code>@sha256:...</code>), never <code>latest</code>.</li>' +
    '<li>Use small, minimal base images and scan them for known vulnerabilities in your pipeline.</li></ul>' +
    '<p><b>2. Pod</b></p>' +
    '<ul><li>Harden the securityContext (non-root, read-only filesystem, no escalation, drop capabilities).</li>' +
    '<li>Set CPU and memory <b>requests and limits</b> so one pod cannot starve the others.</li>' +
    '<li>Do not mount the ServiceAccount token if the app does not need it.</li></ul>' +
    '<p><b>3. Namespace</b></p>' +
    '<ul><li>Least-privilege RBAC: small roles, one ServiceAccount per app, no wildcard grants.</li>' +
    '<li>Label namespaces with a Pod Security level.</li>' +
    '<li>Start with a <b>default-deny NetworkPolicy</b> and open only the traffic that is needed. Caveats: egress is only denied if <code>policyTypes</code> includes <code>Egress</code>, and policies only work if your CNI network plugin enforces NetworkPolicy.</li></ul>' +
    '<p><b>4. Cluster</b></p>' +
    '<ul><li>Secrets: enable <b>encryption at rest</b> for etcd, restrict who can read them, and consider an external secret manager. Remember: base64 is not encryption.</li>' +
    '<li>Keep Kubernetes and node operating systems <b>up to date</b>; supported versions get security fixes.</li>' +
    '<li>Turn on <b>audit logs</b> so you can answer "who did what, and when?".</li></ul>' +
    '<p>Recap of the layers:</p>' +
    '<table style="width:100%;border-collapse:collapse;font-size:.92em"><thead><tr><th style="text-align:left;padding:6px 8px;border-bottom:1px solid var(--line)">Layer</th><th style="text-align:left;padding:6px 8px;border-bottom:1px solid var(--line)">Do this</th><th style="text-align:left;padding:6px 8px;border-bottom:1px solid var(--line)">Why</th></tr></thead><tbody>' +
    '<tr><td style="padding:6px 8px;border-bottom:1px solid var(--line)">Image</td><td style="padding:6px 8px;border-bottom:1px solid var(--line)">Pin tags or digests, scan, minimal base</td><td style="padding:6px 8px;border-bottom:1px solid var(--line)">Known contents, fewer vulnerabilities</td></tr>' +
    '<tr><td style="padding:6px 8px;border-bottom:1px solid var(--line)">Pod</td><td style="padding:6px 8px;border-bottom:1px solid var(--line)">securityContext, limits, no unused token</td><td style="padding:6px 8px;border-bottom:1px solid var(--line)">Contain a break-in, protect neighbours</td></tr>' +
    '<tr><td style="padding:6px 8px;border-bottom:1px solid var(--line)">Namespace</td><td style="padding:6px 8px;border-bottom:1px solid var(--line)">Least-privilege RBAC, Pod Security label, default-deny NetworkPolicy</td><td style="padding:6px 8px;border-bottom:1px solid var(--line)">Limit who and what can act or talk</td></tr>' +
    '<tr><td style="padding:6px 8px;border-bottom:1px solid var(--line)">Cluster</td><td style="padding:6px 8px;border-bottom:1px solid var(--line)">Encrypt Secrets, update, audit logs</td><td style="padding:6px 8px;border-bottom:1px solid var(--line)">Protect data and answer "who did what"</td></tr>' +
    '</tbody></table>' +
    '<div class="callout warn"><b>Check your own cluster</b><p>This list is a starting point, not a certification. For real systems, compare against the official Kubernetes security checklist and your organisation\'s security team and policies.</p></div>',
  diagram: [
    D.nest({
      title: 'Security layers (outside in)',
      groups: [
        { title: 'Cluster', kind: 'control', items: [
          { label: 'Audit logs', sub: 'who did what', kind: 'control' },
          { label: 'Updates', sub: 'patched versions', kind: 'control' },
          { label: 'Secrets at rest', sub: 'encrypted in etcd', kind: 'store' }
        ] },
        { title: 'Namespace', kind: 'svc', items: [
          { label: 'RBAC', sub: 'least privilege', kind: 'svc' },
          { label: 'NetworkPolicy', sub: 'default deny', kind: 'svc' },
          { label: 'Pod Security', sub: 'restricted label', kind: 'svc' }
        ] },
        { title: 'Pod', kind: 'pod', items: [
          { label: 'securityContext', sub: 'non-root, no escalation', kind: 'pod' },
          { label: 'Limits', sub: 'cpu and memory', kind: 'pod' }
        ] },
        { title: 'Image', kind: 'node', items: [
          { label: 'Pinned tag', sub: 'digest if possible', kind: 'node' },
          { label: 'Scanned', sub: 'minimal base', kind: 'node' }
        ] }
      ],
      caption: 'Each layer limits the damage if the layer inside it is broken.'
    })
  ],
  example: {
    title: 'Self-audit: what can an identity really do?',
    explain: '<p>A quick, practical habit: list who has what, then test the answers with <code>auth can-i</code>. The commands below work on a real cluster (you need admin rights to impersonate).</p>',
    file: 'terminal',
    yaml:
`# Quick audit commands (no YAML needed)
#
# 1. Which bindings exist in the namespace?
#    kubectl get rolebindings -n shop
# 2. Does anything bind the powerful cluster-admin role?
#    kubectl get clusterrolebindings -o wide
# 3. Can the app identity do things it should not?
#    kubectl auth can-i --list --as=system:serviceaccount:shop:api-sa -n shop
# 4. Which namespaces have a Pod Security label?
#    kubectl get ns --show-labels`,
    notes: [
      '<code>auth can-i --list</code> prints everything an identity is allowed to do in a namespace. It is great for spotting surprises.',
      'Look at <code>get clusterrolebindings</code> with care. Anything bound to <code>cluster-admin</code> deserves a clear reason.',
      'Test the <i>no</i> cases too. A good audit proves that dangerous actions are refused.'
    ],
    commands: [
      { cmd: 'kubectl auth can-i delete secrets -n shop --as=system:serviceaccount:shop:api-sa', output: 'no', note: 'The answer you want to see.' },
      { cmd: 'kubectl get rolebindings -n shop -o wide', output: 'NAME            ROLE             AGE   USERS   GROUPS   SERVICEACCOUNTS\nread-pods       Role/pod-reader  3d                     shop/api-sa', note: 'The USERS, GROUPS and SERVICEACCOUNTS columns appear only with -o wide.' },
      { cmd: 'kubectl get ns --show-labels', output: 'NAME          STATUS   AGE   LABELS\ndefault       Active   30d   kubernetes.io/metadata.name=default\nsecure-shop   Active   2d    kubernetes.io/metadata.name=secure-shop,pod-security.kubernetes.io/enforce=restricted' }
    ]
  },
  tryIt: [
    { task: 'Create an identity to audit:', cmd: 'kubectl create serviceaccount audit-bot' },
    { task: 'Give it a read-only role on pods:', cmd: 'kubectl create role pod-reader --verb=get,list --resource=pods' },
    { task: 'Bind them together:', cmd: 'kubectl create rolebinding audit-reads --role=pod-reader --serviceaccount=default:audit-bot' },
    { task: 'Audit 1. It should be able to list pods (yes):', cmd: 'kubectl auth can-i list pods --as=system:serviceaccount:default:audit-bot' },
    { task: 'Audit 2. It must NOT be able to delete pods (no):', cmd: 'kubectl auth can-i delete pods --as=system:serviceaccount:default:audit-bot' }
  ],
  tryNote: 'The sandbox covers only the RBAC part of the checklist: it has no ClusterRoleBindings, <code>auth can-i --list</code>, image scanning, NetworkPolicies, audit logs or Secrets. On a real cluster also run the audit commands from the example.',
  mistakes: [
    'Treating security as one switch. Without layers, a single mistake (one over-powerful role) exposes everything.',
    'Using <code>latest</code> images and never updating. You cannot tell what is running or whether it is patched.',
    'Assuming base64 Secrets are protected. They are only encoded; protect them with RBAC, encryption at rest and, ideally, an external secret manager.'
  ],
  quiz: [
    { q: 'Why does a checklist use several layers (image, pod, namespace, cluster)?', options: ['Kubernetes requires exactly four layers', 'If one layer fails, the others still limit the damage', 'Layers make pods start faster', 'Only the cluster layer matters'], answer: 1, why: 'Defence in depth means no single mistake or breach is enough to compromise everything.' },
    { q: 'Which is the best way to reference a container image?', options: ['nginx:latest', 'nginx', 'nginx:1.27 (or a digest)', 'Any tag, it does not matter'], answer: 2, why: 'A pinned version or digest means you always know exactly what runs and can update on purpose.' },
    { q: 'What does a default-deny NetworkPolicy do?', options: ['Blocks the selected pods\' traffic (in the policy types it lists) until you allow specific flows', 'Deletes pods that use the network', 'Encrypts all Secrets', 'Gives pods admin access'], answer: 0, why: 'You start with no traffic allowed and open only what each app needs, so a compromised pod cannot freely reach others. This needs a CNI plugin that enforces NetworkPolicy, and egress is only denied if the policy lists Egress in policyTypes.' }
  ],
  docs: [
    { label: 'Security Checklist', url: 'https://kubernetes.io/docs/concepts/security/security-checklist/' },
    { label: 'Cloud Native Security Overview', url: 'https://kubernetes.io/docs/concepts/security/' },
    { label: 'Using RBAC Authorization', url: 'https://kubernetes.io/docs/reference/access-authn-authz/rbac/' }
  ]
});
