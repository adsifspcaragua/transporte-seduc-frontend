import { ModuleDirectory } from "@/components/ui/layout/ModuleNavigation";
import { TransporteSectionNav } from "@/components/ui/transportes/TransporteSectionNav";

export default function RecursosPage() {
  return (
    <ModuleDirectory
      group="recursos"
      navigation={<TransporteSectionNav area="gestao" />}
    />
  );
}
