import { ClubShell } from "@/components/ClubShell";
import { PortraitProvider } from "@/components/PortraitProvider";

export default function ClubLayout({ children }: { children: React.ReactNode }) {
  return (
    <PortraitProvider>
      <ClubShell>{children}</ClubShell>
    </PortraitProvider>
  );
}
