export default function HomePage({
  membersCount
}: {
  membersCount: number;
}) {

  return (

    <div className="space-y-5">

      {/* HERO CARD */}

      <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-purple-700 text-white rounded-3xl p-6 shadow-xl">

        <div className="text-sm opacity-80">
          Welcome Back 👋
        </div>

        <h1 className="text-3xl font-bold mt-2">
          NamVamsam
        </h1>

        <p className="mt-2 text-blue-100">
          Your private family social network.
        </p>

      </div>

      {/* QUICK STATS */}

      <div className="grid grid-cols-2 gap-4">

        <div className="bg-white rounded-2xl p-5 shadow">

          <div className="text-3xl">
            👨‍👩‍👧‍👦
          </div>

          <div className="mt-2 text-sm text-gray-500">
            Family Members
          </div>

          <div className="text-2xl font-bold">
            {membersCount}
          </div>

        </div>

        <div className="bg-white rounded-2xl p-5 shadow">

          <div className="text-3xl">
            🎂
          </div>

          <div className="mt-2 text-sm text-gray-500">
            Birthdays
          </div>

          <div className="text-2xl font-bold">
            --
          </div>

        </div>

      </div>


      {/* FAMILY NEWS */}
      <div className="bg-white rounded-2xl p-5 shadow">

        <h2 className="font-bold text-lg">
          📰 Family News
        </h2>

        <div className="mt-4 space-y-3">

          <div className="bg-blue-50 p-3 rounded-xl">
            🎉 Activity feed coming soon
          </div>

          <div className="bg-green-50 p-3 rounded-xl">
            👶 New family member alerts
          </div>

          <div className="bg-pink-50 p-3 rounded-xl">
            🎂 Birthday reminders
          </div>

        </div>

      </div>

    </div>

  );

}
