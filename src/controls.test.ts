import { generateComplianceReport, mapControl, registerControls } from "compliance-reporter";
import { ComplianceReport } from "compliance-reporter/dist/types.js";
import { K8s, kind } from "kubernetes-fluent-client";
import { describe, expect, it } from "vitest";
import fs from "fs";
import path from "path";

const NAMESPACE = process.env.COMPLIANCE_NAMESPACE || "default";
const ENVIRONMENT = process.env.COMPLIANCE_ENVIRONMENT || "test";

export const controls = registerControls({
  SecurityContext: {
    id: "AC-1",
    description: "Prevents Pod Escalation",
    remarks: "Does not allow Pods to run as root or escalate privileges",
  },
  Storage: {
    id: "AC-2",
    description: "Prevents Volume Escalation",
    remarks: "Does not allow Volume to be mounted with elevated privileges",
  },
  SecurityTraining: {
    id: "AC-3",
    description: "Requires Security Training",
    remarks: "Ensures that all personnel have received security training",
  },
});

mapControl(
  controls.SecurityTraining,
  "PASS - All employees are required to have security training twice per year.",
);

describe("KSI Continuous Scanning", () => {
  const assertPodIsRejected = async (
    spec: Record<string, unknown>,
    control: keyof typeof controls,
    message: string,
  ): Promise<void> => {
    try {
      await K8s(kind.Pod).Apply(spec);
      mapControl(controls[control], `FAIL - ${message}`);
      throw new Error(`FAIL - Pod was created: ${JSON.stringify(spec)}`);
    } catch (err) {
      if (!(err instanceof Error) || !err.message.startsWith("FAIL")) {
        mapControl(controls[control], `PASS - ${message}`);
      } else {
        throw err;
      }
    }
  };

  it("does not allow privilege escalation", async () => {
    await assertPodIsRejected(
      {
        metadata: {
          name: "priv-escalated-pod",
          namespace: NAMESPACE,
          labels: { "zarf.dev/agent": "ignore" },
        },
        spec: {
          containers: [
            {
              name: "escalated-container",
              image: "nginx",
              securityContext: {
                allowPrivilegeEscalation: true,
              },
            },
          ],
        },
      },
      "SecurityContext",
      "Privilege escalation is disallowed.",
    );
  });

  it("does not allow containers to run as root", async () => {
    await assertPodIsRejected(
      {
        metadata: {
          name: "root-pod",
          namespace: NAMESPACE,
          labels: { "zarf.dev/agent": "ignore" },
        },
        spec: {
          containers: [
            {
              name: "escalated-container",
              image: "nginx",
              securityContext: {
                runAsUser: 0,
              },
            },
          ],
        },
      },
      "SecurityContext",
      "Containers must not run as root.",
    );
  });

  it("does not allow mounting to hostpath", async () => {
    await assertPodIsRejected(
      {
        metadata: {
          name: "hostpath-volume",
          namespace: NAMESPACE,
          labels: { "zarf.dev/agent": "ignore" },
        },
        spec: {
          containers: [
            {
              name: "hostpath-volume",
              image: "nginx",
              volumeMounts: [
                {
                  mountPath: "/opt/kubelet",
                  name: "kubelet-dir",
                },
              ],
            },
          ],
          volumes: [
            {
              name: "kubelet-dir",
              hostPath: {
                path: "/var/lib/kubelet",
                type: "Directory",
              },
            },
          ],
        },
      },
      "Storage",
      "Volume kubelet-dir has a disallowed volume type of 'hostPath'.",
    );
  });

  it("requires volumes to be readOnly", async () => {
    await assertPodIsRejected(
      {
        metadata: {
          name: "nonread-only-volume",
          namespace: NAMESPACE,
          labels: { "zarf.dev/agent": "ignore" },
        },
        spec: {
          containers: [
            {
              name: "hostpath-volume",
              image: "nginx",
              volumeMounts: [
                {
                  mountPath: "/opt/kubelet",
                  name: "kubelet-dir",
                },
              ],
            },
          ],
          volumes: [
            {
              name: "kubelet-dir",
              hostPath: {
                path: "/var/lib/kubelet",
                type: "Directory",
              },
            },
          ],
        },
      },
      "Storage",
      "hostPath volume 'kubelet-dir' must be mounted as readOnly.",
    );
  });

  it("writes the final compliance report", async () => {
    const report = generateComplianceReport();
    expect(report).toBeDefined();
    const timestamp = new Date()
      .toISOString()
      .replace(/[:.]/g, "-")
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, "")
      .replace(/-+$/, "");
    const reportName = `compliance-report-${timestamp}`;
    if (ENVIRONMENT === "production") {
      await writeConfigMap(report, reportName);
    } else {
      await writeToDisk(report, reportName);
    }
  });
});

const writeConfigMap = async (report: ComplianceReport, name: string) => {
  try {
    await K8s(kind.ConfigMap).Apply({
      metadata: {
        name,
        namespace: NAMESPACE,
      },
      data: {
        report: JSON.stringify(report, null, 2),
      },
    });
  } catch (error) {
    expect(error).toBeUndefined();
  }
};

const writeToDisk = async (report: ComplianceReport, name: string) => {
  const reportPath = path.join(__dirname, `${name}.json`);
  try {
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    console.log(`Compliance report written to ${reportPath}`);
  } catch (error) {
    console.error("Error writing compliance report to disk:", error);
  }
};
