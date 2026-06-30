import { TrendingUp, Target, DollarSign } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function OverviewCards({
  overallCroScore,
  topPriority,
  revenueOpportunityEstimate,
}: {
  overallCroScore: number;
  topPriority: number;
  revenueOpportunityEstimate: string;
}) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm text-slate-600">
            <Target className="h-4 w-4 text-amber-500" />
            Overall CRO Score
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-3xl font-semibold text-slate-900">{overallCroScore}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm text-slate-600">
            <TrendingUp className="h-4 w-4 text-sky-600" />
            Top Priority Score
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-3xl font-semibold text-slate-900">{topPriority}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm text-slate-600">
            <DollarSign className="h-4 w-4 text-emerald-600" />
            Revenue Opportunity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-slate-900">{revenueOpportunityEstimate}</p>
        </CardContent>
      </Card>
    </div>
  );
}
