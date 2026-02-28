"use client";

import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, PieChart, Pie, Cell } from "recharts";
import { 
  ChartContainer, 
  ChartTooltip, 
  ChartTooltipContent, 
  ChartLegend, 
  ChartLegendContent,
  type ChartConfig 
} from "@/components/ui/chart";
import type { LeetcodeProblem, StudyPlan } from "@/lib/leetcode-types";

interface StudyPlanChartsProps {
  studyPlans: StudyPlan[];
  problems: LeetcodeProblem[];
}

const DIFFICULTY_COLORS = {
  Easy: '#22c55e',
  Medium: '#f59e0b', 
  Hard: '#ef4444'
};

const STATUS_COLORS = {
  'not-started': '#9ca3af',
  'completed': '#22c55e'
};

const chartConfig = {
  completed: {
    label: "Completed",
    color: "#22c55e",
  },

  "not-started": {
    label: "Not Started",
    color: "#9ca3af",
  },
} satisfies ChartConfig;

export const StudyPlanCharts = ({ studyPlans, problems }: StudyPlanChartsProps) => {
  const chartData = useMemo(() => {
    return studyPlans.map(plan => {
      // Get problems for this study plan (O(1) membership)
      const idSet = new Set(plan.problemIds);
      const planProblems = problems.filter(p => idSet.has(p.id));
      
      // Group by difficulty
      const difficultyStats = {
        Easy: { total: 0, completed: 0, 'not-started': 0 },
        Medium: { total: 0, completed: 0, 'not-started': 0 },
        Hard: { total: 0, completed: 0, 'not-started': 0 }
      };
      
      // Group by category
      const categoryStats: Record<string, { total: number; completed: number; 'not-started': number }> = {};
      
      planProblems.forEach(problem => {
        // Difficulty stats
        difficultyStats[problem.difficulty].total++;
        difficultyStats[problem.difficulty][problem.status]++;
        
        // Category stats
        if (!categoryStats[problem.category]) {
          categoryStats[problem.category] = { total: 0, completed: 0, 'not-started': 0 };
        }
        categoryStats[problem.category].total++;
        categoryStats[problem.category][problem.status]++;
      });
      
      // Convert to chart format
      const difficultyChartData = Object.entries(difficultyStats).map(([difficulty, stats]) => ({
        difficulty,
        completed: stats.completed,
        'not-started': stats['not-started'],
        total: stats.total,
        completionRate: stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0
      }));
      
      const categoryChartData = Object.entries(categoryStats)
        .map(([category, stats]) => ({
          category: category.length > 15 ? category.substring(0, 15) + '...' : category,
          fullCategory: category,
          completed: stats.completed,
          'not-started': stats['not-started'],
          total: stats.total,
          completionRate: stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0
        }))
        .sort((a, b) => b.total - a.total)
        .slice(0, 8); // Show top 8 categories
      
      // Overall progress pie chart data
      const overallStats = planProblems.reduce(
        (acc, problem) => {
          acc[problem.status]++;
          return acc;
        },
        { 'not-started': 0, 'completed': 0 }
      );
      
      const pieChartData = Object.entries(overallStats)
        .filter(([_, count]) => count > 0)
        .map(([status, count]) => ({
          name: status.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase()),
          value: count,
          status
        }));
      
      return {
        plan,
        difficultyChartData,
        categoryChartData,
        pieChartData,
        totalProblems: planProblems.length,
        completedProblems: overallStats.completed
      };
    });
  }, [studyPlans, problems]);

  if (chartData.length === 0) {
    return null;
  }

  return (
    <div className="space-y-8">
      <div className="text-lg font-semibold">Study Plan Progress Charts</div>
      
      {chartData.map(({ plan, difficultyChartData, categoryChartData, pieChartData, totalProblems, completedProblems }) => (
        <Card key={plan.id} className="w-full">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>{plan.name}</span>
              <span className="text-sm text-gray-600 font-normal">
                {completedProblems}/{totalProblems} completed ({totalProblems > 0 ? Math.round((completedProblems / totalProblems) * 100) : 0}%)
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Overall Progress Pie Chart */}
              <div className="space-y-2">
                <h4 className="font-medium text-sm">Overall Progress</h4>
                <div className="h-48">
                  <ChartContainer config={chartConfig}>
                    <PieChart>
                      <Pie
                        data={pieChartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={40}
                        outerRadius={80}
                        paddingAngle={2}
                        dataKey="value"
                      >
                        {pieChartData.map((entry, index) => (
                          <Cell 
                            key={`cell-${index}`} 
                            fill={STATUS_COLORS[entry.status as keyof typeof STATUS_COLORS]} 
                          />
                        ))}
                      </Pie>
                      <ChartTooltip content={<ChartTooltipContent />} />
                    </PieChart>
                  </ChartContainer>
                </div>
              </div>
              
              {/* Difficulty Breakdown */}
              <div className="space-y-2">
                <h4 className="font-medium text-sm">Progress by Difficulty</h4>
                <div className="h-48">
                  <ChartContainer config={chartConfig}>
                    <BarChart data={difficultyChartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="difficulty" />
                      <YAxis />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="completed" stackId="a" fill={STATUS_COLORS.completed} />
                      <Bar dataKey="not-started" stackId="a" fill={STATUS_COLORS['not-started']} />
                    </BarChart>
                  </ChartContainer>
                </div>
              </div>
              
              {/* Category Breakdown */}
              <div className="space-y-2">
                <h4 className="font-medium text-sm">Progress by Category (Top 8)</h4>
                <div className="h-48">
                  <ChartContainer config={chartConfig}>
                    <BarChart 
                      data={categoryChartData} 
                      margin={{ top: 20, right: 30, left: 20, bottom: 45 }}
                      layout="vertical"
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" />
                      <YAxis 
                        type="category" 
                        dataKey="category" 
                        width={80}
                        fontSize={10}
                      />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="completed" stackId="a" fill={STATUS_COLORS.completed} />
                      <Bar dataKey="not-started" stackId="a" fill={STATUS_COLORS['not-started']} />
                    </BarChart>
                  </ChartContainer>
                </div>
              </div>
            </div>
            
            {/* Legend */}
            <div className="mt-4 flex flex-wrap gap-4 justify-center text-xs">
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded" style={{ backgroundColor: STATUS_COLORS.completed }}></div>
                <span>Completed</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded" style={{ backgroundColor: STATUS_COLORS['not-started'] }}></div>
                <span>Not Started</span>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};