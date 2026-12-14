# How it works (interview notes)

## "Explain the project in 30 seconds."

Booktique is a MERN bookstore that I deployed on Kubernetes using GitOps. A React frontend is served by nginx, an Express API talks to MongoDB, and everything is packaged as one Helm chart. On every push, GitHub Actions tests the code, builds both images, pushes them to GitHub Container Registry and commits the new image tag into the Helm values file. ArgoCD watches that file and syncs the cluster to match Git, so Git is the single source of truth.

## Kubernetes objects and why each one is there

| Object | Why |
|---|---|
| Deployment (frontend, backend) | Runs stateless pods, keeps the replica count, and does rolling updates |
| StatefulSet (MongoDB) | The database needs a stable name (`mongodb-0`) and its own disk that survives restarts |
| Headless Service | Gives the StatefulSet pod a fixed DNS name the API can connect to |
| PersistentVolumeClaim | Mongo's data outlives the pod |
| Service (ClusterIP) | Stable virtual IP and load balancing across pods |
| Ingress | One entry point: `/api` goes to the backend, everything else to the frontend |
| ConfigMap | Configuration (Mongo URL, port) kept out of the image |
| HPA | Scales the API from 2 to 5 pods when CPU passes 70%. Needs metrics-server. |

## Probes

- **Readiness** (`/api/health`): the pod gets traffic only once it can reach MongoDB. During a rollout, Kubernetes waits for new pods to be ready before removing old ones.
- **Liveness**: if the process hangs, Kubernetes restarts it.
- `maxUnavailable: 0` together with readiness gives zero-downtime deploys.
- The API handles `SIGTERM`: it stops taking new connections, finishes in-flight requests and closes the DB connection.

## The order logic (a good one to explain)

`backend/src/orders.js`:
1. Validate the customer and items, and merge duplicate lines.
2. For each line, run `updateOne({_id, stock: {$gte: qty}}, {$inc: {stock: -qty}})`. This is **atomic**: two shoppers buying the last copy at the same time can't both succeed.
3. If a later line fails (out of stock or missing), give back stock reserved for the earlier lines. That's a compensating action, because there's no multi-document transaction here.
4. Compute the total on the server, never trusting prices sent by the client, then save the order.

Follow-up answer: "With a MongoDB replica set I could use a multi-document transaction instead of manual rollback."

## GitOps flow

1. Push to `main` → CI runs tests, `helm lint` and kubeconform.
2. CI builds `booktique-backend:<sha>` and `booktique-frontend:<sha>` and pushes them to GHCR.
3. CI edits `helm/booktique/values.yaml` with the new tag and commits it. That commit is ignored by CI (`paths-ignore`) to avoid a loop.
4. ArgoCD sees the change and runs a Helm upgrade. `selfHeal` undoes manual `kubectl` edits, and `prune` removes deleted resources.
5. Rolling back means `git revert` on the tag commit.

**Why GitOps?** Every deploy is a Git commit, which gives an audit trail, easy rollback, and the cluster can't drift from what's in Git.

## Security choices

- Containers run as non-root with numeric UIDs, so `runAsNonRoot` can be checked.
- Unprivileged nginx listens on 8080, not 80.
- Resource requests and limits on every container: requests let the scheduler place pods, and limits stop one pod from starving the node.

## What I'd improve

- MongoDB with authentication (credentials in a Kubernetes Secret, or External Secrets from AWS Secrets Manager) and a 3-member replica set
- TLS on the Ingress with cert-manager
- Prometheus and Grafana via kube-prometheus-stack, using the `prometheus.io/*` annotations already on the pods
- NetworkPolicies so only the API can reach MongoDB
- Separate staging and production value files

## Commands to know

```bash
kubectl get pods -n booktique
kubectl describe pod <name> -n booktique        # events, probe failures
kubectl logs deploy/booktique-backend -n booktique
kubectl get hpa -n booktique
helm template booktique helm/booktique          # see the rendered YAML
kubectl rollout undo deploy/booktique-backend -n booktique
```
