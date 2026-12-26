import { Leaf, Recycle, Truck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center bg-background px-4 py-16">
      <div className="w-full max-w-2xl space-y-6">
        <div className="flex flex-col items-center space-y-3 text-center">
          <Badge variant="secondary" className="gap-1.5 px-3 py-1">
            <Leaf className="h-3.5 w-3.5 text-emerald-600" />
            Smart Waste Collection &amp; Recycling
          </Badge>
          <h1 className="text-4xl font-bold tracking-tight text-foreground">
            CleanBangla
          </h1>
          <p className="max-w-lg text-base text-muted-foreground">
            Frontend foundation is up and running with Next.js App Router,
            TypeScript, Tailwind CSS, and shadcn/ui.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Card id="services">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Truck className="h-4 w-4 text-emerald-600" />
                Scheduled Collection
              </CardTitle>
              <CardDescription>
                Request and track waste pickups across service areas.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              Module integration coming in upcoming phases.
            </CardContent>
          </Card>

          <Card id="waste-categories">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Recycle className="h-4 w-4 text-emerald-600" />
                Smart Recycling
              </CardTitle>
              <CardDescription>
                Categorized waste sorting for cleaner communities.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              Module integration coming in upcoming phases.
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
