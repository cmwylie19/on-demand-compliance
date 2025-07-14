# On Demand Compliance

This application runs compliance checks on Kubernetes clusters using a job or cronjob.

TODO:

- [] Release Docker image
- [] CI pipeline
- [] Usage
- [] Documentation
- [] Tests


## Usage 

Usage is driven through Kustomize and will depend on the environment on which you are deploying.


### UDS Core 


### Generic Kubernetes Cluster 


## Deploy for uds

```bash
npm run build:compliance:prod
k3d image import compliance:prod -c uds
k apply -k k8s/overlays/uds/job 
```
