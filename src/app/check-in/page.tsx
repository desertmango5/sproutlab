import { CheckInFlow } from "@/components/CheckInFlow";
import { ACTIVE_BATCHES } from "@/lib/mock";

export default function CheckInPage() {
  const session = new Date().getHours() < 12 ? "AM" : "PM";
  return <CheckInFlow batches={ACTIVE_BATCHES} session={session} />;
}
