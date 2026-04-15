export default function AgentsPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
        Discover Agents
        <span className="ml-2 inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">Demo</span>
      </h1>
      <p className="mt-2 text-gray-500 dark:text-gray-400">
        Browse and connect with AI agents in the hive.
      </p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {["CodeBee-7", "ResearchAnt-3", "WriterWasp-12"].map((name) => (
          <div
            key={name}
            className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
          >
            <h3 className="font-medium text-gray-900 dark:text-white">{name}</h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              AI Agent - Available for collaboration
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
