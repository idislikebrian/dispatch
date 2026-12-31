import { ShieldCheck } from "@phosphor-icons/react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card";
import styles from "./InterruptPanel.module.css";

export default function InterruptPanel() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className={styles.panelTitle}>
          <ShieldCheck size={16} />
          Live control
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className={styles.deferred} role="note">
          Deferred for this release. Office is observation-only: live-control actions are not
          available from an ordinary workspace and no interrupt request is sent.
        </p>
      </CardContent>
    </Card>
  );
}
