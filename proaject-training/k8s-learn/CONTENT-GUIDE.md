# Lesson content guide (for builders)

Audience: a complete beginner who knows nothing about Kubernetes. Tone: friendly, plain English, one idea at a time, analogy before jargon. Define every term the first time. Accuracy matters: base everything on the official docs at https://kubernetes.io/docs/home/ (Kubernetes v1.30 era). Never invent flags, fields or behaviour.

## What to read first
- `js/lessons/00-why-kubernetes.js` is the REFERENCE LESSON. Match its depth, structure and tone.
- `js/diagrams.js` for the diagram helpers (`D.flow`, `D.nest`). `js/terminal.js` for the sandbox's supported commands.
- Do NOT edit any file other than the one you are assigned. Do NOT touch app.js, terminal.js, diagrams.js, css, or other lesson files.

## File format
Your file is plain JS (no modules). Each lesson is `window.LESSONS.push({...})`. Globals available: `D` (diagrams), `window.LESSONS`.

```js
window.LESSONS.push({
  id: 'kebab-case-unique-id',
  level: 1,                 // your level number
  order: 102,               // level*100 + n, with n starting at 1 (the reference lesson is order 1; level 0 uses 2,3,4...)
  title: 'Pods',
  minutes: 10,
  analogy: 'HTML string. A real-life comparison.',
  concept: 'HTML string (<p>, <ul>, <b>, <code>, .callout tip/warn blocks). 3-6 short paragraphs/lists.',
  diagram: [ D.flow([...], {caption}) , D.nest({...}) ],   // 1-2 diagrams. Each must teach the mechanism, not decorate.
  example: { title, explain, file: 'name.yaml', yaml: `...`, notes: ['<code>x</code> explains y'], commands: [{cmd, output, note}] },
  tryIt: [ {task: 'Plain sentence:', cmd: 'kubectl ...'} ],   // 3-5 steps, ONLY commands the sandbox supports
  tryNote: 'Optional HTML: what differs on a real cluster (e.g. kubectl apply -f).',
  mistakes: ['HTML string', ...],   // 3 items
  quiz: [ {q, options:[4 strings], answer: indexOfCorrect, why} ],   // exactly 3 questions, vary the correct index
  docs: [ {label, url} ]           // 1-3 links, official kubernetes.io pages only
});
```

## Diagram rules
- Diagrams show a real flow or structure from the lesson (request path, object ownership, update sequence), with short labels (under ~16 chars per label, under ~22 per sub).
- `D.flow(steps, opts)`: steps are `{label, sub, kind, arrow}`; `arrow` labels the arrow to the next step. Use at most 5 steps. kinds: user, control, node, pod, svc, store.
- `D.nest({title, groups:[{title, kind, items:[{label, sub, kind}]}]}, ...)`: boxes inside boxes (e.g. a Node holding Pods, a Deployment owning a ReplicaSet owning Pods).
- Use both helpers where useful; add a caption. Do not write raw SVG.

## Example rules
- YAML must be valid and minimal, with short inline `#` comments. Use realistic names (web, api, db, shop), not foo/bar.
- `commands[].output` must look like real kubectl output for that command.
- Real-world flavour: relate to a small shop / blog / API, not abstract examples.

## Sandbox (tryIt) rules
Only these commands work: `kubectl get pods|deployments|services|nodes|namespaces [-n NS] [-A] [-o wide]`, `describe pod|deployment|service NAME`, `run NAME --image=IMG`, `create deployment NAME --image=IMG [--replicas=N]`, `create namespace NAME`, `expose deployment NAME --port=80 [--type=NodePort|LoadBalancer]`, `scale deployment NAME --replicas=N`, `set image deployment/NAME CONTAINER=IMG`, `rollout status|history|undo deployment/NAME`, `delete pod|deployment|service|namespace NAME`, `logs POD`. There is NO file support, so `apply -f`, configmaps, secrets, PVCs, ingress and network policies cannot be run.
- Where a topic cannot be simulated (ConfigMaps, Secrets, Volumes, Ingress, NetworkPolicy, StatefulSets), still include 3 tryIt steps using what the sandbox CAN do that relates to the idea (e.g. observe pods and services), and explain the real commands in `example.commands` and `tryNote`. Be honest about the limitation in `tryNote`. Never show sandbox steps that would error.
- A tryIt `cmd` containing `<` `>` is a template: it fills the input instead of running.
- Each lesson's tryIt must be self-contained (it may assume a clean cluster, since users can reset).

## Sandbox additions for Levels 4-6 (these ARE supported; see the HELP text in js/terminal.js)
- Jobs: `create job NAME --image=IMG` (pod runs ~3s then shows Completed), `get jobs`, `delete job`.
- Autoscaling: `autoscale deployment NAME --min=1 --max=5 --cpu-percent=70`, `get hpa`. The sandbox does NOT generate load or change replicas automatically; explain real load behaviour in the concept/example and keep tryIt honest. `top pods|nodes` shows illustrative numbers.
- Nodes: `cordon|uncordon|drain NODE`, `taint nodes NODE key=value:NoSchedule` (and `key-` to remove), `describe node`, `get nodes`. Cordoned/tainted nodes receive no NEW pods; with every node blocked new pods show Pending in an UNSCHEDULED box. The sandbox has no tolerations/affinity/nodeSelector; teach those with real YAML in example, and use taint/cordon in tryIt.
- RBAC: `create serviceaccount NAME`, `create role NAME --verb=get,list --resource=pods`, `create rolebinding NAME --role=ROLE --serviceaccount=NS:SA` (or `--user=NAME`), `get sa|roles|rolebindings`, `auth can-i VERB RESOURCE --as=system:serviceaccount:NS:SA [-n NS]` (answers yes/no from the roles you created; with no `--as` it answers yes).
- Failure practice: an image name containing `bad`, `broken`, `nonexistent` or `doesnotexist` gives ErrImagePull then ImagePullBackOff (e.g. `--image=nginx:badtag`); an image containing `crash` gives CrashLoopBackOff (logs show a connection error). Use `get pods`, `describe pod NAME` (Events), `logs NAME`, `get events`, then fix with `set image` or `delete`. `set image deployment/web nginx=nginx:1.27` replaces the pods.
- Still NOT supported: `apply -f`, probes, resource requests/limits, DaemonSets, CronJobs, Helm, Kustomize, CRDs. Teach these with real YAML/commands in `example` and be honest in `tryNote`; give tryIt steps that still relate (observe pods, scale, cordon, break and fix).
- Level numbering: level 4 orders 401.., level 5 orders 501.., level 6 orders 601... Reuse the app 'shop'/'web'/'api' flavour. Lessons may refer back to earlier ones (e.g. Services, Deployments, Secrets).

## Quality bar
- Teach: what it is, why it exists, how it works, when to use it, what goes wrong.
- No filler. Short sentences. No emoji except where the reference uses them.
- Quiz questions test understanding, not memorising trivia; each `why` explains.
- Docs URLs: use only official pages you are confident exist, from this list when relevant:
  - https://kubernetes.io/docs/concepts/overview/components/
  - https://kubernetes.io/docs/concepts/architecture/
  - https://kubernetes.io/docs/concepts/workloads/pods/
  - https://kubernetes.io/docs/concepts/workloads/controllers/replicaset/
  - https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
  - https://kubernetes.io/docs/concepts/overview/working-with-objects/labels/
  - https://kubernetes.io/docs/concepts/overview/working-with-objects/namespaces/
  - https://kubernetes.io/docs/concepts/services-networking/service/
  - https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/
  - https://kubernetes.io/docs/concepts/services-networking/ingress/
  - https://kubernetes.io/docs/concepts/services-networking/network-policies/
  - https://kubernetes.io/docs/concepts/configuration/configmap/
  - https://kubernetes.io/docs/concepts/configuration/secret/
  - https://kubernetes.io/docs/concepts/storage/volumes/
  - https://kubernetes.io/docs/concepts/storage/persistent-volumes/
  - https://kubernetes.io/docs/concepts/storage/storage-classes/
  - https://kubernetes.io/docs/concepts/workloads/controllers/statefulset/
  - https://kubernetes.io/docs/tasks/tools/
  - https://kubernetes.io/docs/reference/kubectl/quick-reference/
  - https://kubernetes.io/docs/tutorials/kubernetes-basics/
- Secrets: never put real-looking credentials in examples. Use obvious placeholders and remind that base64 is not encryption.

## Validation before you finish
Run `node --check <your file>` and also load it in a throwaway Node check that defines `window={LESSONS:[]}` and a stub `D` (`flow`/`nest` returning strings), then require/eval your file and confirm: every lesson has all required keys, ids are unique, quiz answer indexes are valid, `order` values are unique and correct. Report the real output.

## Output contract (your final message)
Complete and self-contained: Goal / Changes (list of lesson ids and titles) / Files touched / Verification run (real output of the checks above) / Open issues (anything you were unsure about factually) / Recommended next step. Do not paste the lesson code into the message.
