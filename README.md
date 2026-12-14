# Booktique on Kubernetes: a MERN bookstore with GitOps

**Booktique** is an online bookstore with a React storefront, an Express + MongoDB API, and a cart and checkout that reserves stock safely. The app is packaged as a **Helm chart** and deployed to **Kubernetes** with **ArgoCD**: a push to `main` builds new images, CI writes the new tag into Git, and ArgoCD rolls it out with no manual `kubectl`.

## Architecture

```mermaid
flowchart LR
    dev[git push] --> ci[GitHub Actions<br/>test · build · helm lint]
    ci -- images --> ghcr[(GitHub Container Registry)]
    ci -- commits new image tag --> repo[(Git repo<br/>helm/booktique/values.yaml)]
    argo[ArgoCD] -- watches --> repo
    argo -- syncs --> k8s
    subgraph k8s[Kubernetes cluster]
      ing[Ingress NGINX] -- / --> fe[React + nginx<br/>2 pods]
      ing -- /api --> be[Express API<br/>2-5 pods, HPA]
      be --> db[(MongoDB<br/>StatefulSet + PVC)]
    end
    user[Shopper] --> ing
```

## Features

**The shop**
- Browse, search and filter books by genre, with low-stock and sold-out labels
- Cart drawer with quantity controls, and checkout with validation
- Orders reserve stock with an atomic MongoDB update. If any line fails, stock already taken is released, so the shop never oversells.
- Prometheus metrics at `/metrics`, including an orders-placed counter

**The platform**
- Helm chart with Deployments, Services, a MongoDB StatefulSet with a persistent volume, Ingress, ConfigMap and a HorizontalPodAutoscaler (2–5 API pods on CPU)
- Readiness and liveness probes, rolling updates with `maxUnavailable: 0`, and graceful shutdown on SIGTERM
- Non-root containers: unprivileged nginx for the frontend and the `node` user for the API
- GitOps with ArgoCD: auto-sync, prune and self-heal
- CI: backend tests, frontend build, `helm lint`, schema validation with kubeconform, then images pushed to GHCR and the tag committed back

## Tech stack

| Area | Tools |
|---|---|
| Frontend | React 18, Vite, nginx |
| Backend | Node.js 20, Express, Mongoose, prom-client |
| Database | MongoDB 7 |
| Containers | Docker (multi-stage), Docker Compose |
| Orchestration | Kubernetes (kind), Helm, Ingress NGINX, HPA |
| Delivery | GitHub Actions, GHCR, ArgoCD |

## Run it

### Option 1: Docker Compose (quickest)

```bash
docker compose up --build
```

Open http://localhost:8080. The catalogue is seeded on first start.

### Option 2: Local Kubernetes with ArgoCD

Needs Docker, [kind](https://kind.sigs.k8s.io/), kubectl and Helm.

```bash
./scripts/setup-cluster.sh
```

The script creates a 2-node cluster, installs ingress-nginx, metrics-server and ArgoCD, and registers the app. Add `127.0.0.1 booktique.local` to your hosts file and open http://booktique.local.

To install with Helm only, without ArgoCD:

```bash
helm install booktique helm/booktique -n booktique --create-namespace
```

> After the first CI run, open each package on GitHub (Your profile → Packages) and set its visibility to **Public**, so the cluster can pull the images without credentials.

### Option 3: Develop without containers

```bash
# terminal 1: needs MongoDB on localhost:27017
cd backend && npm install && npm run dev
# terminal 2
cd frontend && npm install && npm run dev     # http://localhost:5173
```

## API

| Method | Path | Description |
|---|---|---|
| GET | `/api/health` | Health and database check |
| GET | `/api/books?q=&genre=` | List, search and filter books |
| GET | `/api/books/:id` | One book |
| GET | `/api/genres` | All genres |
| POST | `/api/orders` | Place an order `{ customer: {name, email}, items: [{bookId, quantity}] }` |
| GET | `/api/orders/:id` | Get an order |
| GET | `/metrics` | Prometheus metrics |

## Tests

```bash
cd backend && npm test
```

The tests run the real order logic against an in-memory store, so they need no database: stock reservation, rollback on out-of-stock, validation and metrics.

## Project structure

```
backend/          Express API, Dockerfile, tests
frontend/         React app, nginx config template, Dockerfile
helm/booktique/   Helm chart
argocd/           ArgoCD Application
k8s/              kind cluster config
scripts/          Cluster setup script
.github/          CI pipeline
docs/             Design notes
```

## Author

**Jithin Jacob Mathew**, B.Tech CSE, VIT Bhopal · [GitHub](https://github.com/jithinjacob07)
