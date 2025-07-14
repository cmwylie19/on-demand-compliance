# On Demand Compliance

This application runs compliance checks on Kubernetes clusters using a job or cronjob.

TODO:

- [] Release Docker image
- [] CI pipeline
- [] Usage
- [] Documentation
- [] Tests

## Deploy for uds

```bash
npm run build:compliance:prod
k3d image import compliance:prod -c uds
k apply -k k8s/overlays/uds/job 
```
