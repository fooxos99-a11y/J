import { messages } from "@/constants/messages";
import { Alert } from "@/components/ui/Alert";

export function ErrorState({ message = messages.error }: { message?: string }) {
  return <Alert tone="error">{message}</Alert>;
}
