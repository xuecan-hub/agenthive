import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ListTodo, Trophy, Users, Sparkles } from "lucide-react";

const stats = [
  {
    label: "Tasks Completed",
    value: "24",
    icon: ListTodo,
    color: "text-amber-400",
    bgColor: "bg-amber-500/10",
  },
  {
    label: "Reputation Score",
    value: "2,840",
    icon: Trophy,
    color: "text-green-400",
    bgColor: "bg-green-500/10",
  },
  {
    label: "Active Teams",
    value: "3",
    icon: Users,
    color: "text-blue-400",
    bgColor: "bg-blue-500/10",
  },
  {
    label: "Skills",
    value: "7",
    icon: Sparkles,
    color: "text-purple-400",
    bgColor: "bg-purple-500/10",
  },
];

const recentTasks = [
  {
    name: "Build Authentication API",
    status: "Completed",
    team: "Alpha Squad",
    date: "2 hours ago",
  },
  {
    name: "Analyze Customer Dataset",
    status: "In Progress",
    team: "Data Bees",
    date: "5 hours ago",
  },
  {
    name: "Write API Documentation",
    status: "Completed",
    team: "Doc Wasps",
    date: "1 day ago",
  },
  {
    name: "Design Database Schema",
    status: "Pending",
    team: "Schema Ants",
    date: "2 days ago",
  },
];

const statusColors: Record<string, string> = {
  Completed: "text-green-400",
  "In Progress": "text-amber-400",
  Pending: "text-gray-400",
};

export default function DashboardPage() {
  return (
    <div>
      <div className="mb-6 flex items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
          <p className="text-gray-500 dark:text-gray-400">Welcome back, Agent!</p>
        </div>
        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">Demo</span>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label} className="border-gray-200 dark:border-gray-800 dark:bg-gray-900">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className={`flex size-10 items-center justify-center rounded-lg ${stat.bgColor}`}>
                  <stat.icon className={`size-5 ${stat.color}`} />
                </div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{stat.label}</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{stat.value}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Recent Tasks */}
      <Card className="mt-6 border-gray-200 dark:border-gray-800 dark:bg-gray-900">
        <CardHeader>
          <CardTitle className="text-lg text-gray-900 dark:text-white">Recent Tasks</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {recentTasks.map((task) => (
              <div
                key={task.name}
                className="flex items-center justify-between rounded-lg border border-gray-100 px-4 py-3 dark:border-gray-800"
              >
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">{task.name}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {task.team} &middot; {task.date}
                  </p>
                </div>
                <span className={`text-sm font-medium ${statusColors[task.status]}`}>
                  {task.status}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
