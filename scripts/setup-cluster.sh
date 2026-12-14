#!/usr/bin/env bash
# Creates a local kind cluster with ingress-nginx, metrics-server and ArgoCD, then deploys Booktique.
# Needs: docker, kind, kubectl, helm.  Run from the repo root:  ./scripts/setup-cluster.sh
set -euo pipefail

echo "==> Creating kind cluster"
kind create cluster --config k8s/kind-config.yaml

echo "==> Installing ingress-nginx"
kubectl apply -f https://raw.githubusercontent.com/kubernetes/ingress-nginx/controller-v1.11.2/deploy/static/provider/kind/deploy.yaml
kubectl wait -n ingress-nginx --for=condition=ready pod -l app.kubernetes.io/component=controller --timeout=180s

echo "==> Installing metrics-server (needed by the HPA)"
helm repo add metrics-server https://kubernetes-sigs.github.io/metrics-server/ >/dev/null
helm upgrade --install metrics-server metrics-server/metrics-server -n kube-system \
  --set 'args={--kubelet-insecure-tls}'

echo "==> Installing ArgoCD"
kubectl create namespace argocd --dry-run=client -o yaml | kubectl apply -f -
kubectl apply -n argocd -f https://raw.githubusercontent.com/argoproj/argo-cd/v2.12.3/manifests/install.yaml
kubectl wait -n argocd --for=condition=available deployment/argocd-server --timeout=300s

echo "==> Registering the Booktique app with ArgoCD"
kubectl apply -f argocd/application.yaml

echo
echo "Done. Add '127.0.0.1 booktique.local' to your hosts file, then open http://booktique.local"
echo "ArgoCD UI:  kubectl port-forward svc/argocd-server -n argocd 8443:443  ->  https://localhost:8443"
echo "ArgoCD admin password:"
kubectl -n argocd get secret argocd-initial-admin-secret -o jsonpath='{.data.password}' | base64 -d; echo
