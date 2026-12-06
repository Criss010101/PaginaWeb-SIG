import { PlatformOverview } from "@/components/dashboard/PlatformOverview";
import {
  getAllMunicipalities,
  getNationalStatistics,
  getPriorityMunicipalities,
} from "@/lib/data/server-loader";

export default async function HomePage() {
  const [stats, municipalities, priorityMunicipalities] = await Promise.all([
    getNationalStatistics(),
    getAllMunicipalities(),
    getPriorityMunicipalities(),
  ]);

  return (
    <PlatformOverview
      stats={stats}
      municipalities={municipalities}
      priorityMunicipalities={priorityMunicipalities}
    />
  );
}
