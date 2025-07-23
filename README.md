# On Demand Compliance

This application runs compliance checks on Kubernetes clusters using a job or cronjob.

```bash
> npm run test

> on-demand-compliance@0.0.0 test
> npx vitest run src/*.test.ts


 RUN  v3.2.4 /Users/cmwylie19/on-demand-compliance

stdout | src/controls.test.ts > KSI Continuous Scanning > writes the final compliance report
Compliance report written to /Users/cmwylie19/on-demand-compliance/src/compliance-report-2025-07-14t13-11-56-803z.json

 ✓ src/controls.test.ts (5 tests) 98ms
   ✓ KSI Continuous Scanning > does not allow privilege escalation 58ms
   ✓ KSI Continuous Scanning > does not allow containers to run as root 13ms
   ✓ KSI Continuous Scanning > does not allow mounting to hostpath 13ms
   ✓ KSI Continuous Scanning > requires volumes to be readOnly 11ms
   ✓ KSI Continuous Scanning > writes the final compliance report 1ms

 Test Files  1 passed (1)
      Tests  5 passed (5)
   Start at  09:11:56
   Duration  676ms (transform 31ms, setup 0ms, collect 282ms, tests 98ms, environment 0ms, prepare 88ms)

```

## Goals

- To be able to block CI if compliance requirements are not met.
- To be able to run compliance checks on demand against a cluster.
- To be able to report on compliance things that have nothing to do with a cluster or Kubernetes.
- Generic enough to be used in any Kubernetes cluster or Kubernetes flavor.


## Usage

Usage is driven through Kustomize and will depend on the environment on which you are deploying. You can decide to deploy `job` or `cronjob` depending on your needs.

### Out of cluster

Run `npm run test`, the results will be generated in a file in `/src`.

### UDS Core

To run `on-demand-compliance` in a slim-dev do the following steps:

1. Deploy slim-dev `uds run slim-dev`
2. Build the compliance image `npm run build:image:prod`
3. Import the image into the k3d cluster `k3d image import compliance:prod -c uds`
4. Apply the job `k apply -k k8s/overlays/uds/job`
5. Get the results `k logs job/compliance --all-pods -n pepr-system`

This deploys the `on-demand-compliance` job into the `pepr-system` namespace of the UDS Core cluster. The job will run compliance checks against the cluster and output the results to a ConfigMap the namespace.

To see what you are deploying before you deploy you can use:

```bash
kubectl kustomize k8s/overlays/uds/job
```

### Generic Kubernetes Cluster

1. Deploy your cluster: `k3d cluster create`
2. Build the compliance image `npm run build:image:prod`
3. Import the image into the k3d cluster `k3d image import compliance:prod -c k3s-default`
4. Apply the job `k apply -k k8s/overlays/generic-k8s/job`
5. Get the results `k logs job/compliance --all-pods`

This deploys the `on-demand-compliance` job into the `default` namespace of the UDS Core cluster. The job will run compliance checks against the cluster and output the results to a ConfigMap the namespace.

To see what you are deploying before you deploy you can use:

```bash
kubectl kustomize k8s/overlays/generic-k8s/job
```
