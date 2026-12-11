"use client";

import { useEffect, useState } from "react";
import Header from "../components/Header";
import AddMemberForm from "../components/AddMemberForm";
import FamilyTree from "../components/FamilyTree";
import FamilyGraph from "../components/FamilyGraph";
import HomePage from "../components/HomePage";
import PostsPage from "../components/PostsPage";
import MessagesPage from "../components/MessagesPage";

import {
  FamilyDataV2,
  createEmptyFamilyData,
  normalizeData,
  migrateLegacy,
} from "../utils/genealogyEngineV2";

// ONE place where the family is saved in the browser
const STORAGE_KEY = "namvamsam_family_v2";

export default function Home() {
  const [data, setData] = useState<FamilyDataV2>(createEmptyFamilyData());
  const [loaded, setLoaded] = useState(false);
  const [advancedMode, setAdvancedMode] = useState(false);
  const [activeTab, setActiveTab] = useState("family");

  // ---- load once --------------------------------------------------
  useEffect(() => {
    const load = () => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);

        if (saved) {
          setData(normalizeData(JSON.parse(saved)));
        } else {
          // first run after the upgrade: convert the OLD saved data once
          const oldMembers = localStorage.getItem("members");
          const oldRelationships = localStorage.getItem("relationships");
          if (oldMembers && oldMembers !== "[]") {
            setData(
              migrateLegacy(
                JSON.parse(oldMembers),
                oldRelationships ? JSON.parse(oldRelationships) : []
              )
            );
          }
        }
      } catch {
        // damaged or blocked storage: just start empty
      }
      setLoaded(true);
    };

    // run right after the first paint (browser storage does not exist on the server)
    const timer = setTimeout(load, 0);
    return () => clearTimeout(timer);
  }, []);

  // ---- save on every change (but only AFTER loading finished) -------
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // storage full or blocked: ignore
    }
  }, [data, loaded]);

  const memberCount = data.persons.length;
  const relationCount = data.parentLinks.length + data.spouseLinks.length;

  const navClass = (tab: string) =>
    activeTab === tab ? "text-blue-600 font-bold" : "text-gray-500";

  return (
    <>
      <Header />
      <main className="min-h-screen bg-blue-50 flex flex-col items-center px-3 py-4 pb-24">
        <div className="text-center mt-4">
          <h2 className="text-xl font-bold text-gray-800">
            Build Your Family Legacy
          </h2>

          <p className="text-sm text-gray-500 mt-1">
            Preserve family history for future generations.
          </p>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 w-full max-w-xs">
          <div className="bg-white rounded-xl shadow p-3 text-center">
            <div className="text-2xl font-bold text-blue-700">
              {memberCount}
            </div>
            <div className="text-sm text-gray-500">Members</div>
          </div>

          <div className="bg-white rounded-xl shadow p-3 text-center">
            <div className="text-2xl font-bold text-green-700">
              {relationCount}
            </div>
            <div className="text-sm text-gray-500">Relations</div>
          </div>
        </div>

        <div className="mt-4 w-full">
          {activeTab === "home" && <HomePage membersCount={memberCount} />}
          {activeTab === "posts" && <PostsPage />}
          {activeTab === "messages" && <MessagesPage />}

          {activeTab === "family" &&
            (!loaded ? (
              <p className="text-center text-gray-500 mt-8">Loading...</p>
            ) : memberCount === 0 ? (
              <div className="bg-white rounded-2xl shadow-lg p-6 mt-4 w-full max-w-md mx-auto">
                <h2 className="text-2xl font-bold text-center mb-2">
                  🌳 Welcome to NamVamsam
                </h2>

                <p className="text-center text-gray-500 mb-6">
                  Let&apos;s start with you.
                </p>

                <AddMemberForm
                  data={data}
                  setData={setData}
                  setActiveTab={setActiveTab}
                />
              </div>
            ) : (
              <>
                {advancedMode && (
                  <div className="flex justify-center mb-4">
                    <AddMemberForm
                      data={data}
                      setData={setData}
                      setActiveTab={setActiveTab}
                    />
                  </div>
                )}

                <div className="flex justify-center mb-4">
                  <button
                    onClick={() => setActiveTab("showTree")}
                    className="bg-green-700 hover:bg-green-800 text-white px-6 py-3 rounded-xl shadow font-semibold"
                  >
                    🌳 Show Tree
                  </button>
                </div>

                <FamilyTree data={data} setData={setData} />

                {memberCount === 1 && (
                  <div className="bg-blue-100 border border-blue-300 rounded-xl p-4 mt-4">
                    <h3 className="font-bold text-blue-900">
                      👋 Welcome {data.persons[0].name}
                    </h3>

                    <p className="text-blue-700 mt-2">
                      Great start! Now add your father or mother (or anyone
                      else) using the buttons above to begin building your
                      family tree.
                    </p>
                  </div>
                )}
              </>
            ))}

          {activeTab === "settings" && (
            <div className="text-center mt-6">
              <h2 className="text-xl font-bold">Settings</h2>

              <button
                onClick={() => setAdvancedMode(!advancedMode)}
                className="mt-4 bg-gray-700 text-white px-5 py-3 rounded-xl shadow"
              >
                {advancedMode
                  ? "❌ Hide Advanced Tools"
                  : "⚙️ Show Advanced Tools"}
              </button>

              <div>
                <button
                  onClick={() => {
                    const confirmed = window.confirm("Delete all family data?");
                    if (!confirmed) return;

                    try {
                      localStorage.removeItem(STORAGE_KEY);
                      localStorage.removeItem("members");
                      localStorage.removeItem("relationships");
                    } catch {
                      // ignore
                    }

                    setData(createEmptyFamilyData());
                    setActiveTab("family");
                  }}
                  className="mt-4 bg-red-600 text-white px-5 py-3 rounded-xl shadow"
                >
                  🗑 Clear Family Data
                </button>
              </div>
            </div>
          )}

          {activeTab === "showTree" && (
            <div className="mt-4">
              <FamilyGraph data={data} />

              <div className="text-center mt-6">
                <button
                  onClick={() => setActiveTab("family")}
                  className="bg-blue-700 text-white px-5 py-3 rounded-xl"
                >
                  ← Back To Family
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="fixed bottom-0 left-0 right-0 bg-white border-t shadow-lg flex justify-around py-3">
          <button onClick={() => setActiveTab("home")} className={navClass("home")}>
            🏠 Home
          </button>
          <button onClick={() => setActiveTab("posts")} className={navClass("posts")}>
            📢 Posts
          </button>
          <button
            onClick={() => setActiveTab("messages")}
            className={navClass("messages")}
          >
            💬 Messages
          </button>
          <button onClick={() => setActiveTab("family")} className={navClass("family")}>
            🌳 Family
          </button>
          <button
            onClick={() => setActiveTab("settings")}
            className={navClass("settings")}
          >
            ⚙️ Settings
          </button>
        </div>
      </main>
    </>
  );
}
